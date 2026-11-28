import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useFacetState, useViewState } from "./useItemBrowserState";

function routerAt(url: string) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;
  };
}

describe("useViewState", () => {
  it("reads the view from the URL and writes it back", () => {
    const { result } = renderHook(
      () => ({ state: useViewState(), location: useLocation() }),
      { wrapper: routerAt("/records?view=list") },
    );

    expect(result.current.state[0]).toBe("list");

    act(() => result.current.state[1]("grid"));

    // The default leaves the URL clean.
    expect(result.current.state[0]).toBe("grid");
    expect(result.current.location.search).toBe("");
  });

  it("reads anything unrecognised as the default", () => {
    const { result } = renderHook(() => useViewState(), {
      wrapper: routerAt("/records?view=tiles"),
    });

    expect(result.current[0]).toBe("grid");
  });
});

describe("useFacetState", () => {
  it("reads picked values from the table's filter param", () => {
    const { result } = renderHook(() => useFacetState("directorate"), {
      wrapper: routerAt("/records?f_directorate=fin,gov"),
    });

    expect(result.current[0]).toEqual(["fin", "gov"]);
  });

  it("writes picks to the URL, goes back to page 1, and drops the param when emptied", () => {
    const { result } = renderHook(
      () => ({ state: useFacetState("directorate"), location: useLocation() }),
      { wrapper: routerAt("/records?page=3") },
    );

    act(() => result.current.state[1](["hr", "fin"]));

    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("f_directorate")).toBe("hr,fin");
    expect(params.get("page")).toBe("1");
    expect(result.current.state[0]).toEqual(["hr", "fin"]);

    act(() => result.current.state[1]([]));

    expect(new URLSearchParams(result.current.location.search).has("f_directorate")).toBe(false);
  });

  it("reads the destination URL on navigation and restores shared state on back", () => {
    const { result } = renderHook(
      () => ({ view: useViewState("records-view"), facet: useFacetState("status", { paramPrefix: "records" }), navigate: useNavigate() }),
      { wrapper: routerAt("/records?records-view=list&records.f_status=active") },
    );

    expect(result.current.view[0]).toBe("list");
    expect(result.current.facet[0]).toEqual(["active"]);
    act(() => result.current.navigate("/other?campaign=review"));
    expect(result.current.view[0]).toBe("grid");
    expect(result.current.facet[0]).toEqual([]);

    act(() => result.current.navigate(-1));
    expect(result.current.view[0]).toBe("list");
    expect(result.current.facet[0]).toEqual(["active"]);
  });

  it("keeps independent collections, their views and unrelated URL state intact", () => {
    const { result } = renderHook(
      () => ({ records: useFacetState("status", { paramPrefix: "records" }), members: useFacetState("status", { paramPrefix: "members" }), view: useViewState("records-view"), location: useLocation() }),
      { wrapper: routerAt("/records?members.f_status=invited&members.page=4&records.page=7&campaign=review") },
    );

    act(() => result.current.records[1](["active"]));
    act(() => result.current.view[1]("list"));
    expect(result.current.members[0]).toEqual(["invited"]);

    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("members.page")).toBe("4");
    expect(params.get("records.page")).toBe("1");
    expect(params.get("campaign")).toBe("review");
    expect(params.get("records-view")).toBe("list");
  });
});
