/* global document, window, localStorage, getComputedStyle, Event */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { chromium } from "playwright";
import axe from "axe-core";

const repo = fileURLToPath(new URL("..", import.meta.url));

const output = process.env.A11Y_OUTPUT ?? resolve(tmpdir(), "nova-accessibility");

const sizes = [[320, 568], [390, 844], [768, 1024], [1440, 1000], [2560, 1440]];

/** How long a navigation or a wait may take before the check fails. */
const A11Y_WAIT_MS = 90_000;

// Published v2.4.7 palette, commit 1a7e6c4: semantic colours must survive contrast adjustments.
const preservedColours = {
  light: { secondary: "#b8960c", "secondary-text": "#7d5f18", success: "#16a34a", "success-text": "#166534", error: "#dc2626", "error-text": "#991b1b", warning: "#eab308", "warning-text": "#713f08", info: "#0a72bb", "info-text": "#075985" },
  dark: { secondary: "#c8a24b", "secondary-text": "#d9b869", success: "#6ed08b", "success-text": "#6ed08b", error: "#ff9a91", "error-text": "#ff9a91", warning: "#e3c65a", "warning-text": "#e3c65a", info: "#7cc0e8", "info-text": "#7cc0e8" },
};

const failures = [];

const results = [];

await mkdir(output, { recursive: true });

const server = await createServer({
  configFile: resolve(repo, "vite.demo.config.ts"),
  server: { host: "127.0.0.1", port: 0 },
  plugins: [{ name: "accessibility-fixture", configureServer(vite) {
    vite.middlewares.use(async (request, response, next) => {
      if (!request.url?.startsWith("/__accessibility-test")) return next();
      const html = await vite.transformIndexHtml(request.url, '<!doctype html><html lang="en"><head><title>Component accessibility</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/accessibility.e2e.tsx"></script></body></html>');
      response.setHeader("Content-Type", "text/html");
      response.end(html);
    });
  } }],
});

let browser;

/** Scans the page, or only the element matching `within` when the page around it is not under test. */
/** Colours read mid-transition are neither theme's; axe must see the settled page. */
async function settled(page) {
  await page.waitForFunction(() => document.getAnimations().every((animation) => !("transitionProperty" in animation) || animation.playState !== "running"));
}

async function scan(page, label, within) {
  await settled(page);
  await page.addScriptTag({ content: axe.source });

  const violations = await page.evaluate(async (selector) => {
    const context = selector ? document.querySelector(selector) : document;
    const report = await window.axe.run(context, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });

    // Manuel, 2026-10-14: the login button keeps its white label on the brand gold by design, so it is
    // the one element exempt from color-contrast. Higher contrast mode switches it to navy and still passes.
    const exempt = (id, target) =>
      id === "color-contrast" && target.some((selector) => document.querySelector(selector)?.matches(".nova-login-screen--split .nova-login-screen__button"));

    return report.violations
      .map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.filter(({ target }) => !exempt(id, target)).map(({ target, failureSummary }) => ({ target, failureSummary })) }))
      .filter(({ nodes }) => nodes.length > 0);
  }, within ?? null);

  if (violations.length) failures.push({ label, violations });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

  if (overflow) failures.push({ label, issue: "Horizontal page overflow" });
  results.push({ label, violations: violations.length, overflow });
  console.log(`${label}: ${violations.length} violations${overflow ? ", overflow" : ""}`);
}

async function checkHeaderIcons(page, label) {
  // Exercise the initials fallback even when a profile photo loads successfully.
  await page.locator(".nova-app-header__profile img").evaluateAll((images) => {
    for (const image of images) image.dispatchEvent(new Event("error"));
  });
  await page.locator(".nova-app-header__profile .nova-avatar__initials").first().waitFor();

  const icons = await page.locator(".nova-app-header__right button svg, .nova-app-header__right .nova-avatar__initials").evaluateAll((elements) => {
    const channels = (colour) => colour.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [];

    const luminance = (colour) => channels(colour).reduce((sum, channel, index) => {
      const value = channel / 255;

      return sum + (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index];
    }, 0);

    return elements.filter((element) => element.getBoundingClientRect().width > 0).map((element) => {
      let ancestor = element;
      let background = "rgba(0, 0, 0, 0)";

      while (ancestor && background === "rgba(0, 0, 0, 0)") {
        background = getComputedStyle(ancestor).backgroundColor;
        ancestor = ancestor.parentElement;
      }

      const foreground = getComputedStyle(element).color;
      const light = luminance(foreground);
      const dark = luminance(background);

      return { label: element.closest("button")?.getAttribute("aria-label"), initials: element.classList.contains("nova-avatar__initials"), foreground, background, ratio: (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05) };
    });
  });

  assert.ok(icons.length, `${label}: no visible header icons checked`);

  for (const icon of icons) assert.ok(icon.ratio >= (icon.initials ? 4.5 : 3), `${label}: ${JSON.stringify(icon)}`);
}

/** The role under the name in a header profile reads whole beside the name; on a phone the trigger folds to its avatar. */
async function checkProfileRoles(page, label, width) {
  const roles = await page.locator(".nova-app-header .nova-app-header__user-role").evaluateAll((elements) => elements.map((element) => {
    const info = element.closest(".nova-app-header__user-info");
    const style = info && getComputedStyle(info);
    const hiddenFromSight = style?.position === "absolute" && style.overflow === "hidden" && style.clip === "rect(0px, 0px, 0px, 0px)" && info.clientWidth <= 1 && info.clientHeight <= 1;

    return {
      text: element.textContent,
      visible: element.getBoundingClientRect().width > 0 && !hiddenFromSight,
      clipped: element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1,
    };
  }));

  assert.equal(roles.length, 2, `${label}: both header profiles render a role`);

  for (const role of roles) {
    if (width > 768) assert.ok(role.visible && !role.clipped, `${label}: profile role "${role.text}" must read whole`);
    else assert.ok(!role.visible, `${label}: the profile folds to its avatar on a phone`);
  }
}

async function returnsFocus(page, locator, message) {
  await page.waitForFunction((element) => element === document.activeElement, await locator.elementHandle(), { timeout: 2000 })
    .catch(() => assert.fail(message));
}

const focusedRole = (page) => page.evaluate(() => ({ role: document.activeElement?.getAttribute("role"), text: document.activeElement?.textContent }));

/** Landmark rules axe files under best practice, run on a page built on AppLayout (issue #165). */
const LANDMARK_RULES = ["bypass", "region", "landmark-one-main", "landmark-no-duplicate-main", "landmark-no-duplicate-banner", "landmark-main-is-top-level", "landmark-banner-is-top-level", "landmark-unique"];

/** One main and one banner, no content outside a landmark, and a skip link that is the first Tab stop and lands in main. */
async function checkLandmarks(page, label) {
  await page.addScriptTag({ content: axe.source });

  const violations = await page.evaluate(async (rules) => {
    const report = await window.axe.run(document, { runOnly: { type: "rule", values: rules } });

    return report.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }));
  }, LANDMARK_RULES);

  if (violations.length) failures.push({ label: `${label}-landmarks`, violations });

  await page.evaluate(() => document.activeElement?.blur?.());
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });

  await returnsFocus(page, skip, `${label}: the first Tab stop is the skip link`);
  // Focus moves it on screen on the next frame.
  await page.waitForFunction((link) => {
    const box = link.getBoundingClientRect();

    return box.top >= 0 && box.width > 0;
  }, await skip.elementHandle(), { timeout: 2000 }).catch(() => assert.fail(`${label}: the focused skip link is on screen`));
  await page.keyboard.press("Enter");
  await returnsFocus(page, page.getByRole("main"), `${label}: the skip link moves focus into main`);
}

/** The profile menu and the row actions are menus: menuitems, arrow keys, Escape back to the trigger. */
async function checkMenus(page, label) {
  const profile = page.locator(".nova-app-header .nova-app-header__profile").first();

  await profile.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menu", { name: "Ama Owusu" }).waitFor();
  assert.deepEqual(await focusedRole(page), { role: "menuitem", text: "My Profile" }, `${label}: the profile menu opens on its first item`);
  await page.keyboard.press("ArrowDown");
  assert.deepEqual(await focusedRole(page), { role: "menuitem", text: "Account Settings" }, `${label}: ArrowDown moves to the next item`);
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "none", `${label}: a keyboard-focused item shows its ring`);
  await scan(page, `${label}-profile-menu`, ".nova-profile-menu");
  await page.keyboard.press("Escape");
  // Focus returns once the menu has left, after its exit.
  await returnsFocus(page, profile, `${label}: Escape returns focus to the profile trigger`);

  const rowActions = page.getByRole("button", { name: "Row actions" }).first();

  await rowActions.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menu", { name: "Row actions" }).waitFor();
  assert.deepEqual(await focusedRole(page), { role: "menuitem", text: "Select" }, `${label}: row actions open on their first item`);
  await page.keyboard.press("End");
  assert.deepEqual(await focusedRole(page), { role: "menuitem", text: "Select all" }, `${label}: End moves to the last item`);
  await scan(page, `${label}-row-actions-menu`, ".nova-table__actions-menu");
  await page.keyboard.press("Escape");
  await returnsFocus(page, rowActions, `${label}: Escape returns focus to the row actions trigger`);
}

/** The error heading takes focus without a ring, even under an app's global focus style or strong focus; controls keep theirs. */
async function checkErrorHeadingFocus(page, label) {
  await page.addStyleTag({ content: ":focus-visible { outline: 2px solid currentcolor; outline-offset: 2px; }" });

  for (const focus of ["standard", "strong"]) {
    const state = await page.evaluate((focus) => {
      const heading = document.querySelector(".nova-error-screen__title");

      document.documentElement.dataset.novaFocus = focus;
      heading.blur();
      heading.focus();
      const style = getComputedStyle(heading);

      return { focused: heading === document.activeElement, outline: style.outlineStyle, shadow: style.boxShadow };
    }, focus);

    assert.deepEqual(state, { focused: true, outline: "none", shadow: "none" }, `${label}: the focused error heading draws no ring with ${focus} focus`);
  }

  await page.keyboard.press("Tab");
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "none", `${label}: keyboard focus on a control keeps its ring`);
}

async function checkSemanticColours(page, theme, label) {
  const colours = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const root = getComputedStyle(document.querySelector(".nova-theme"));

    const colour = (value) => {
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);

      return `#${Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3).map(channel => channel.toString(16).padStart(2, "0")).join("")}`;
    };

    const token = (name) => colour(root.getPropertyValue(`--nova-${name}`).trim());
    const tokens = Object.fromEntries(["text", "primary", "primary-text", "primary-surface", "secondary", "secondary-text", "success", "success-text", "error", "error-text", "warning", "warning-text", "info", "info-text"].map(name => [name, token(name)]));
    const badges = Object.fromEntries(["neutral", "navy", "success", "fail", "info", "amber"].map(variant => [variant, colour(getComputedStyle(document.querySelector(`.nova-badge--${variant}`)).color)]));
    const banners = Object.fromEntries(["success", "danger", "warning", "info"].map(variant => [variant, Array.from(document.querySelectorAll(`.nova-banner--${variant} .nova-banner__accent`), element => colour(getComputedStyle(element).backgroundColor))]));
    const buttons = Object.fromEntries(["primary", "success", "primary-destructive"].map(variant => [variant, colour(getComputedStyle(document.querySelector(`.nova-button--${variant}`)).backgroundColor)]));

    return { tokens, badges, banners, buttons };
  });

  for (const [token, expected] of Object.entries(preservedColours[theme])) assert.equal(colours.tokens[token], expected, `${label}: published ${token} colour changed`);

  const hue = (hex) => {
    const [red, green, blue] = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255);
    const maximum = Math.max(red, green, blue);
    const delta = maximum - Math.min(red, green, blue);
    assert.ok(delta > 0, `${label}: primary lost its blue hue`);
    let position = (red - green) / delta + 4;

    if (maximum === red) position = (green - blue) / delta;
    else if (maximum === green) position = (blue - red) / delta + 2;

    return (position * 60 + 360) % 360;
  };

  const originalPrimary = theme === "light" ? "#083755" : "#2a74a9";
  assert.ok(Math.abs(hue(colours.tokens.primary) - hue(originalPrimary)) < 3, `${label}: primary moved outside its published blue hue`);

  if (theme === "light") assert.equal(colours.tokens.primary, originalPrimary, `${label}: light primary changed`);
  assert.equal(colours.tokens["primary-surface"], theme === "light" ? "#083755" : "#0a2233", `${label}: branded navy surface changed`);

  for (const [variant, token] of Object.entries({ neutral: "text", navy: "primary-text", success: "success-text", fail: "error-text", info: "info-text", amber: "warning-text" })) assert.equal(colours.badges[variant], colours.tokens[token], `${label}: ${variant} badge lost its semantic colour`);

  for (const [variant, token] of Object.entries({ success: "success-text", danger: "error-text", warning: "warning-text", info: "info-text" })) {
    assert.equal(colours.banners[variant].length, 2, `${label}: missing banner appearance`);

    for (const accent of colours.banners[variant]) assert.equal(accent, colours.tokens[token], `${label}: ${variant} banner lost its semantic colour`);
  }

  for (const [variant, token] of Object.entries({ primary: "primary", success: "success", "primary-destructive": "error" })) assert.equal(colours.buttons[variant], colours.tokens[token], `${label}: ${variant} action lost its semantic colour`);
}

try {
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  browser = await chromium.launch({ headless: true });

  for (const theme of ["light", "dark"]) {
    for (const [width, height] of sizes) {
      for (const mode of ["standard", "high", "combined", "forced"]) {
        const label = `${theme}-${mode}-${width}`;
        const context = await browser.newContext({ viewport: { width, height }, colorScheme: theme, reducedMotion: "reduce", forcedColors: mode === "forced" ? "active" : "none" });
        // The dev server compiles a docs page on its first visit, which can pass 30 seconds when the machine is busy.
        context.setDefaultTimeout(A11Y_WAIT_MS);
        await context.addInitScript(({ theme, mode }) => {
          localStorage.setItem("nova-theme", theme);
          localStorage.setItem("nova-demo-signed-in", "true");
          localStorage.setItem("nova:accessibility", JSON.stringify({ highContrast: mode === "high" || mode === "combined", boldText: mode === "combined", underlineLinks: mode === "combined", strongFocus: mode === "combined", reduceMotion: true, textSpacing: mode === "combined" ? "wider" : "standard", density: "standard" }));
        }, { theme, mode });
        const page = await context.newPage();
        page.on("pageerror", (error) => failures.push({ label, issue: error.message }));

        try {
          await page.goto(`${origin}__accessibility-test`);
          await page.getByRole("heading", { name: "Component accessibility checks" }).waitFor();
          await page.evaluate(() => document.fonts.ready);
          // ThemeProvider sets the theme in an effect, after the first paint.
          await page.waitForFunction((theme) => document.documentElement.dataset.novaTheme === theme, theme);
          await settled(page);

          if (mode !== "forced") await checkSemanticColours(page, theme, label);
          await scan(page, label);
          await checkProfileRoles(page, label, width);

          if (width === 1440 && mode === "standard") await checkMenus(page, label);
          await page.getByRole("button", { name: "Accessibility", exact: true }).click();
          assert.equal(await page.getByRole("switch", { name: "Higher contrast" }).count(), 0);
          await page.getByRole("tablist", { name: "Appearance" }).waitFor();
          await page.getByRole("tablist", { name: "Density" }).waitFor();
          assert.equal(await page.getByRole("button", { name: "Reset", exact: true }).count(), 1, `${label}: Reset must show while the fixture preset changes settings`);
          await page.getByRole("button", { name: "Larger text" }).click();
          await page.getByRole("button", { name: "Reset", exact: true }).waitFor();

          const { resetBounds, appearanceBounds, densityBounds, moreBounds } = await page.locator(".nova-a11y-panel").evaluate((panel) => {
            const bounds = (selector) => panel.querySelector(selector).getBoundingClientRect().toJSON();

            return {
              resetBounds: bounds(".nova-a11y-panel__reset"),
              appearanceBounds: bounds(".nova-a11y-panel__theme"),
              densityBounds: bounds(".nova-a11y-panel__segments"),
              moreBounds: bounds(".nova-a11y-panel__more"),
            };
          });

          assert.ok(resetBounds.x + resetBounds.width <= appearanceBounds.x, `${label}: Reset must precede appearance`);
          await page.getByRole("button", { name: "Reset", exact: true }).click();
          await page.getByRole("button", { name: "Reset", exact: true }).waitFor({ state: "detached" });
          assert.ok(Math.abs(densityBounds.x - moreBounds.x) < 1 && Math.abs(densityBounds.width - moreBounds.width) < 1, `${label}: More options must align with Density`);

          const collapsedInset = await page.locator(".nova-a11y-panel").evaluate((panel) => {
            const button = panel.querySelector(".nova-a11y-panel__more");

            return panel.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom;
          });

          assert.ok(collapsedInset <= 12, `${label}: collapsed options must not stack bottom padding`);
          const durations = await page.locator(".nova-a11y-panel__more-panel").evaluate((element) => getComputedStyle(element).transitionDuration.split(",").map(Number.parseFloat));
          assert.ok(durations.every((duration) => duration <= 0.001), `${label}: folding must respect reduced motion`);

          if (mode === "forced" && width === 768) {
            await page.getByRole("button", { name: "Larger text" }).click();
            await page.getByRole("button", { name: "Reset", exact: true }).hover();
            await page.getByRole("tooltip", { name: "Reset", exact: true }).waitFor();
          }

          await scan(page, `${label}-panel`);
          await page.getByRole("button", { name: "More options" }).click();
          await page.locator(".nova-a11y-panel__toggle").last().scrollIntoViewIfNeeded();

          const expandedInset = await page.locator(".nova-a11y-panel").evaluate((panel) => {
            const lastToggle = panel.querySelector(".nova-a11y-panel__toggle:last-child");

            return panel.getBoundingClientRect().bottom - lastToggle.getBoundingClientRect().bottom;
          });

          assert.ok(expandedInset <= 12, `${label}: expanded options must not stack bottom padding`);
          await scan(page, `${label}-expanded-panel`);
          await page.screenshot({ path: resolve(output, `${label}.png`), fullPage: true });

          if (width === 320 && mode === "standard") {
            const density = page.getByRole("tablist", { name: "Density" });
            await density.getByRole("tab", { name: "Compact" }).click();
            await scan(page, `${label}-compact`);
            await density.getByRole("tab", { name: "Comfortable" }).click();
            await scan(page, `${label}-comfortable`);
            await density.getByRole("tab", { name: "Standard" }).click();
            await page.getByRole("button", { name: "Larger text" }).click();
            await page.getByRole("button", { name: "Larger text" }).click();
            await scan(page, `${label}-largest-text`);
            await page.getByRole("button", { name: "Reset", exact: true }).click();
          }

          await page.keyboard.press("Escape");

          if (mode === "standard" || mode === "high") {
            await page.goto(`${origin}whats-new`);
            await page.locator("[data-release-entry]").first().waitFor();
            await scan(page, `${label}-whats-new`);
            await checkLandmarks(page, `${label}-whats-new`);
            await checkHeaderIcons(page, label);
            await page.screenshot({ path: resolve(output, `${label}-whats-new.png`), fullPage: true });
          }

          if (width === 1440 && mode === "standard") {
            // The item browser leaves What's new when its series ends, so it is driven on its docs page.
            await page.goto(`${origin}docs/item-browser`);
            const grid = page.locator("[role=tabpanel]").filter({ has: page.locator(".nova-item-card") }).first();
            await grid.locator(".nova-item-card").first().waitFor();
            assert.equal(await grid.getByRole("checkbox").count(), 0);
            const card = grid.locator(".nova-item-card").first();
            await card.click({ button: "right" });
            await page.getByRole("button", { name: "Select", exact: true }).click();
            await grid.getByRole("checkbox", { name: "Select all items" }).click();
            assert.equal(await grid.getByRole("checkbox", { checked: true }).count(), 7);
            await grid.getByRole("button", { name: "Clear selection" }).click();
            assert.equal(await grid.getByRole("checkbox").count(), 0);
            await card.click({ button: "right" });
            await page.getByRole("button", { name: "Select", exact: true }).click();
            assert.equal(await grid.getByRole("checkbox", { checked: true }).count(), 1);
            await card.getByRole("link").focus();
            await page.keyboard.press("Shift+F10");
            await page.getByRole("button", { name: "Preview", exact: true }).click();
            await page.getByRole("dialog", { name: "Record preview" }).waitFor();
            // The docs page behind it carries the docs site's code highlighting, which is not the library's.
            await scan(page, `${label}-record-preview`, "[role=dialog]");
            await page.keyboard.press("Escape");
            await grid.getByRole("radio", { name: "List view" }).click();
            assert.equal(await grid.getByRole("checkbox", { checked: true }).count(), 1);
            await page.screenshot({ path: resolve(output, `${label}-item-browser.png`), fullPage: true });
            await page.goto(`${origin}whats-new`);
            await page.locator("[data-release-entry]").first().waitFor();
            await page.getByRole("button", { name: "Accessibility", exact: true }).click();
            const appearance = page.getByRole("tablist", { name: "Appearance" });
            await appearance.getByRole("tab", { name: "Light", exact: true }).focus();
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(() => localStorage.getItem("nova-theme") === "dark");
            assert.equal(await page.evaluate(() => localStorage.getItem("nova-theme")), "dark");
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(() => localStorage.getItem("nova-theme") === "system");
            assert.equal(await page.evaluate(() => localStorage.getItem("nova-theme")), "system");
            await appearance.getByRole("tab", { name: theme === "light" ? "Light" : "Dark", exact: true }).click();
            await page.getByRole("button", { name: "More options" }).click();
            await page.getByRole("switch", { name: "Higher contrast" }).click();
            assert.equal(await page.evaluate(() => document.documentElement.dataset.novaContrast), "high");
            await page.getByRole("button", { name: "Reset", exact: true }).click();
            assert.equal(await page.evaluate(() => document.documentElement.dataset.novaContrast), "standard");
          }

          if (mode === "standard" || mode === "high") {
            for (const variant of ["not-found", "server-error", "forbidden", "maintenance", "offline", "session-expired"]) {
              await page.goto(`${origin}__accessibility-test?screen=error&variant=${variant}`);
              await page.locator(".nova-error-screen").waitFor();
              await page.evaluate(() => document.fonts.ready);
              await scan(page, `${label}-error-${variant}`);

              if (variant === "forbidden") await checkErrorHeadingFocus(page, `${label}-error-${variant}`);
            }

            // ErrorScreen as a route inside AppBody: one top-level main, not one inside another.
            await page.goto(`${origin}__accessibility-test?screen=error-in-app`);
            await page.locator(".nova-app-layout .nova-error-screen").waitFor();
            await page.evaluate(() => document.fonts.ready);
            await scan(page, `${label}-error-in-app`);
            await checkLandmarks(page, `${label}-error-in-app`);

            // An open list in every state it can reach: a listbox may own only options, so a status
            // or an empty listbox inside the named popup is a failure here.
            for (const state of ["loading", "empty", "results", "more", "no-match"]) {
              const name = state === "no-match" ? "Directorate" : "Person";

              await page.goto(`${origin}__accessibility-test?screen=combobox&state=${state}`);
              await page.getByRole("button", { name, exact: true }).click();
              const popup = page.getByRole("dialog", { name, exact: true });

              await popup.waitFor();

              if (state === "empty" || state === "no-match") await popup.getByRole("combobox").fill("zzz");

              const announced = { loading: "Loading options", empty: "No results", more: "Loading more options", "no-match": "No results" }[state];

              // Loading more is announced only: its status text is visually hidden beside the cursor's dots.
              if (announced) await popup.getByRole("status").filter({ hasText: announced }).waitFor({ state: "attached" });
              else await popup.getByRole("option").first().waitFor();

              await scan(page, `${label}-combobox-${state}`);
            }

            await page.goto(`${origin}__accessibility-test?screen=login`);
            await page.locator(".nova-login-screen--ready").waitFor();
            await scan(page, `${label}-login`);
            await page.screenshot({ path: resolve(output, `${label}-login.png`), fullPage: true });
          }

          if (mode === "standard" && width === 1440) {
            // The stacked layout's column is shorter than the window by the header: the dock sits at its bottom on a
            // short page, and opens within it, its bar and its last notification both on screen.
            await page.goto(`${origin}__accessibility-test?screen=dock-stacked`);
            const dock = page.locator(".nova-notification-dock");
            await dock.waitFor();
            const header = await page.locator(".nova-app-header").boundingBox();
            const closed = await dock.boundingBox();

            assert.ok(height - (closed.y + closed.height) <= 48, `${label}: the closed dock sits ${Math.round(height - closed.y - closed.height)}px above the bottom of the window`);

            await page.getByRole("button", { name: "Expand notifications" }).click();
            await page.waitForFunction(() => {
              const node = document.querySelector(".nova-notification-dock");

              return node && Math.abs(node.getBoundingClientRect().height - Number.parseFloat(getComputedStyle(node).height)) < 1 && node.getBoundingClientRect().height > 200;
            });
            await page.waitForTimeout(400);

            const open = await dock.boundingBox();
            const bar = await page.getByRole("button", { name: "Collapse notifications" }).boundingBox();

            assert.ok(open.y >= header.y + header.height - 1, `${label}: the open dock rises ${Math.round(header.y + header.height - open.y)}px over the header`);
            assert.ok(open.y + open.height <= height + 1, `${label}: the open dock runs ${Math.round(open.y + open.height - height)}px below the window`);
            assert.ok(bar.y + bar.height <= height + 1, `${label}: the open dock's bar is below the window`);
            await scan(page, `${label}-dock-stacked-open`);
          }

          if (mode === "standard" || width === 1440) {
            await page.goto(`${origin}docs/signature`);
            await page.getByRole("button", { name: "Sign as Chairperson", exact: true }).click();
            const pad = page.getByRole("img", { name: "Signature pad", exact: true });

            // The pad sits in an opening popup: draw only once its box has stopped moving.
            let bounds = await pad.boundingBox();

            for (let attempt = 0; attempt < 30; attempt += 1) {
              await page.waitForTimeout(100);

              const next = await pad.boundingBox();
              const settled = next.x === bounds.x && next.y === bounds.y && next.width === bounds.width;

              bounds = next;

              if (settled) break;
            }

            await page.mouse.move(bounds.x + bounds.width * 0.2, bounds.y + 70);
            await page.mouse.down();
            await page.mouse.move(bounds.x + bounds.width * 0.8, bounds.y + 100, { steps: 12 });
            await page.mouse.up();

            const ink = await pad.evaluate((canvas) => {
              const context = canvas.getContext("2d");
              const reference = document.createElement("canvas").getContext("2d");

              reference.strokeStyle = getComputedStyle(canvas).color;

              return { colour: context.strokeStyle, expected: reference.strokeStyle, width: context.lineWidth };
            });

            assert.equal(ink.colour, ink.expected, `${label}: signature ink must follow text colour`);
            assert.equal(ink.width, 3.5);

            if (mode === "standard" && width === 1440) {
              await page.evaluate((nextTheme) => {
                document.documentElement.dataset.novaTheme = nextTheme;
              }, theme === "light" ? "dark" : "light");
              await page.waitForFunction((oldInk) => document.querySelector(".nova-signature-pad__canvas").getContext("2d").strokeStyle !== oldInk, ink.colour);
              assert.ok(await pad.evaluate((canvas) => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.some((channel, index) => index % 4 === 3 && channel > 0)), "Theme changes preserve existing ink");
              await page.evaluate((originalTheme) => {
                document.documentElement.dataset.novaTheme = originalTheme;
              }, theme);
              await page.waitForFunction((originalInk) => document.querySelector(".nova-signature-pad__canvas").getContext("2d").strokeStyle === originalInk, ink.colour);
            }

            await scan(page, `${label}-signature-pad`);
            await page.screenshot({ path: resolve(output, `${label}-signature.png`) });
            await page.getByRole("button", { name: "Sign", exact: true }).click();
            const saved = page.getByRole("img", { name: "Signature of Jane Doe", exact: true });

            await saved.waitFor();
            assert.equal(await saved.getAttribute("stroke-width"), "3.5");
            assert.equal(await saved.getAttribute("stroke"), "currentColor");
            await scan(page, `${label}-signature-saved`);
          }
        } catch (error) {
          failures.push({ label, issue: error.message });
        } finally {
          await context.close();
        }
      }
    }
  }
} finally {
  await browser?.close();
  await server.close();
  await writeFile(resolve(output, "results.json"), JSON.stringify({ results, failures }, null, 2));
}

if (failures.length) {
  console.error(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
} else console.log(`PASS: ${results.length} accessibility scans, both themes, five viewports, contrast/forced colours and tile interactions. Reports: ${output}`);
