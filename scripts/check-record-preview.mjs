/* global document, getComputedStyle, window */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { execFileSync } from "node:child_process";

const repo = fileURLToPath(new URL("..", import.meta.url));

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ?? "playwright"
);

const output = process.env.RECORD_PREVIEW_OUTPUT ?? "/tmp/record-preview-e2e";

await mkdir(output, { recursive: true });

const server = await createServer({
  configFile: resolve(repo, "vite.demo.config.ts"),
  server: { host: "127.0.0.1", port: 0 },
  plugins: [
    {
      name: "preview-e2e",
      configureServer(vite) {
        vite.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith("/__record-preview-test")) return next();

          const html = await vite.transformIndexHtml(
            req.url,
            '<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/record-preview.e2e.tsx"></script></body></html>',
          );

          res.setHeader("Content-Type", "text/html");
          res.end(html);
        });
      },
    },
  ],
});

await server.listen();

const origin = server.resolvedUrls.local[0];

const browser = await chromium.launch({ headless: true, channel: "chromium" });

const errors = [];

const results = [];

const sizes = [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1440, 1000],
  [2560, 1440],
];

const formats = [
  "audio",
  "text",
  "word",
  "sheet",
  "csv",
  "image",
  "pdf",
  "video",
  "unsupported",
];

try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/missing-file.txt", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });

  async function open(query) {
    await page.goto(`${origin}__record-preview-test?${query}`);
    await page
      .getByRole("dialog", { name: "Record preview", exact: true })
      .waitFor();
  }

  for (const theme of ["light", "dark"])
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });

      for (let index = 0; index < formats.length; index++) {
        await open(`theme=${theme}&index=${index}`);

        if (index === 0)
          await page
            .getByRole("img", { name: "Stereo audio visualizer" })
            .waitFor();
        else if (index === 5)
          await page
            .locator(".nova-document-viewer img")
            .waitFor({ state: "visible" });
        else if (index === 6) {
          const canvas = page.locator(".nova-document-viewer__pdf-canvas");

          await canvas.waitFor({ state: "visible" });
          await page.locator('.nova-document-viewer__pdf[aria-busy="false"]').waitFor();
          assert.equal(await page.locator("iframe").count(), 0);
          assert.match(await page.locator(".nova-document-viewer__pdf-text").textContent(), /Record preview PDF fixture/);

          const rendering = await canvas.evaluate((element) => ({
            pixels: element.width * element.height,
            filter: getComputedStyle(element).filter,
            gap: Math.abs(element.getBoundingClientRect().width - element.parentElement.getBoundingClientRect().width),
            backdrop: getComputedStyle(element.closest(".nova-document-viewer__canvas")).backgroundColor,
          }));

          assert.ok(rendering.pixels > 0);
          assert.ok(rendering.gap < 1, "PDF pages fit the available width");
          assert.equal(rendering.backdrop, "rgba(0, 0, 0, 0)");
          assert.equal(rendering.filter === "none", theme === "light");
        } else if (index === 7)
          await page.locator("video").waitFor({ state: "visible" });
        else
          await page
            .locator(
              ".nova-record-preview__file > :not(.nova-record-preview__loading)",
            )
            .waitFor({ state: "visible" });
        await page.evaluate(() => document.fonts.ready);

        if (index === 5) {
          const edges = await page.locator(".nova-document-viewer__image").evaluate((image) => {
            const frame = image.parentElement.getBoundingClientRect();
            const content = image.getBoundingClientRect();

            return ["left", "right", "top", "bottom"].map((edge) => Math.abs(frame[edge] - content[edge]));
          });

          assert.ok(edges.every((inset) => inset < 1), "SVG images must meet every frame edge without padding");
        }

        if (index === 3 || index === 4) {
          const grid = await page.locator(".nova-record-preview__sheets td").first().evaluate((cell) => {
            const style = getComputedStyle(cell);

            return {
              horizontal: Number.parseFloat(style.borderBottomWidth),
              vertical: Number.parseFloat(style.borderRightWidth),
              color: style.borderBottomColor,
              text: style.color,
              expectedText: getComputedStyle(cell.closest(".nova-record-preview")).color,
              surface: getComputedStyle(cell.closest(".nova-record-preview__file")).backgroundColor,
            };
          });

          assert.ok(grid.horizontal > 0 && grid.vertical > 0, "Sheets need row and column grid lines");
          assert.notEqual(grid.color, grid.surface, "Sheet grid lines must be visible against the preview surface");
          assert.equal(grid.text, grid.expectedText, "Sheet text must follow the preview foreground in both themes");
        }

        const layout = await page
          .locator(".nova-record-preview")
          .evaluate((root) => {
            const box = root.getBoundingClientRect();

            const controls = root
              .querySelector(".nova-record-preview__controls")
              ?.getBoundingClientRect();

            const body = root
              .querySelector(".nova-record-preview__body")
              .getBoundingClientRect();

            return {
              overflow: root.scrollWidth > root.clientWidth + 1,
              inside:
                box.left >= 0 &&
                box.top >= 0 &&
                box.right <= window.innerWidth + 1 &&
                box.bottom <= window.innerHeight + 1,
              controlsVisible: !controls || controls.bottom <= body.bottom + 1,
              rounding: getComputedStyle(
                root.querySelector(
                  ".nova-record-preview__media, .nova-record-preview__file",
                ),
              ).borderRadius,
            };
          });

        assert.equal(
          layout.overflow,
          false,
          `${formats[index]} ${width} overflow`,
        );
        assert.equal(layout.inside, true);
        assert.equal(layout.controlsVisible, true);
        assert.notEqual(layout.rounding, "0px");
        assert.equal(await page.locator('.nova-record-preview [role="alert"]').count(), 0);
        const iconBounds = await page.getByRole("button", { name: "Download", exact: true }).boundingBox();
        const closeBounds = await page.locator(".nova-record-preview .nova-modal__close").boundingBox();
        assert.equal(iconBounds.width, closeBounds.width);
        assert.ok(Math.abs(iconBounds.y - closeBounds.y) < 2, `Download and Close align at ${width}px`);
        assert.ok(closeBounds.x - iconBounds.x - iconBounds.width < 32, "Download stays beside Close");

        if (width > 768) {
          const nextBounds = await page.getByRole("button", { name: "Next attachment", exact: true }).boundingBox();

          assert.ok(nextBounds.x + nextBounds.width <= iconBounds.x, "Attachment arrows must not overlap Download");
        }

        assert.equal(
          await page.locator(".nova-document-viewer__toolbar").count(),
          0,
        );
        assert.equal(
          await page.locator(".nova-record-preview__line-meta").count(),
          0,
        );

        if (index === 0 || index === 7) {
          const line = page.locator(".nova-record-preview__line").nth(1);
          assert.equal(await line.locator(".nova-record-preview__line-time").textContent(), "0:04");

          const beforeHover = await line.evaluate((element) => ({
            background: getComputedStyle(element).backgroundColor,
            fontSize: getComputedStyle(element).fontSize,
          }));

          await line.hover();

          const hovered = await line.evaluate((element) => ({
            background: getComputedStyle(element).backgroundColor,
            decoration: getComputedStyle(element.lastElementChild).textDecorationLine,
          }));

          assert.equal(hovered.background, beforeHover.background, "Transcript hover must not change its background");
          assert.equal(hovered.decoration, "underline");
          assert.equal(beforeHover.fontSize, "12px", `Transcript uses extra-small text at ${width}px`);
        }

        if (width > 768) {
          const sizing = await page.locator(".nova-record-preview__attachments").evaluate((element) => ({
            width: element.getBoundingClientRect().width,
            available: element.parentElement.clientWidth,
          }));

          assert.ok(sizing.width <= sizing.available / 2 + 1, "Attachment navigation uses half its previous available width");
        }

        results.push({
          format: formats[index],
          theme,
          width,
          height,
          ...layout,
        });
        await page.screenshot({
          path: resolve(output, `${formats[index]}-${theme}-${width}.png`),
        });
      }
    }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open("index=0");
  await page.getByRole("img", { name: "Stereo audio visualizer" }).waitFor();
  const download = page.getByRole("button", { name: "Download", exact: true });
  await page
    .getByRole("heading", { name: "Record preview", exact: true })
    .click();
  assert.equal(await page.getByRole("tooltip").count(), 0);
  assert.equal(await download.getAttribute("aria-expanded"), "false");
  await download.hover();
  await page.waitForTimeout(250);
  await page.getByRole("tooltip", { name: "Download", exact: true }).waitFor();
  assert.equal(await download.getAttribute("aria-expanded"), "false", "Hovering the tooltip must not open the download menu");
  assert.notEqual(
    await page
      .locator(".nova-record-preview__download-arrow")
      .evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );

  const closeBox = await page
    .locator(".nova-record-preview .nova-modal__close")
    .boundingBox();

  const downloadBox = await download.boundingBox();
  assert.equal(downloadBox.width, closeBox.width);
  assert.ok(Math.abs(downloadBox.y - closeBox.y) < 2);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.1,
  );

  const before = await page
    .locator("[data-spectrum-bar]")
    .evaluateAll((bars) => bars.map((e) => e.getAttribute("height")));

  await page.getByRole("button", { name: /Seek to 0:08/ }).click();
  await page.waitForTimeout(150);

  const after = await page
    .locator("[data-spectrum-bar]")
    .evaluateAll((bars) => bars.map((e) => e.getAttribute("height")));

  assert.notDeepEqual(before, after);
  assert.equal(after.length, 40);
  assert.equal(await page.locator('[aria-current="true"]').count(), 1);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Follow playback" }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "Follow playback" })
      .getAttribute("aria-pressed"),
    "false",
  );
  const volume = page.getByRole("slider", { name: "Volume" });
  await volume.fill("0.4");
  assert.equal(await page.locator("audio").evaluate((e) => e.volume), 0.4);
  await page.getByRole("combobox", { name: "Playback speed" }).click();
  await page.getByRole("option", { name: "1.5×", exact: true }).click();
  assert.equal(
    await page.locator("audio").evaluate((e) => e.playbackRate),
    1.5,
  );
  await download.click();
  assert.equal(await download.getAttribute("aria-expanded"), "true");
  const menuId = await download.getAttribute("aria-controls");
  assert.equal(await page.getByRole("button", { name: "Download current document" }).evaluate((button) => button.closest("[role='dialog']").id), menuId);
  const currentDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download current document" }).click();
  assert.equal(
    (await currentDownload).suggestedFilename(),
    "Waveform test recording.wav",
  );
  await download.click();
  const zipDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download all attachments" }).click();
  const zip = await zipDownload;
  await zip.saveAs(resolve(output, "attachments.zip"));
  execFileSync("python3", [
    "-c",
    'import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert len(z.namelist())==9; assert z.testzip() is None; assert b"Real text decoding test" in z.read("Preview notes.txt")',
    resolve(output, "attachments.zip"),
  ]);
  await page.emulateMedia({ reducedMotion: "reduce" });

  for (const theme of ["light", "dark"]) {
    await open(`theme=${theme}&index=6&single`);
    await page.locator('.nova-document-viewer__pdf[aria-busy="false"]').waitFor();
    assert.equal(await page.getByRole("button", { name: "Next attachment" }).count(), 0);

    const downloadBounds = await page.getByRole("button", { name: "Download", exact: true }).boundingBox();
    const closeBounds = await page.locator(".nova-modal__close").boundingBox();

    assert.ok(Math.abs(downloadBounds.y - closeBounds.y) < 2);
    assert.ok(closeBounds.x - downloadBounds.x - downloadBounds.width < 32);
    await page.evaluate(() => {
      document.documentElement.dataset.novaTheme = document.documentElement.dataset.novaTheme === "dark" ? "light" : "dark";
    });

    const filter = await page.locator(".nova-document-viewer__pdf-canvas").evaluate((canvas) => getComputedStyle(canvas).filter);

    assert.equal(filter === "none", theme === "dark", "PDF colours change without reopening the file");
  }

  await page.route("**/record-preview/notes.pdf", (route) => route.fulfill({ path: resolve(repo, "demo/public/samples/file-sample_150kB.pdf"), contentType: "application/pdf" }));
  await open("index=6&single&theme=dark");
  await page.locator('.nova-document-viewer__pdf[aria-busy="false"]').waitFor();
  assert.ok(await page.locator(".nova-document-viewer__pdf-page").count() > 1, "All PDF pages remain available");
  await page.locator(".nova-document-viewer__pdf-page").last().scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".nova-document-viewer__pdf-page:last-child canvas").width > 300);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector(".nova-document-viewer__pdf-page:first-child canvas");

    return Math.abs(canvas.width - canvas.getBoundingClientRect().width) < 2;
  });
  await page.unroute("**/record-preview/notes.pdf");
  await page.route("**/record-preview/notes.pdf", (route) => route.fulfill({ contentType: "application/pdf", body: "invalid PDF bytes" }));
  await open("index=6&single");
  await page.getByRole("alert").waitFor();
  await page.unroute("**/record-preview/notes.pdf");

  for (const state of ["processing", "loading", "failed", "denied"]) {
    await open(`state=${state}`);
    await page.screenshot({ path: resolve(output, `${state}.png`) });

    if (state === "processing")
      assert.equal(await page.locator("audio,video,iframe").count(), 0);

    if (state === "failed") await page.getByRole("alert").waitFor();
  }

  let privateRequests = 0;
  page.on("request", (req) => {
    if (req.url().includes("must-not-load")) privateRequests++;
  });
  await open("state=denied");
  await page
    .getByText("You don't have access to this document.", { exact: true })
    .waitFor();
  assert.equal(await page.locator("iframe,audio,video,img").count(), 0);
  await page.getByRole("button", { name: "Download", exact: true }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "Download current document" })
      .isDisabled(),
    true,
  );
  const allowedZipDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download all attachments" }).click();
  await (await allowedZipDownload).saveAs(resolve(output, "allowed.zip"));
  execFileSync("python3", [
    "-c",
    'import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.namelist()==["notes.txt"]; assert z.testzip() is None',
    resolve(output, "allowed.zip"),
  ]);
  await page
    .getByRole("button", { name: "Request access", exact: true })
    .click();

  const access = page.getByRole("dialog", {
    name: "Request access",
    exact: true,
  });

  assert.equal(
    await access
      .getByRole("button", { name: "Request access", exact: true })
      .isDisabled(),
    true,
  );
  await access
    .getByRole("textbox", { name: "Reason for requesting access" })
    .fill("  Review the original evidence  ");
  await access
    .getByRole("button", { name: "Request access", exact: true })
    .click();
  await access.getByRole("alert").waitFor();
  await page.screenshot({ path: resolve(output, "request-failed.png") });
  await access
    .getByRole("button", { name: "Request access", exact: true })
    .click();
  await page.getByText("Your access request has been sent.").waitFor();
  assert.equal(
    await page.locator("html").getAttribute("data-request-reason"),
    "Review the original evidence",
  );
  assert.equal(privateRequests, 0);

  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await open("state=denied&theme=dark");
    await page
      .getByRole("button", { name: "Request access", exact: true })
      .click();
    await page.screenshot({ path: resolve(output, `access-${width}.png`) });

    const bounds = await page
      .getByRole("dialog", { name: "Request access", exact: true })
      .boundingBox();

    assert.ok(
      bounds.x >= 0 &&
        bounds.y >= 0 &&
        bounds.x + bounds.width <= width &&
        bounds.y + bounds.height <= height,
    );
  }

  await page.setViewportSize({ width: 390, height: 844 });

  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await open("theme=dark&longName=1");
    const filename = page.locator(".nova-record-preview__filename");
    assert.equal(await filename.locator(":scope > :last-child").textContent(), ".wav");

    const truncation = await filename.locator(".nova-record-preview__filename-stem").evaluate((element) => ({
      clipped: element.scrollWidth > element.clientWidth,
      overflow: getComputedStyle(element).textOverflow,
    }));

    if (width <= 1440) assert.equal(truncation.clipped, true);
    assert.equal(truncation.overflow, "ellipsis");
    await page.getByRole("button", { name: "Select attachment", exact: true }).click();
    await page.getByRole("option", { name: "Preview recording with a very long descriptive attachment name for the release review.wav", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await page.screenshot({ path: resolve(output, `long-name-${width}.png`) });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/docs/record-preview", origin).href);
  await page
    .getByRole("button", { name: "Open record preview", exact: true })
    .click();
  await page.getByRole("img", { name: "Stereo audio visualizer" }).waitFor();
  await page.screenshot({ path: resolve(output, "actual-docs-mobile.png") });
  await page.setViewportSize({ width: 320, height: 568 });
  const transcriptPanel = page.locator(".nova-record-preview__lines");
  await transcriptPanel.hover();
  await page.mouse.wheel(0, 400);
  await page.waitForFunction(() => document.querySelector(".nova-record-preview__lines").scrollTop > 0);
  assert.equal(await page.getByRole("button", { name: "Follow playback" }).getAttribute("aria-pressed"), "false");
  await page.getByRole("button", { name: "Follow playback" }).click();
  await page.waitForFunction(() => document.querySelector(".nova-record-preview__lines").scrollTop === 0);
  await page.screenshot({ path: resolve(output, "actual-docs-320.png") });
  assert.deepEqual(errors, []);
  await writeFile(
    resolve(output, "results.json"),
    JSON.stringify(
      {
        results,
        checks:
          "playback, real SVG updates, transcript seek/follow, volume, speed, hover, icon sizing, downloads, ZIP integrity, access failure/retry, denied fetch exclusion",
        errors,
      },
      null,
      2,
    ),
  );
  console.log(
    `PASS: ${results.length} format/theme/viewport combinations and interaction checks`,
  );
} finally {
  await browser.close();
  await server.close();
}
