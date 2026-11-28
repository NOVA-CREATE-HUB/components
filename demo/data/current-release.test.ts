import { describe, expect, it } from "vitest";
import release from "./current-release.json";

describe("What's new release collection", () => {
  it("keeps the curated collection's stable version, series and baseline metadata", () => {
    expect(release.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(release.series).toBe(release.version.split(".").slice(0, 2).join("."));
    expect(release.baselineCommit).toMatch(/^[\da-f]{40}$/i);
    expect(Number.isNaN(Date.parse(release.baselinePublishedAt))).toBe(false);
  });

  it("uses a baseline before the current minor release, including patch bumps", () => {
    const [major, minor] = release.version.split(".").map(Number);
    const [baselineMajor, baselineMinor] = release.baseline.split(".").map(Number);

    expect(baselineMajor < major || (baselineMajor === major && baselineMinor < minor)).toBe(true);
  });

  it("retains the original 2.5 component collection across patch releases", () => {
    if (release.series !== "2.5") return;

    const ids = release.entries.map((entry) => entry.id);

    expect(ids).toEqual(expect.arrayContaining([
      "record-preview", "processing-widget", "record-cell", "item-browser", "popup",
      "bulk-import-modal", "combobox", "document-viewer", "app-header", "theme", "command",
      "button-list", "banner", "sidebar", "table", "badge", "error-screen", "login-screen",
      "design-standards", "tree-shaking",
    ]));
  });
});
