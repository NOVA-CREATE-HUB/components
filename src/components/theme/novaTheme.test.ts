import { afterEach, describe, expect, it, vi } from "vitest";
import { novaTheme } from "./novaTheme";

afterEach(() => {
  vi.unstubAllGlobals();
  document.getElementById("nova-theme-overrides")?.remove();
});

describe("novaTheme", () => {
  it("injects a single style tag with light/dark selectors", () => {
    novaTheme({
      light: { primary: "#1d4ed8" },
      dark: { primary: "#ef4444" },
    });

    const styleTag = document.getElementById("nova-theme-overrides");
    expect(styleTag).not.toBeNull();
    expect(styleTag?.tagName).toBe("STYLE");
    expect(styleTag?.textContent).toContain(
      '[data-nova-theme="light"], .nova-theme[data-nova-theme="light"]',
    );
    expect(styleTag?.textContent).toContain(
      '[data-nova-theme="dark"], .nova-theme[data-nova-theme="dark"]',
    );
    expect(styleTag?.textContent).toContain("--nova-primary: #1d4ed8;");
    expect(styleTag?.textContent).toContain("--nova-primary: #ef4444;");
  });

  it("reuses the same tag and replaces content on repeat calls", () => {
    novaTheme({ light: { primary: "#1d4ed8" } });
    novaTheme({ light: { primary: "#059669" } });

    const tags = document.querySelectorAll("#nova-theme-overrides");
    expect(tags).toHaveLength(1);
    expect(tags[0].textContent).toContain("--nova-primary: #059669;");
    expect(tags[0].textContent).not.toContain("#1d4ed8");
  });

  it("omits declarations for an unset mode", () => {
    novaTheme({ dark: { primary: "#ef4444" } });

    const styleTag = document.getElementById("nova-theme-overrides");
    expect(styleTag?.textContent).toContain("--nova-primary: #ef4444;");

    const lightBlock = styleTag?.textContent?.split('.nova-theme[data-nova-theme="dark"]')[0];
    expect(lightBlock).not.toContain("--nova-primary");
  });

  it("injects component-scoped rules under a descendant selector", () => {
    novaTheme({
      components: {
        AppHeader: {
          light: { bg: "#111827" },
          dark: { bg: "#000000" },
        },
        Card: {
          light: { padding: "24px" },
        },
      },
    });

    const css = document.getElementById("nova-theme-overrides")?.textContent ?? "";
    expect(css).toContain('[data-nova-theme="light"] .nova-app-header {');
    expect(css).toContain('[data-nova-theme="dark"] .nova-app-header {');
    expect(css).toContain("--nova-app-header-bg: #111827;");
    expect(css).toContain("--nova-app-header-bg: #000000;");
    expect(css).toContain('[data-nova-theme="light"] .nova-card {');
    expect(css).toContain("--nova-card-padding: 24px;");
    expect(css).not.toContain('[data-nova-theme="dark"] .nova-card {');
  });

  it("skips a component entry with no overrides for either mode", () => {
    novaTheme({ components: { Card: {} } });

    const css = document.getElementById("nova-theme-overrides")?.textContent ?? "";
    expect(css).not.toContain(".nova-card");
  });

  it("applies 'all' to both modes when neither sets its own value", () => {
    novaTheme({ all: { radiusBase: "12px" } });

    const css = document.getElementById("nova-theme-overrides")?.textContent ?? "";
    const [lightBlock, darkBlock] = css.split('.nova-theme[data-nova-theme="dark"]');
    expect(lightBlock).toContain("--nova-radius-base: 12px;");
    expect(darkBlock).toContain("--nova-radius-base: 12px;");
  });

  it("lets a mode-specific value win over 'all' for the same token", () => {
    novaTheme({
      all: { primary: "#000000" },
      light: { primary: "#1d4ed8" },
    });

    const css = document.getElementById("nova-theme-overrides")?.textContent ?? "";
    const [lightBlock, darkBlock] = css.split('.nova-theme[data-nova-theme="dark"]');
    expect(lightBlock).toContain("--nova-primary: #1d4ed8;");
    expect(lightBlock).not.toContain("#000000");
    expect(darkBlock).toContain("--nova-primary: #000000;");
  });

  it("supports 'all' on component overrides too", () => {
    novaTheme({
      components: {
        Card: {
          all: { padding: "16px" },
          dark: { padding: "20px" },
        },
      },
    });

    const css = document.getElementById("nova-theme-overrides")?.textContent ?? "";
    const [lightBlock, darkBlock] = css.split('[data-nova-theme="dark"] .nova-card');
    expect(lightBlock).toContain("--nova-card-padding: 16px;");
    expect(darkBlock).toContain("--nova-card-padding: 20px;");
  });

  it("is a no-op when document is unavailable (SSR)", () => {
    vi.stubGlobal("document", undefined);

    expect(() => novaTheme({ light: { primary: "#1d4ed8" } })).not.toThrow();
  });

  it("ignores an unknown component key rather than crashing", () => {
    expect(() =>
      novaTheme({
        // @ts-expect-error -- deliberately an invalid component name to exercise the runtime guard
        components: { NotAComponent: { light: { foo: "bar" } } },
      }),
    ).not.toThrow();

    const css = document.getElementById("nova-theme-overrides")?.textContent ?? "";
    expect(css).toBe("");
  });
});
