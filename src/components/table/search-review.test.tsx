import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createMemoryRouter, Link, MemoryRouter, redirect, Route, Router, RouterProvider, Routes, useBlocker, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { setRouterAdapter } from "../../adapters/registry";
import { useReactRouterAdapter } from "../../adapters/react-router-adapter";
import { RouterAdapterProvider } from "../../contexts/router-adapter-context";
import { useTableState, type UseTableStateReturn } from "../../hooks/useTableState";
import type { RouterAdapterValue } from "../../types/router-adapter";
import { Table } from "./Table";
import { TableSearch } from "./TableHeader";

// George's review of e87b16f..2cd70b9 on PR155, one case per finding. Real timers in 10 ms steps, so React renders between them.
afterEach(() => setRouterAdapter(useReactRouterAdapter));

const wait = async (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += 10) await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
};

const input = () => screen.getByPlaceholderText("Search...");

const type = (value: string) => fireEvent.change(input(), { target: { value } });

const loader = (ms: number) => {
  let first = true;

  return async () => {
    if (!first) await new Promise(resolve => setTimeout(resolve, ms));
    first = false;

    return null;
  };
};

/** A loader that is slow on every call, the first included. */
const slow = (ms: number) => async () => {
  await new Promise(resolve => setTimeout(resolve, ms));

  return null;
};

let table: UseTableStateReturn | undefined;

let navigate: ReturnType<typeof useNavigate> | undefined;

function Fixture({ debounceMs = 50 }: { debounceMs?: number }) {
  table = useTableState({ paramPrefix: "t" });
  navigate = useNavigate();

  return <Table paramPrefix="t"><TableSearch debounceMs={debounceMs} /><Link to="/other">Other</Link></Table>;
}

// react-router's navigate("#section2") also clears the search, which is a real search change, so this keeps the search.
it("keeps and writes an edit when a navigation changes only the hash", async () => {
  const router = createMemoryRouter([{ path: "/", Component: () => <Fixture /> }], { initialEntries: ["/?x=1"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("typed");
  act(() => { void navigate?.("?x=1#section2"); });
  await wait(150);
  expect(input()).toHaveValue("typed");
  expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("typed");
  router.dispose();
});

it("keeps the text when a chip handler toggles state and sets filters", async () => {
  function Chips() {
    const [open, setOpen] = useState(false);
    const state = useTableState({ paramPrefix: "t" });

    return <Table paramPrefix="t"><TableSearch debounceMs={200} /><button data-open={open} onClick={() => { setOpen(!open); state.setFilters({ st: "y" }); }}>Chip</button></Table>;
  }

  const router = createMemoryRouter([{ path: "/", Component: Chips, loader: loader(50) }], { initialEntries: ["/"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("typed");
  fireEvent.click(screen.getByRole("button", { name: "Chip" }));
  await wait(400);
  expect(input()).toHaveValue("typed");
  expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toMatchObject({ "t.f_st": "y", "t.search": "typed" });
  router.dispose();
});

it("lets the reader leave for another page while an edit is unsaved", async () => {
  const router = createMemoryRouter([{ path: "/inv", Component: () => <Fixture /> }, { path: "/other", Component: () => <p>Other page</p>, loader: slow(500) }], { initialEntries: ["/inv?t.search=x"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("xy");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(700);
  expect(router.state.location.pathname).toBe("/other");
  expect(router.state.location.search).toBe("");
  expect(screen.getByText("Other page")).toBeInTheDocument();
  router.dispose();
});

it("coordinates an injected adapter with the data router's pending navigation", async () => {
  setRouterAdapter(function useOwnAdapter() {
    const [searchParams] = useSearchParams();
    const routerNavigate = useNavigate();

    const setSearchParams = useMemo<RouterAdapterValue["setSearchParams"]>(() => (next, options) => {
      const params = next instanceof URLSearchParams ? next : next(new URLSearchParams(window.location.search));

      void routerNavigate({ search: params.toString() ? `?${params.toString()}` : "" }, { replace: options?.replace ?? false });
    }, [routerNavigate]);

    return useMemo(() => ({ searchParams, setSearchParams, Link }), [searchParams, setSearchParams]);
  });

  const router = createMemoryRouter([{ path: "/", Component: () => <Fixture />, loader: loader(200) }], { initialEntries: ["/?t.f_x=1"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("foo");
  act(() => { void navigate?.("/"); });
  await wait(500);
  expect(router.state.location.search).toBe("");
  expect(input()).toHaveValue("");
  router.dispose();
});

it("keeps setSearch stable for an injected adapter that returns a fresh object with a stable setter", async () => {
  let effects = 0;

  setRouterAdapter(function useFreshObject() {
    const [searchParams, setSearchParams] = useSearchParams();

    return { searchParams, setSearchParams, Link };
  });

  function Probe() {
    const { setSearch } = useTableState();

    useEffect(() => {
      effects++;
      setSearch("abc");
    }, [setSearch]);

    return null;
  }

  render(<MemoryRouter><Probe /></MemoryRouter>);
  await wait(100);
  expect(effects).toBeLessThanOrEqual(3);
});

it("writes from its own path's params when the history has already moved to another path", async () => {
  let landed = "";

  function Inv() {
    table = useTableState();
    navigate = useNavigate();

    return null;
  }

  function Where() {
    const location = useLocation();

    landed = `${location.pathname}${location.search}`;

    return null;
  }

  render(<MemoryRouter initialEntries={["/inv?mine=1"]}><Routes><Route path="/inv" element={<Inv />} /><Route path="*" element={null} /></Routes><Where /></MemoryRouter>);
  await wait(10);
  act(() => {
    void navigate?.("/other?secret=1");
    table?.setPage(2);
  });
  await wait(30);
  expect(new URLSearchParams(landed.split("?")[1]).get("secret")).toBeNull();
  expect(new URLSearchParams(landed.split("?")[1]).get("mine")).toBe("1");
});

it("renders under a custom navigator whose location is not a history location", async () => {
  const navigator = { location: undefined, createHref: () => "/", push: () => undefined, replace: () => undefined, go: () => undefined };

  function Page() {
    useTableState();

    return <Table paramPrefix=""><TableSearch /></Table>;
  }

  render(<Router location="/?a=1" navigator={navigator}><Page /></Router>);
  await wait(10);
  expect(input()).toHaveValue("");
});

it("restores the input when a blocker stops setSearch while another navigation loads", async () => {
  function Page() {
    const blocker = useBlocker(({ nextLocation }) => nextLocation.search.includes("t.search=bar"));

    useEffect(() => {
      if (blocker.state === "blocked") blocker.reset();
    }, [blocker]);

    return <Fixture />;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page, loader: loader(300) }], { initialEntries: ["/?t.search=keep"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  act(() => { void navigate?.("/?t.search=keep&other=1"); });
  await wait(20);
  act(() => table?.setSearch("bar"));
  await wait(500);
  expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("keep");
  expect(input()).toHaveValue("keep");
  router.dispose();
});

it("detects a block under a basename", async () => {
  function Page() {
    const blocker = useBlocker(({ nextLocation }) => nextLocation.search.includes("t.page=9"));

    useEffect(() => {
      if (blocker.state === "blocked") blocker.reset();
    }, [blocker]);

    return <Fixture />;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page }], { basename: "/base", initialEntries: ["/base/"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  act(() => table?.setPage(9));
  await wait(30);
  act(() => table?.setSort({ column: "name", direction: "asc" }));
  await wait(30);
  expect(new URLSearchParams(router.state.location.search).get("t.page")).toBe("1");
  router.dispose();
});

it("does not treat a navigation to another path with a held write's search as the table's own", async () => {
  let proceed: (() => void) | undefined;

  function Page() {
    const blocker = useBlocker(({ nextLocation }) => nextLocation.search === "?t.page=9");

    useEffect(() => {
      proceed = blocker.state === "blocked" ? () => blocker.proceed() : undefined;
    }, [blocker]);

    return <Fixture debounceMs={1000} />;
  }

  const router = createMemoryRouter([{ path: "/a", Component: Page }, { path: "/b", Component: Page }], { initialEntries: ["/a"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  act(() => table?.setPage(9));
  await wait(20);
  act(() => proceed?.());
  await wait(30);
  type("foo");
  act(() => { void navigate?.("/b?t.page=1"); });
  await wait(30);
  expect(input()).toHaveValue("");
  router.dispose();
});

it("keeps the input on a link's search after quick retyping during a load", async () => {
  const router = createMemoryRouter([{ path: "/", Component: () => <Fixture debounceMs={10} />, loader: loader(500) }], { initialEntries: ["/"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("ab");
  await wait(30);
  type("abc");
  await wait(30);
  type("ab");
  await wait(30);
  act(() => { void navigate?.("/?t.search=abc&t.page=1"); });
  await wait(800);
  expect(input()).toHaveValue(new URLSearchParams(router.state.location.search).get("t.search"));
  router.dispose();
});

it("lets a held setter from an earlier render build on newer URL state under a provider", async () => {
  let held: UseTableStateReturn["setFilter"] | undefined;
  let current = "keep=1";

  function Host({ children }: { children: ReactNode }) {
    const [params, setParams] = useState(() => new URLSearchParams("keep=1"));

    current = params.toString();

    const adapter = useMemo<RouterAdapterValue>(() => ({
      searchParams: params,
      setSearchParams: next => setParams(next instanceof URLSearchParams ? next : next(new URLSearchParams(params))),
      Link: ({ to, children: label }) => <a href={to}>{label}</a>,
    }), [params]);

    return <RouterAdapterProvider value={adapter}>{children}</RouterAdapterProvider>;
  }

  function Probe() {
    table = useTableState();
    held ??= table.setFilter;

    return null;
  }

  render(<Host><Probe /></Host>);
  await wait(10);
  act(() => table?.setPage(4));
  await wait(10);
  act(() => table?.setSort({ column: "n", direction: "asc" }));
  await wait(10);
  act(() => held?.("st", "y"));
  await wait(10);
  expect(Object.fromEntries(new URLSearchParams(current))).toMatchObject({ keep: "1", sort: "n", direction: "asc", f_st: "y" });
});

it("keeps a write the reader started after clicking a link from cancelling that navigation", async () => {
  const router = createMemoryRouter([{ path: "/inv", Component: () => <Fixture /> }, { path: "/other", Component: () => <p>Other page</p>, loader: slow(500) }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(50);
  type("z");
  await wait(800);
  expect(router.state.location.pathname).toBe("/other");
});

it("keeps the edit and writes it when a leave ends back on the table's page", async () => {
  const router = createMemoryRouter([{ path: "/inv", Component: () => <Fixture /> }, { path: "/other", Component: () => null, loader: async () => { await new Promise(resolve => setTimeout(resolve, 200));

 return redirect("/inv"); } }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("abc");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(600);
  expect(router.state.location.pathname).toBe("/inv");
  expect(input()).toHaveValue("abc");
  expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("abc");
});

it("does not let an unsaved edit release a navigation a blocker holds", async () => {
  let held: ReturnType<typeof useBlocker> | undefined;

  function Page() {
    held = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);

    return <Fixture />;
  }

  const router = createMemoryRouter([{ path: "/inv", Component: Page }, { path: "/other", Component: () => null }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("abc");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(200);
  expect(held?.state).toBe("blocked");
  router.dispose();
});

it("keeps the record of a loading own write when a later write is blocked", async () => {
  function Page() {
    const blocker = useBlocker(({ nextLocation }) => nextLocation.search.includes("f_st"));

    useEffect(() => {
      if (blocker.state === "blocked") blocker.reset();
    }, [blocker]);

    return <Fixture debounceMs={2000} />;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page, loader: loader(300) }], { initialEntries: ["/"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  act(() => table?.setPage(2));
  await wait(20);
  type("abc");
  act(() => table?.setFilter("st", "y"));
  await wait(500);
  expect(new URLSearchParams(router.state.location.search).get("t.page")).toBe("2");
  expect(input()).toHaveValue("abc");
  router.dispose();
});

it("keeps a value a chaining provider adapter queued, even one seen before", async () => {
  let current = "";
  let clear: (() => void) | undefined;

  function Host({ children }: { children: ReactNode }) {
    const [params, setParams] = useState(() => new URLSearchParams());

    current = params.toString();
    clear = () => setParams(new URLSearchParams());

    const adapter = useMemo<RouterAdapterValue>(() => ({
      searchParams: params,
      setSearchParams: next => setParams(previous => (next instanceof URLSearchParams ? next : next(previous))),
      chainsUpdaters: true,
      Link: ({ to, children: label }) => <a href={to}>{label}</a>,
    }), [params]);

    return <RouterAdapterProvider value={adapter}>{children}</RouterAdapterProvider>;
  }

  function Probe() {
    table = useTableState();

    return null;
  }

  render(<Host><Probe /></Host>);
  await wait(10);
  act(() => table?.setFilter("st", "y"));
  await wait(10);
  act(() => {
    clear?.();
    table?.setPage(2);
  });
  await wait(10);
  expect(Object.fromEntries(new URLSearchParams(current))).toEqual({ page: "2" });
});

it("reads the live history location under a basename", async () => {
  let landed = "";

  function Inv() {
    table = useTableState();
    navigate = useNavigate();
    landed = useLocation().search;

    return null;
  }

  render(<MemoryRouter basename="/base" initialEntries={["/base/inv?mine=1"]}><Routes><Route path="/inv" element={<Inv />} /></Routes></MemoryRouter>);
  await wait(10);
  act(() => {
    void navigate?.("?mine=1&x=1");
    table?.setPage(2);
  });
  await wait(30);
  expect(Object.fromEntries(new URLSearchParams(landed))).toEqual({ mine: "1", x: "1", page: "2" });
});

it("leaves an injected adapter on its own store to coordinate its own writes", async () => {
  // One store outside React, as an app's own URL store would be; every adapter call reads and writes it.
  const store = { params: new URLSearchParams(), listeners: new Set<() => void>() };

  const write: RouterAdapterValue["setSearchParams"] = next => {
    store.params = next instanceof URLSearchParams ? next : next(new URLSearchParams(store.params));
    store.listeners.forEach(listener => listener());
  };

  setRouterAdapter(function useStoreAdapter() {
    const [params, setParams] = useState(store.params);

    useEffect(() => {
      const listener = () => setParams(store.params);

      store.listeners.add(listener);

      return () => { store.listeners.delete(listener); };
    }, []);

    return useMemo(() => ({ searchParams: params, setSearchParams: write, Link, sharesRouterLocation: false }), [params]);
  });

  function Probe() {
    table = useTableState();

    return null;
  }

  render(<MemoryRouter initialEntries={["/?router=1"]}><Probe /></MemoryRouter>);
  await wait(10);
  act(() => {
    table?.setFilter("st", "y");
    table?.setSort({ column: "n", direction: "asc" });
  });
  await wait(10);
  expect(Object.fromEntries(store.params)).toMatchObject({ f_st: "y", sort: "n" });
});

it("does not write a held edit onto the page the reader left for", async () => {
  let loads = 0;

  const router = createMemoryRouter([{ path: "/inv", Component: () => <Fixture /> }, { path: "/other", Component: () => <Fixture />, loader: async () => {
    loads++;
    await new Promise(resolve => setTimeout(resolve, 300));

    return null;
  } }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("abc");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(600);
  expect(router.state.location.pathname).toBe("/other");
  expect(router.state.location.search).toBe("");
  expect(loads).toBe(1);
});

it("writes the held edit once a blocker holding the leave unmounts", async () => {
  let unguard: (() => void) | undefined;

  function Guard() {
    useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);

    return null;
  }

  function Page() {
    const [guarded, setGuarded] = useState(true);

    unguard = () => setGuarded(false);

    return <>{guarded && <Guard />}<Fixture /></>;
  }

  const router = createMemoryRouter([{ path: "/inv", Component: Page }, { path: "/other", Component: () => null }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("abc");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(100);
  act(() => unguard?.());
  await wait(300);
  expect(router.state.location.pathname).toBe("/inv");
  expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("abc");
  router.dispose();
});

it("keeps an own-store adapter off the router's state even when both start empty", async () => {
  const store = { params: new URLSearchParams(), listeners: new Set<() => void>() };

  const write: RouterAdapterValue["setSearchParams"] = next => {
    store.params = next instanceof URLSearchParams ? next : next(new URLSearchParams(store.params));
    store.listeners.forEach(listener => listener());
  };

  setRouterAdapter(function useStoreAdapter() {
    const [params, setParams] = useState(store.params);

    useEffect(() => {
      const listener = () => setParams(store.params);

      store.listeners.add(listener);

      return () => { store.listeners.delete(listener); };
    }, []);

    return useMemo(() => ({ searchParams: params, setSearchParams: write, Link, sharesRouterLocation: false }), [params]);
  });

  function Probe() {
    table = useTableState();
    navigate = useNavigate();

    return null;
  }

  render(<MemoryRouter initialEntries={["/"]}><Probe /></MemoryRouter>);
  await wait(10);
  act(() => {
    void navigate?.("?router=1");
    table?.setPage(2);
  });
  await wait(10);
  expect(Object.fromEntries(store.params)).toEqual({ page: "2" });
});

it("composes on its own latest write for an adapter that does not chain updaters", async () => {
  let current = "";

  function Host({ children }: { children: ReactNode }) {
    const [params, setParams] = useState(() => new URLSearchParams());
    // A common latest-ref adapter: the ref catches up in the parent's effect, after children's effects have run.
    const latest = useRef(params);

    useEffect(() => {
      latest.current = params;
    }, [params]);

    current = params.toString();

    const adapter = useMemo<RouterAdapterValue>(() => ({
      searchParams: params,
      setSearchParams: next => setParams(next instanceof URLSearchParams ? next : next(new URLSearchParams(latest.current))),
      Link: ({ to, children: label }) => <a href={to}>{label}</a>,
    }), [params]);

    return <RouterAdapterProvider value={adapter}>{children}</RouterAdapterProvider>;
  }

  function Child() {
    const state = useTableState();
    const filtered = state.filters.st;

    useEffect(() => {
      if (filtered) state.setPage(3);
      // Runs once the filter lands, before the host's ref sees it.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filtered]);

    table = state;

    return null;
  }

  render(<Host><Child /></Host>);
  await wait(10);
  act(() => table?.setFilter("st", "y"));
  await wait(30);
  expect(Object.fromEntries(new URLSearchParams(current))).toEqual({ f_st: "y", page: "3" });
});

it("reads the live history location under a basename with a trailing slash", async () => {
  let landed = "";

  function Inv() {
    table = useTableState();
    navigate = useNavigate();
    landed = useLocation().search;

    return null;
  }

  render(<MemoryRouter basename="/base/" initialEntries={["/base/inv?mine=1"]}><Routes><Route path="/inv" element={<Inv />} /></Routes></MemoryRouter>);
  await wait(10);
  act(() => {
    void navigate?.("?mine=1&x=1");
    table?.setPage(2);
  });
  await wait(30);
  expect(Object.fromEntries(new URLSearchParams(landed))).toEqual({ mine: "1", x: "1", page: "2" });
});

it("gives an injected adapter built on useSearchParams the router's coordination without a flag", async () => {
  setRouterAdapter(function useKitStyleAdapter() {
    const [searchParams] = useSearchParams();
    const routerNavigate = useNavigate();

    const setSearchParams = useMemo<RouterAdapterValue["setSearchParams"]>(() => (next, options) => {
      const params = next instanceof URLSearchParams ? next : next(new URLSearchParams(window.location.search));

      void routerNavigate({ search: params.toString() ? `?${params.toString()}` : "" }, { replace: options?.replace ?? false });
    }, [routerNavigate]);

    return useMemo(() => ({ searchParams, setSearchParams, Link }), [searchParams, setSearchParams]);
  });

  let held: ReturnType<typeof useBlocker> | undefined;

  function Page() {
    held = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);

    return <Fixture />;
  }

  const router = createMemoryRouter([{ path: "/inv", Component: Page }, { path: "/other", Component: () => null }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("abc");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(200);
  expect(held?.state).toBe("blocked");
  expect(router.state.location.search).toBe("");
  router.dispose();
});

it("keeps a wrapper that spreads the default adapter on the router's coordination", async () => {
  setRouterAdapter(function useSpreadAdapter() {
    const base = useReactRouterAdapter();
    const setSearchParams = useMemo<RouterAdapterValue["setSearchParams"]>(() => (next, options) => base.setSearchParams(next, options), [base]);

    return { ...base, setSearchParams };
  });

  let landed = "";

  function Probe() {
    table = useTableState();
    navigate = useNavigate();
    landed = useLocation().search;

    return null;
  }

  render(<MemoryRouter initialEntries={["/"]}><Probe /></MemoryRouter>);
  await wait(10);
  act(() => {
    void navigate?.("?x=1");
    table?.setPage(2);
  });
  await wait(30);
  expect(Object.fromEntries(new URLSearchParams(landed))).toEqual({ x: "1", page: "2" });
});

it("does not carry a write an own-store adapter refused into the next write", async () => {
  const store = { params: new URLSearchParams(), listeners: new Set<() => void>(), refuse: true };

  const write: RouterAdapterValue["setSearchParams"] = next => {
    const params = next instanceof URLSearchParams ? next : next(new URLSearchParams(store.params));

    if (store.refuse) {
      store.refuse = false;

      return false;
    }

    store.params = params;
    store.listeners.forEach(listener => listener());
  };

  setRouterAdapter(function useRefusingStore() {
    const [, rerender] = useState(0);

    useEffect(() => {
      const listener = () => rerender(count => count + 1);

      store.listeners.add(listener);

      return () => { store.listeners.delete(listener); };
    }, []);

    return useMemo(() => ({ searchParams: store.params, setSearchParams: write, Link, sharesRouterLocation: false }), []);
  });

  function Probe() {
    table = useTableState();

    return null;
  }

  render(<MemoryRouter><Probe /></MemoryRouter>);
  await wait(10);
  act(() => table?.setFilter("st", "y"));
  await wait(10);
  act(() => table?.setPage(2));
  await wait(10);
  expect(Object.fromEntries(store.params)).toEqual({ page: "2" });
});

it("reads chainsUpdaters at call time for a stable injected setter", async () => {
  const store = { params: new URLSearchParams("a=1"), chains: false, listeners: new Set<() => void>() };
  let queued: URLSearchParams | undefined;

  const write: RouterAdapterValue["setSearchParams"] = next => {
    const base = queued ?? store.params;

    queued = next instanceof URLSearchParams ? next : next(new URLSearchParams(base));
    queueMicrotask(() => {
      if (!queued) return;
      store.params = queued;
      queued = undefined;
      store.listeners.forEach(listener => listener());
    });
  };

  setRouterAdapter(function useChainingStore() {
    const [, rerender] = useState(0);

    useEffect(() => {
      const listener = () => rerender(count => count + 1);

      store.listeners.add(listener);

      return () => { store.listeners.delete(listener); };
    }, []);

    return { searchParams: store.params, setSearchParams: write, Link, sharesRouterLocation: false, chainsUpdaters: store.chains };
  });

  function Probe() {
    table = useTableState();

    return null;
  }

  const view = render(<MemoryRouter><Probe /></MemoryRouter>);

  await wait(10);
  store.chains = true;
  view.rerender(<MemoryRouter><Probe /></MemoryRouter>);
  await wait(10);
  act(() => {
    write(previous => {
      const next = new URLSearchParams(previous);

      next.set("x", "1");

      return next;
    });
    table?.setPage(2);
  });
  await wait(20);
  expect(Object.fromEntries(store.params)).toEqual({ a: "1", x: "1", page: "2" });
});

it("notices a blocker release outside any render that includes the input", async () => {
  let release: (() => void) | undefined;

  function Guard() {
    const [on, setOn] = useState(true);

    release = () => setOn(false);

    return on ? <Holder /> : null;
  }

  function Holder() {
    useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);

    return null;
  }

  function Page() {
    return <><Guard /><Fixture /></>;
  }

  const router = createMemoryRouter([{ path: "/inv", Component: Page }, { path: "/other", Component: () => null }], { initialEntries: ["/inv"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  type("abc");
  fireEvent.click(screen.getByRole("link", { name: "Other" }));
  await wait(100);
  act(() => release?.());
  await wait(400);
  expect(router.state.location.pathname).toBe("/inv");
  expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("abc");
  router.dispose();
});

it("builds the next write on a write that has not landed yet, across an unrelated render", async () => {
  const store = { params: new URLSearchParams("n1a=1"), listeners: new Set<() => void>() };

  const write: RouterAdapterValue["setSearchParams"] = next => {
    const params = next instanceof URLSearchParams ? next : next(new URLSearchParams(store.params));

    setTimeout(() => {
      store.params = params;
      store.listeners.forEach(listener => listener());
    }, 60);
  };

  let bump: (() => void) | undefined;

  setRouterAdapter(function useSlowStore() {
    const [, rerender] = useState(0);

    useEffect(() => {
      const listener = () => rerender(count => count + 1);

      store.listeners.add(listener);

      return () => { store.listeners.delete(listener); };
    }, []);

    // A fresh value each render: the store's params can change between renders, and the setter stays stable.
    return { searchParams: store.params, setSearchParams: write, Link, sharesRouterLocation: false };
  });

  function Probe() {
    const [, setTick] = useState(0);

    bump = () => setTick(count => count + 1);
    table = useTableState();

    return null;
  }

  render(<MemoryRouter><Probe /></MemoryRouter>);
  await wait(10);
  act(() => table?.setFilter("st", "y"));
  act(() => bump?.());
  act(() => table?.setPage(2));
  await wait(150);
  expect(Object.fromEntries(store.params)).toEqual({ n1a: "1", f_st: "y", page: "2" });
});

it("does not carry a write a routed adapter refused into a sibling table's write", async () => {
  let refuse = true;

  setRouterAdapter(function useGuardedAdapter() {
    const [searchParams] = useSearchParams();
    const routerNavigate = useNavigate();

    const setSearchParams = useMemo<RouterAdapterValue["setSearchParams"]>(() => (next, options) => {
      // The kit's guard: a write from a table that has gone is dropped and reported as refused.
      if (refuse) {
        refuse = false;

        return false;
      }

      const params = next instanceof URLSearchParams ? next : next(new URLSearchParams(window.location.search));

      void routerNavigate({ search: params.toString() ? `?${params.toString()}` : "" }, { replace: options?.replace ?? false });
    }, [routerNavigate]);

    return useMemo(() => ({ searchParams, setSearchParams, Link }), [searchParams, setSearchParams]);
  });

  let first: UseTableStateReturn | undefined;
  let second: UseTableStateReturn | undefined;

  function Page() {
    first = useTableState({ paramPrefix: "a" });
    second = useTableState({ paramPrefix: "b" });

    return null;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page }], { initialEntries: ["/"] });

  render(<RouterProvider router={router} />);
  await wait(10);
  act(() => first?.setFilter("st", "y"));
  act(() => second?.setPage(2));
  await wait(30);
  expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({ "b.page": "2" });
  router.dispose();
});

it("leaves runAllTimers usable while a blocker holds a navigation", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

  function Page() {
    useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);

    return <Fixture />;
  }

  const router = createMemoryRouter([{ path: "/inv", Component: Page }, { path: "/other", Component: () => null }], { initialEntries: ["/inv"] });

  try {
    render(<RouterProvider router={router} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(10); });
    fireEvent.click(screen.getByRole("link", { name: "Other" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    expect(() => vi.runAllTimers()).not.toThrow();
  } finally {
    vi.useRealTimers();
    router.dispose();
  }
});
