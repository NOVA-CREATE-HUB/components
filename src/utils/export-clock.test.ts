import { describe, expect, it } from "vitest";
import { formatFilenameTimestamp } from "./export";

describe("export filename clock", () => {
  it.each([
    ["2026-11-04T14:30:00Z", "2026-11-04_1430"],
    ["2026-11-04T00:05:00Z", "2026-11-04_0005"],
  ])("uses Accra date and time for %s", (instant, filename) => {
    expect(formatFilenameTimestamp(new Date(instant))).toBe(filename);
  });
});
