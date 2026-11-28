import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useTableFilter } from "./useTableFilter";
import { renderHookWithLocation } from "../test/lib/routerHarness";

describe("useTableFilter", () => {
  it("setFilter keeps both of two quick picks made before a re-render", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableFilter(),
    );

    // Two picks in one tick, the way a reader clicks a second filter before
    // the router has committed the first write.
    act(() => {
      result.current.setFilter("status", "active");
      result.current.setFilter("authorisation", "released");
    });

    expect(getSearchParams().get("f_status")).toBe("active");
    expect(getSearchParams().get("f_authorisation")).toBe("released");
    expect(result.current.filters).toEqual({
      status: "active",
      authorisation: "released",
    });
  });

  it("setFilters replaces the whole filter set and drops empty values", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableFilter(),
      ["/?f_status=active&f_role=admin"],
    );

    act(() => {
      result.current.setFilters({ status: "inactive", region: null, team: "" });
    });

    expect(result.current.filters).toEqual({ status: "inactive" });
    expect(getSearchParams().get("f_status")).toBe("inactive");
    expect(getSearchParams().has("f_role")).toBe(false);
    expect(getSearchParams().has("f_region")).toBe(false);
    expect(getSearchParams().has("f_team")).toBe(false);
  });

  it("setFilters and a single pick made in one tick both land", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableFilter(),
    );

    act(() => {
      result.current.setFilters({ status: "active" });
      result.current.setFilter("authorisation", "released");
    });

    expect(getSearchParams().get("f_status")).toBe("active");
    expect(getSearchParams().get("f_authorisation")).toBe("released");
  });

  it("resetFilters clears every pick in the same write", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableFilter(),
      ["/?f_status=active&f_role=admin"],
    );

    act(() => {
      result.current.resetFilters();
    });

    expect(result.current.filters).toEqual({});
    expect(getSearchParams().has("f_status")).toBe(false);
    expect(getSearchParams().has("f_role")).toBe(false);
  });
});
