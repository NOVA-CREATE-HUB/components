import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repository = resolve(import.meta.dirname, "..");

describe("Next public entry", () => {
  it("exports the shared Launchpad and provider without reaching React Router", () => {
    const output = execFileSync(process.execPath, [resolve(repository, "scripts/check-framework-entry.mjs")], {
      cwd: repository,
      encoding: "utf8",
      timeout: 15000,
    });

    expect(JSON.parse(output)).toEqual({ entry: "./src/next-index", launchpad: true, reactRouterImported: false });
  });
});
