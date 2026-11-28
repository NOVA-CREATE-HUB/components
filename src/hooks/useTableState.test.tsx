import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import {
  useTableFilter,
  useTableState,
  type UseTableStateReturn,
} from "./useTableState";
import { renderHookWithLocation } from "../test/lib/routerHarness";

interface CapturedHook {
  current: UseTableStateReturn | null;
}

function mounted(captured: CapturedHook): UseTableStateReturn {
  if (!captured.current) {
    throw new Error("useTableState is not mounted");
  }

  return captured.current;
}

describe("useTableState", () => {
  it("returns defaults when URL is empty", () => {
    const { result } = renderHookWithLocation(() => useTableState());

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(10);
    expect(result.current.search).toBe("");
    expect(result.current.filters).toEqual({});
    expect(result.current.sort).toBeNull();
  });

  it("reads all values from URL params", () => {
    const { result } = renderHookWithLocation(
      () => useTableState(),
      [
        "/?page=3&pageSize=50&search=hello&f_status=active&f_role=admin&sort=name&direction=asc",
      ],
    );

    expect(result.current.page).toBe(3);
    expect(result.current.pageSize).toBe(50);
    expect(result.current.search).toBe("hello");
    expect(result.current.filters).toEqual({
      status: "active",
      role: "admin",
    });
    expect(result.current.sort).toEqual({
      column: "name",
      direction: "asc",
    });
  });

  it("falls back to the defaults for a zero or negative page and page size", () => {
    const { result } = renderHookWithLocation(
      () => useTableState(),
      ["/?page=0&pageSize=-10"],
    );

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(10);
  });

  it.each([
    [undefined, 100000],
    [[20, 50], 50],
    [[25, 50, 200], 200],
  ])(
    "only caps a page size when options are supplied (options %j give %i)",
    (pageSizeOptions, expected) => {
      const { result } = renderHookWithLocation(
        () => useTableState({ pageSizeOptions }),
        ["/?pageSize=100000"],
      );

      expect(result.current.pageSize).toBe(expected);
    },
  );

  it.each(["2.7", "25rows", "Infinity", "9007199254740992"])(
    "uses the configured defaults for the invalid URL value %s",
    (value) => {
      const { result } = renderHookWithLocation(
        () => useTableState({ defaultPage: 3, defaultPageSize: 200 }),
        [`/?page=${value}&pageSize=${value}`],
      );

      expect(result.current.page).toBe(3);
      expect(result.current.pageSize).toBe(200);
    },
  );

  it("keeps a custom default above the standard pager sizes", () => {
    const { result } = renderHookWithLocation(() => useTableState({ defaultPageSize: 200 }));

    expect(result.current.pageSize).toBe(200);
    expect(result.current.pageSizeOptions).toEqual([10, 20, 50, 100]);
  });

  it("setSearch writes to URL and resets page", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setPage(7);
    });
    act(() => {
      result.current.setSearch("test");
    });

    expect(result.current.search).toBe("test");
    expect(result.current.page).toBe(1);
    expect(getSearchParams().get("search")).toBe("test");
    expect(getSearchParams().get("page")).toBe("1");
  });

  it("setSearch clears param when empty", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?search=old"],
    );

    act(() => {
      result.current.setSearch("");
    });

    expect(result.current.search).toBe("");
    expect(getSearchParams().has("search")).toBe(false);
  });

  it("setFilters writes multiple filter params", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setFilters({ status: "active", role: "admin" });
    });

    expect(result.current.filters).toEqual({
      status: "active",
      role: "admin",
    });
    expect(getSearchParams().get("f_status")).toBe("active");
    expect(getSearchParams().get("f_role")).toBe("admin");
    expect(getSearchParams().get("page")).toBe("1");
  });

  it("setFilters removes existing filters not in the new set", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?f_status=active&f_role=admin"],
    );

    act(() => {
      result.current.setFilters({ status: "inactive" });
    });

    expect(result.current.filters).toEqual({ status: "inactive" });
    expect(getSearchParams().has("f_role")).toBe(false);
  });

  it("setFilter updates a single filter", () => {
    const { result } = renderHookWithLocation(() => useTableState());

    act(() => {
      result.current.setFilters({ status: "active", role: "admin" });
    });
    act(() => {
      result.current.setFilter("status", "pending");
    });

    expect(result.current.filters).toEqual({
      status: "pending",
      role: "admin",
    });
  });

  it("setFilter keeps both of two quick picks made before a re-render", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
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

  it("setFilter removes the key when value is empty string", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?f_status=active&f_role=admin"],
    );

    act(() => {
      result.current.setFilter("status", "");
    });

    expect(result.current.filters).toEqual({ role: "admin" });
    expect(getSearchParams().has("f_status")).toBe(false);
  });

  it("setSort writes column and direction to URL", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setSort({ column: "name", direction: "desc" });
    });

    expect(result.current.sort).toEqual({ column: "name", direction: "desc" });
    expect(getSearchParams().get("sort")).toBe("name");
    expect(getSearchParams().get("direction")).toBe("desc");
  });

  it("setSort null clears params", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?sort=name&direction=asc"],
    );

    act(() => {
      result.current.setSort(null);
    });

    expect(result.current.sort).toBeNull();
    expect(getSearchParams().has("sort")).toBe(false);
  });

  it("resetAll clears all table params", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      [
        "/?page=5&pageSize=30&search=query&f_status=active&sort=name&direction=asc",
      ],
    );

    act(() => {
      result.current.resetAll();
    });

    const params = getSearchParams();
    expect(params.has("page")).toBe(false);
    expect(params.has("pageSize")).toBe(false);
    expect(params.has("search")).toBe(false);
    expect(params.has("f_status")).toBe(false);
    expect(params.has("sort")).toBe(false);
    expect(params.has("direction")).toBe(false);
  });

  it("respects paramPrefix for namespacing", () => {
    const { result } = renderHookWithLocation(
      () => useTableState({ paramPrefix: "members" }),
      [
        "/?members.page=3&members.pageSize=25&members.search=test&members.f_role=admin&members.sort=name&members.direction=desc",
      ],
    );

    expect(result.current.page).toBe(3);
    expect(result.current.pageSize).toBe(25);
    expect(result.current.search).toBe("test");
    expect(result.current.filters).toEqual({ role: "admin" });
    expect(result.current.sort).toEqual({ column: "name", direction: "desc" });
  });

  it("resetAll preserves unrelated route, view and other collection parameters", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?page=5&f_status=active&tab=files&view=list&members.page=3&campaign=review"],
    );

    act(() => result.current.resetAll());

    const params = getSearchParams();
    expect(params.has("page")).toBe(false);
    expect(params.has("f_status")).toBe(false);
    expect(params.get("tab")).toBe("files");
    expect(params.get("view")).toBe("list");
    expect(params.get("members.page")).toBe("3");
    expect(params.get("campaign")).toBe("review");
  });

  it("respects defaultFilters", () => {
    const { result } = renderHookWithLocation(
      () => useTableState({ defaultFilters: { status: "active" } }),
    );

    expect(result.current.filters).toEqual({ status: "active" });
  });

  it("pagination setters still work via composition", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setPage(3);
    });

    expect(result.current.page).toBe(3);
    expect(getSearchParams().get("page")).toBe("3");
  });

  it("setSearch and a filter pick made in one tick both land", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setSearch("abc");
      result.current.setFilter("status", "active");
    });

    expect(getSearchParams().get("search")).toBe("abc");
    expect(getSearchParams().get("f_status")).toBe("active");
  });

  it("resetAll and a filter pick made in one tick both land", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?f_status=active&search=x&page=3"],
    );

    act(() => {
      result.current.resetAll();
      result.current.setFilter("role", "admin");
    });

    expect(getSearchParams().has("f_status")).toBe(false);
    expect(getSearchParams().has("search")).toBe(false);
    expect(getSearchParams().get("f_role")).toBe("admin");
  });

  it("clearing one filter and picking another in one tick both land", () => {
    const { result, getSearchParams } = renderHookWithLocation(
      () => useTableState(),
      ["/?f_status=active&f_role=admin"],
    );

    act(() => {
      result.current.setFilter("status", null);
      result.current.setFilter("role", "viewer");
    });

    expect(getSearchParams().has("f_status")).toBe(false);
    expect(getSearchParams().get("f_role")).toBe("viewer");
  });

  it("setFilter resets a committed page to 1", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setPage(4);
    });
    act(() => {
      result.current.setFilter("status", "active");
    });

    expect(getSearchParams().get("page")).toBe("1");
    expect(getSearchParams().get("f_status")).toBe("active");
  });

  it("setFilters resets a committed page to 1", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setPage(4);
    });
    act(() => {
      result.current.setFilters({ status: "active" });
    });

    expect(getSearchParams().get("page")).toBe("1");
    expect(getSearchParams().get("f_status")).toBe("active");
  });

  it("setPageSize resets a committed page to 1", () => {
    const { result, getSearchParams } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setPage(4);
    });
    act(() => {
      result.current.setPageSize(20);
    });

    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(20);
    expect(getSearchParams().get("page")).toBe("1");
  });

  it("does not bring back a page from before Back when a sort follows", () => {
    const { result, getSearchParams, go } = renderHookWithLocation(() =>
      useTableState(),
    );

    act(() => {
      result.current.setPage(2);
    });
    act(() => {
      go(-1);
    });
    act(() => {
      result.current.setSort({ column: "name", direction: "asc" });
    });

    expect(getSearchParams().get("page")).toBe("1");
    expect(getSearchParams().get("sort")).toBe("name");
  });

  it("keeps two picks made while a data-router navigation is pending", async () => {
    let deferLoader = false;
    const releases: Array<() => void> = [];
    const captured: CapturedHook = { current: null };

    function Probe() {
      captured.current = useTableState();

      return null;
    }

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <Probe />,
          loader: () =>
            deferLoader
              ? new Promise<null>((resolve) =>
                  releases.push(() => resolve(null)),
                )
              : null,
        },
      ],
      { initialEntries: ["/"] },
    );

    render(<RouterProvider router={router} />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    deferLoader = true;
    act(() => {
      captured.current?.setFilter("status", "active");
      captured.current?.setFilter("authorisation", "released");
    });
    await act(async () => {
      releases.forEach((release) => release());
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    const params = new URLSearchParams(router.state.location.search);
    expect(params.get("f_status")).toBe("active");
    expect(params.get("f_authorisation")).toBe("released");
  });

  it("a Back to an equal search string does not revive a pending write", async () => {
    let holdSort = false;
    const captured: CapturedHook = { current: null };

    function Probe() {
      captured.current = useTableState();

      return null;
    }

    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <Probe />,
          loader: ({ request }) => {
            if (holdSort && new URL(request.url).searchParams.has("sort")) {
              return new Promise<null>(() => {});
            }

            return null;
          },
        },
      ],
      { initialEntries: ["/", "/"], initialIndex: 1 },
    );

    render(<RouterProvider router={router} />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    holdSort = true;
    act(() => {
      mounted(captured).setSort({ column: "name", direction: "asc" });
    });
    await act(async () => {
      await router.navigate(-1);
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    holdSort = false;
    act(() => {
      mounted(captured).setFilter("status", "active");
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    const params = new URLSearchParams(router.state.location.search);
    expect(params.get("sort")).toBeNull();
    expect(params.get("f_status")).toBe("active");
  });

  it("writes from two hook instances in one tick both land", () => {
    const { result, getSearchParams } = renderHookWithLocation(() => ({
      filter: useTableFilter(),
      table: useTableState(),
    }));

    act(() => {
      result.current.filter.setFilter("status", "active");
      result.current.table.setFilter("authorisation", "released");
    });

    expect(getSearchParams().get("f_status")).toBe("active");
    expect(getSearchParams().get("f_authorisation")).toBe("released");
  });
});
