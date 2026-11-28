import { renderHook, act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import { useTablePagination } from "./useTablePagination";

/**
 * Wraps children in MemoryRouter and captures the current location.search
 * into the provided ref after every render.
 */
function LocationCapture({
  children,
  searchRef,
}: {
  children: React.ReactNode;
  searchRef: React.MutableRefObject<string>;
}) {
  const location = useLocation();
  searchRef.current = location.search;

  return <>{children}</>;
}

function renderHookWithLocation<TResult>(
  hook: () => TResult,
  initialEntries: string[] = ["/"],
) {
  const searchRef: React.MutableRefObject<string> = { current: "" };

  const utils = renderHook(hook, {
    wrapper: ({ children }) => (
      <MemoryRouter initialEntries={initialEntries}>
        <LocationCapture searchRef={searchRef}>
          {children}
        </LocationCapture>
      </MemoryRouter>
    ),
  });

  return {
    ...utils,
    getSearchParams: () => new URLSearchParams(searchRef.current),
  };
}

describe("useTablePagination", () => {
  it("returns defaults when URL is empty", () => {
    const { result } = renderHookWithLocation(() => useTablePagination());

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(10);
  });

  it("reads initial values from URL params", () => {
    const { result } = renderHookWithLocation(
      () => useTablePagination(),
      ["/?page=3&pageSize=50"],
    );

    expect(result.current.page).toBe(3);
    expect(result.current.pageSize).toBe(50);
  });

  it.each([
    "/?page=0&pageSize=0",
    "/?page=-3&pageSize=-10",
    "/?page=x&pageSize=y",
    "/?page=2.7&pageSize=25rows",
    "/?page=Infinity&pageSize=9007199254740992",
  ])(
    "falls back to the defaults for %s, so a fetch never asks for an empty or inverted page",
    (url) => {
      const { result } = renderHookWithLocation(() => useTablePagination(), [url]);

      expect(result.current.page).toBe(1);
      expect(result.current.pageSize).toBe(10);
    },
  );

  it("keeps the page size the URL gives when it is valid", () => {
    const { result } = renderHookWithLocation(() => useTablePagination(), ["/?pageSize=20"]);

    expect(result.current.pageSize).toBe(20);
  });

  it.each([
    [undefined, 100000],
    [[20, 50], 50],
    [[25, 50, 200], 200],
  ])(
    "only caps a page size when options are supplied (options %j give %i)",
    (pageSizeOptions, expected) => {
      const { result } = renderHookWithLocation(
        () => useTablePagination({ pageSizeOptions }),
        ["/?pageSize=100000"],
      );

      expect(result.current.pageSize).toBe(expected);
    },
  );

  it("keeps a custom default above the standard pager sizes", () => {
    const { result } = renderHookWithLocation(() => useTablePagination({ defaultPageSize: 200 }));

    expect(result.current.pageSize).toBe(200);
  });

  it("respects custom defaults", () => {
    const { result } = renderHookWithLocation(
      () => useTablePagination({ defaultPage: 5, defaultPageSize: 10 }),
    );

    expect(result.current.page).toBe(5);
    expect(result.current.pageSize).toBe(10);
  });

  it("setPage updates URL and state", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTablePagination(),
    );

    act(() => {
      result.current.setPage(4);
    });

    expect(result.current.page).toBe(4);
    expect(getSearchParams().get("page")).toBe("4");
  });

  it("setPageSize updates URL, resets page to default", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTablePagination({ defaultPage: 1 }),
    );

    act(() => {
      result.current.setPage(5);
    });
    act(() => {
      result.current.setPageSize(50);
    });

    expect(result.current.pageSize).toBe(50);
    expect(result.current.page).toBe(1);
    expect(getSearchParams().get("pageSize")).toBe("50");
    expect(getSearchParams().get("page")).toBe("1");
  });

  it("reset removes page and pageSize from URL", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTablePagination(),
      ["/?page=7&pageSize=30"],
    );

    act(() => {
      result.current.reset();
    });

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(10);
    expect(getSearchParams().has("page")).toBe(false);
    expect(getSearchParams().has("pageSize")).toBe(false);
  });

  it("reset preserves unrelated parameters and the other table's page", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTablePagination({ paramPrefix: "members", defaultPageSize: 200 }),
      ["/?members.page=7&members.pageSize=25&page=4&view=list&tab=files"],
    );

    act(() => result.current.reset());

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(200);
    const params = getSearchParams();
    expect(params.has("members.page")).toBe(false);
    expect(params.has("members.pageSize")).toBe(false);
    expect(params.get("page")).toBe("4");
    expect(params.get("view")).toBe("list");
    expect(params.get("tab")).toBe("files");
  });

  it("uses paramPrefix for namespaced keys", () => {
    const { result } = renderHookWithLocation(
      () => useTablePagination({ paramPrefix: "members" }),
      ["/?members.page=2&members.pageSize=25"],
    );

    expect(result.current.page).toBe(2);
    expect(result.current.pageSize).toBe(25);
  });

  it("ignores unprefixed keys when prefix is set", () => {
    const { result } = renderHookWithLocation(
      () => useTablePagination({ paramPrefix: "members" }),
      ["/?page=99&members.page=3"],
    );

    expect(result.current.page).toBe(3);
  });
});
