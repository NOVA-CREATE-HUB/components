/* global document, getComputedStyle */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const repo = fileURLToPath(new URL("..", import.meta.url));

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");

const output = process.env.ERROR_SCREEN_OUTPUT ?? resolve(tmpdir(), "error-screen-e2e");

await mkdir(output, { recursive: true });

const server = await createServer({
  configFile: resolve(repo, "vite.demo.config.ts"),
  server: { host: "127.0.0.1", port: 0 },
  plugins: [{
    name: "error-screen-e2e",
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/__error-screen-test")) return next();

        const html = await vite.transformIndexHtml(req.url,
          `<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/error-screen.e2e.tsx"></script></body></html>`);

        res.setHeader("Content-Type", "text/html");
        res.end(html);
      });
    },
  }],
});

await server.listen();

const origin = server.resolvedUrls.local[0];

const browser = await chromium.launch({ headless: true });

const variants = ["not-found", "server-error", "forbidden", "maintenance", "offline", "session-expired"];

const sizes = [[320, 568], [390, 844], [540, 720], [640, 360], [768, 1024], [1024, 768], [1280, 720], [1440, 1024], [2560, 1440]];

const selectedWidth = Number(process.env.ERROR_SCREEN_WIDTH);

const testedSizes = sizes.filter(([width]) => !selectedWidth || width === selectedWidth);

const failures = [];

const results = [];

function auditLayout() {
  const root = document.querySelector(".nova-error-screen");
  const footer = document.querySelector(".nova-error-screen__footer").getBoundingClientRect();
  const message = document.querySelector(".nova-error-screen__message").getBoundingClientRect();
  const body = document.querySelector(".nova-error-screen__body").getBoundingClientRect();

  function luminance(color) {
    const channels = color.match(/[\d.]+/g).slice(0, 3).map((channel) => {
      const value = Number(channel) / 255;

      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }

  const contrast = [...root.querySelectorAll("h1, p, .nova-error-screen__badge, .nova-error-screen__button, .nova-error-screen__help-link")].map((element) => {
    let ancestor = element;

    while (getComputedStyle(ancestor).backgroundColor === "rgba(0, 0, 0, 0)" && ancestor.parentElement) ancestor = ancestor.parentElement;

    const foreground = luminance(getComputedStyle(element).color);
    const background = luminance(getComputedStyle(ancestor).backgroundColor);

    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  });

  const lineHeightRatios = [...root.querySelectorAll("p, .nova-error-screen__badge, .nova-error-screen__button")].map((element) => {
    const style = getComputedStyle(element);

    return Number.parseFloat(style.lineHeight) / Number.parseFloat(style.fontSize);
  });

  return {
    sideways: root.scrollWidth > root.clientWidth,
    overlapsFooter: message.bottom > footer.top + 1,
    overlapsHeader: message.top < body.top,
    minimumContrast: Math.min(...contrast),
    minimumLineHeightRatio: Math.min(...lineHeightRatios),
    scrollHeight: root.scrollHeight,
    height: root.clientHeight,
  };
}

try {
  const page = await browser.newPage();

  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });

  for (const theme of ["light", "dark"]) {
    for (const [width, height] of testedSizes) {
      await page.setViewportSize({ width, height });

      for (const variant of variants) {
        await page.goto(`${origin}__error-screen-test?variant=${variant}&theme=${theme}`);
        await page.locator(".nova-error-screen__art").evaluate(async (img) => { await img.decode(); });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(document.getAnimations().map((animation) => animation.finished));
        });

        const layout = await page.evaluate(auditLayout);

        results.push({ variant, theme, width, height, ...layout });

        if (layout.sideways || layout.overlapsFooter || layout.overlapsHeader || layout.minimumContrast < 4.5) failures.push(results.at(-1));
        await page.screenshot({ path: resolve(output, `${variant}-${theme}-${width}x${height}.png`), fullPage: true });

        await page.getByRole("link", { name: "Contact helpdesk" }).scrollIntoViewIfNeeded();
        assert.equal(await page.getByRole("link", { name: "Contact helpdesk" }).isVisible(), true);

        if (layout.scrollHeight > layout.height) await page.screenshot({ path: resolve(output, `${variant}-${theme}-${width}x${height}-scrolled.png`) });
      }
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });

  for (const variant of variants) {
    await page.goto(`${origin}__error-screen-test?variant=${variant}&callback`);
    await page.getByRole("button", { name: /Go home|Try again|Go to dashboard|Refresh|Sign in/, exact: true }).click();
    assert.equal(await page.locator("html").getAttribute("data-last-action"), variant);
  }

  for (const variant of variants) {
    await page.goto(`${origin}__error-screen-test?variant=${variant}`);

    if (variant === "not-found" || variant === "forbidden") {
      await page.locator(".nova-error-screen__button--primary").click();
      await page.waitForURL(/destination=home/);
    } else {
      await Promise.all([
        page.waitForEvent("load"),
        page.locator(".nova-error-screen__button--primary").click(),
      ]);
      assert.equal(await page.locator("main").getAttribute("data-variant"), variant);
    }

    if (["not-found", "forbidden", "maintenance"].includes(variant)) {
      await page.goto(`${origin}__error-screen-test?variant=${variant}`);
      await page.locator(".nova-error-screen__button--secondary").click();
      assert.equal(await page.locator("html").getAttribute("data-last-action"), variant);
    }
  }

  for (const theme of ["light", "dark"]) {
    await page.goto(`${origin}__error-screen-test?variant=server-error&theme=${theme}&long&scale`);
    const layout = await page.evaluate(auditLayout);
    assert.equal(layout.sideways || layout.overlapsFooter || layout.overlapsHeader, false, "Long copy and 200% text must reflow");
    assert.ok(layout.minimumLineHeightRatio >= 1.2, "Scaled text needs scaled line heights");
    await page.screenshot({ path: resolve(output, `long-text-${theme}.png`) });
    await page.getByRole("button", { name: "Open menu" }).click();
    assert.equal(await page.getByRole("navigation", { name: "Main" }).count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("button", { name: "Open menu" }).isVisible(), true);
    assert.equal(await page.getByRole("button", { name: "Open menu" }).evaluate((button) => button === document.activeElement), true);

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("heading").click();
    assert.equal(await page.getByRole("button", { name: "Open menu" }).isVisible(), true);

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Results", exact: true }).click();
    await page.waitForURL(/destination=results/);

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.locator(".nova-error-screen__nav").waitFor();
    await page.locator(".nova-error-screen__menu").waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.classList.contains("nova-error-screen__nav-link"));
    assert.equal(await page.getByRole("button", { name: "Close menu" }).count(), 0);
    await page.setViewportSize({ width: 390, height: 844 });
  }

  await page.goto(`${origin}__error-screen-test?still`);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await page.locator(".nova-error-screen__message").evaluate((element) => getComputedStyle(element).animationName), "none");

  for (const theme of ["light", "dark"]) {
    for (const [width, height] of [[390, 844], [1024, 768], [1440, 1024]]) {
      await page.setViewportSize({ width, height });

      for (const variant of variants) {
        await page.goto(`${origin}error?variant=${variant}`);
        await page.locator("html").evaluate((element, value) => { element.dataset.novaTheme = value; }, theme);
        await page.evaluate(async () => { await Promise.all(document.getAnimations().map((animation) => animation.finished)); });
        const layout = await page.evaluate(auditLayout);
        assert.equal(layout.sideways || layout.overlapsFooter || layout.overlapsHeader, false, "The demo error route must reflow");
        assert.ok(layout.minimumContrast >= 4.5, "The demo error route must use theme colours");
      }

      await page.goto(`${origin}docs/error-screen`);
      await page.locator("html").evaluate((element, value) => { element.dataset.novaTheme = value; }, theme);

      for (const label of ["404", "500", "403", "503", "Offline", "Session"]) {
        await page.getByRole("radio", { name: label, exact: true }).click();
        const layout = await page.evaluate(auditLayout);
        assert.equal(layout.sideways || layout.overlapsFooter || layout.overlapsHeader, false, "Docs preview must reflow to its container");
        assert.ok(layout.minimumContrast >= 4.5, `Docs ${label} actions and text must remain readable in ${theme} mode at ${width}px`);
        const primary = page.locator(".nova-error-screen__button--primary");
        assert.ok((await primary.innerText()).trim(), "The primary action must have a visible label");
        await primary.hover();
        assert.ok((await page.evaluate(auditLayout)).minimumContrast >= 4.5, "Hovered docs actions must remain readable");
        await primary.focus();
        await page.mouse.move(0, 0);
        assert.ok((await page.evaluate(auditLayout)).minimumContrast >= 4.5, "Focused docs actions must remain readable");
        await page.locator(".nova-error-screen").screenshot({ path: resolve(output, `docs-${label}-${theme}-${width}.png`) });
      }

      await page.locator(".nova-error-screen").screenshot({ path: resolve(output, `docs-${theme}-${width}.png`) });
    }
  }

  await writeFile(resolve(output, "results.json"), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({ cases: results.length, failures, output }, null, 2));
  assert.deepEqual(pageErrors, [], "Error screen routes must not throw browser errors");
  assert.equal(failures.length, 0, "Error screens overlap or overflow");
} finally {
  await browser.close();
  await server.close();
}
