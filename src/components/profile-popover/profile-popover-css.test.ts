/**
 * jsdom applies no media queries, so this reads the shipped stylesheet. The
 * trigger's avatar is aria-hidden beside the name, so on a phone the name is
 * hidden from sight only: display: none would leave the button unnamed.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "styles/profile-popover.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

function narrowRuleFor(selector: string): string {
  const media = /@media \(width <= 768px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";

  const rule = [...media.matchAll(/([^{}]+)\{([^}]*)\}/g)].find(([, selectors]) =>
    selectors!.split(",").some((s) => s.trim() === selector),
  );

  return rule?.[2] ?? "";
}

describe("ProfilePopover trigger at phone width", () => {
  it.each([
    ".nova-app-header__profile .nova-app-header__user-info",
    ".nova-app-header .nova-profile-menu__trigger-info",
  ])("keeps %s readable by assistive technology", (selector) => {
    const body = narrowRuleFor(selector);

    expect(body).toMatch(/clip: rect\(0, 0, 0, 0\);/);
    expect(body).not.toMatch(/display:\s*none/);
  });
});
