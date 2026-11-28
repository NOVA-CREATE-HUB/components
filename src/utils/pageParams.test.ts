import { describe, expect, it } from "vitest";
import { readPageSize, readPositiveInt } from "./pageParams";

describe("readPositiveInt", () => {
  it.each([
    "",
    "0",
    "-10",
    "2.7",
    "25rows",
    "Infinity",
    "9007199254740992",
    " 25 ",
    "25\n",
    "25.0",
    "1e2",
    "0x10",
  ])("uses the fallback for the entire invalid value %j", (value) => {
    const params = new URLSearchParams({ "members.page": value, view: "list" });

    expect(readPositiveInt(params, "members.page", 3)).toBe(3);
    expect(params.get("members.page")).toBe(value);
    expect(params.get("view")).toBe("list");
  });

  it.each(["1", "25", "200", "9007199254740991"])(
    "accepts the positive safe integer %s",
    (value) => {
      expect(readPositiveInt(new URLSearchParams({ page: value }), "page", 3)).toBe(Number(value));
    },
  );

  it("uses the fallback for a missing value", () => {
    expect(readPositiveInt(new URLSearchParams(), "page", 3)).toBe(3);
  });
});

describe("readPageSize", () => {
  it("keeps a custom page size when no cap is configured", () => {
    expect(readPageSize(new URLSearchParams("pageSize=200"), "pageSize", 10)).toBe(200);
  });

  it("keeps a custom default when no cap is configured", () => {
    expect(readPageSize(new URLSearchParams(), "pageSize", 200)).toBe(200);
  });

  it("caps at the largest explicitly configured option", () => {
    expect(readPageSize(new URLSearchParams("pageSize=100000"), "pageSize", 25, [25, 50, 200])).toBe(200);
  });

  it("accepts a configured 200-row page", () => {
    expect(readPageSize(new URLSearchParams("pageSize=200"), "pageSize", 25, [25, 50, 200])).toBe(200);
  });

  it("leaves a page size uncapped for an empty options list", () => {
    expect(readPageSize(new URLSearchParams("pageSize=200"), "pageSize", 10, [])).toBe(200);
  });
});
