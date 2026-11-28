/**
 * jsdom does no layout, so these read the shipped stylesheet: a long file name
 * with no spaces must wrap inside the refusal dialog at 320 and 390 px.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "styles/upload-field.css"), "utf8");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}

describe("UploadField refusal dialog styles", () => {
  it("breaks an unbroken file name anywhere instead of clipping it", () => {
    expect(ruleBody(".nova-upload-field__dialog-filename")).toMatch(/overflow-wrap:\s*anywhere;/);
  });
});
