import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, createStaticHandler, createStaticRouter, Link, MemoryRouter, RouterContextProvider, RouterProvider, StaticRouterProvider, useBlocker, useNavigate, useSearchParams } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { setRouterAdapter } from "../../adapters/registry";
import { useReactRouterAdapter } from "../../adapters/react-router-adapter";
import { RouterAdapterProvider } from "../../contexts/router-adapter-context";
import { useTableState, type UseTableStateReturn } from "../../hooks/useTableState";
import type { RouterAdapterValue } from "../../types/router-adapter";
import { Table } from "./Table";
import { TableSearch } from "./TableHeader";

afterEach(() => {
  vi.useRealTimers();
  setRouterAdapter(useReactRouterAdapter);
});

const settle = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

function slowRouter(routes: Parameters<typeof createMemoryRouter>[0], entry: string) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const router = createMemoryRouter(routes, { initialEntries: [entry] });

  render(<RouterProvider router={router} />);

  return router;
}

const slowLoader = (ms: number) => {
  let first = true;

  return async () => {
    if (!first) await new Promise(resolve => setTimeout(resolve, ms));
    first = false;

    return null;
  };
};

it("keeps setSearch stable while its navigation loads, so an effect calling it settles", async () => {
  let loads = 0;

  function Fixture() {
    const { setSearch } = useTableState();
    const [q] = useState("abc");

    useEffect(() => setSearch(q), [q, setSearch]);

    return null;
  }

  const router = slowRouter([{ path: "/", Component: Fixture, loader: async () => {
    loads++;
    await new Promise(resolve => setTimeout(resolve, 50));

    return null;
  } }], "/");

  try {
    for (let step = 0; step < 10; step++) await settle(100);
    expect(loads).toBeLessThanOrEqual(3);
    expect(new URLSearchParams(router.state.location.search).get("search")).toBe("abc");
  } finally { router.dispose(); }
});

interface TwoTables {
  a?: UseTableStateReturn;
  b?: UseTableStateReturn;
  back?: () => void;
  search?: string;
}

it("does not restore a page the reader backed out of when another table writes", () => {
  const tables: TwoTables = {};

  function Probe() {
    tables.a = useTableState({ paramPrefix: "a" });
    tables.b = useTableState({ paramPrefix: "b" });
    const navigate = useNavigate();
    tables.back = () => navigate(-1);
    tables.search = useSearchParams()[0].toString();

    return null;
  }

  render(<MemoryRouter initialEntries={["/?keep=1"]}><Probe /></MemoryRouter>);
  act(() => tables.a?.setPage(2));
  act(() => tables.back?.());
  act(() => tables.b?.setPage(5));
  expect(Object.fromEntries(new URLSearchParams(tables.search))).toEqual({ keep: "1", "b.page": "5" });
});

it("ignores a pending navigation to another route when a table writes", async () => {
  let table: UseTableStateReturn | undefined;

  function Inventory() {
    table = useTableState();

    return <Link to="/other?status=open&tab=2">Other</Link>;
  }

  const router = slowRouter([{ path: "/inv", Component: Inventory }, { path: "/other", Component: () => null, loader: slowLoader(200) }], "/inv?mine=1");

  try {
    await settle();
    fireEvent.click(screen.getByRole("link", { name: "Other" }));
    act(() => table?.setSort({ column: "n", direction: "asc" }));
    await settle();
    expect(router.state.location.pathname).toBe("/inv");
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({ mine: "1", sort: "n", direction: "asc", page: "1" });
  } finally { router.dispose(); }
});

it("does not replay a write the reader blocked", async () => {
  let table: UseTableStateReturn | undefined;
  let stay: (() => void) | undefined;

  function Fixture() {
    table = useTableState();
    const blocker = useBlocker(({ currentLocation, nextLocation }) => nextLocation.search.includes("sort=") && currentLocation.search !== nextLocation.search);

    useEffect(() => {
      stay = blocker.state === "blocked" ? () => blocker.reset() : undefined;
    }, [blocker]);

    return null;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/?keep=1");

  try {
    await settle();
    act(() => table?.setSort({ column: "name", direction: "asc" }));
    await settle();
    act(() => stay?.());
    await settle();
    act(() => table?.setFilter("status", "x"));
    await settle();
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({ keep: "1", f_status: "x", page: "1" });
  } finally { router.dispose(); }
});

it("cancels typing on resetAll through an adapter injected with setRouterAdapter", async () => {
  setRouterAdapter(() => {
    const adapter = useReactRouterAdapter();

    return { ...adapter, setSearchParams: (next, options) => adapter.setSearchParams(next, options) };
  });

  function Fixture() {
    const table = useTableState({ paramPrefix: "t" });

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /><button onClick={table.resetAll}>Reset</button></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/?t.page=3");

  try {
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "pending" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await settle(200);
    expect(router.state.location.search).toBe("");
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
  } finally { router.dispose(); }
});

it("keeps a write a custom adapter queued in the same handler", () => {
  let table: UseTableStateReturn | undefined;
  let outside: (() => void) | undefined;
  let current = "";

  function Fixture() {
    table = useTableState();

    return null;
  }

  function Host({ children }: { children: ReactNode }) {
    const [params, setParams] = useState(() => new URLSearchParams("keep=1"));
    current = params.toString();

    const adapter = useMemo<RouterAdapterValue>(() => ({
      searchParams: params,
      setSearchParams: next => setParams(previous => (next instanceof URLSearchParams ? next : next(previous))),
      chainsUpdaters: true,
      Link: ({ to, children: label }) => <a href={to}>{label}</a>,
    }), [params]);

    outside = () => setParams(previous => {
      const next = new URLSearchParams(previous);
      next.set("outside", "1");

      return next;
    });

    return <RouterAdapterProvider value={adapter}>{children}</RouterAdapterProvider>;
  }

  render(<Host><Fixture /></Host>);
  act(() => {
    outside?.();
    table?.setPage(2);
  });
  expect(Object.fromEntries(new URLSearchParams(current))).toEqual({ keep: "1", outside: "1", page: "2" });
});

it("keeps the text being typed when a filter chip sets filters", async () => {
  function Fixture() {
    const table = useTableState({ paramPrefix: "t" });

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /><button onClick={() => table.setFilters({ st: "y" })}>Chip</button></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/");

  try {
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "typed" } });
    fireEvent.click(screen.getByRole("button", { name: "Chip" }));
    await settle(200);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("typed");
    const params = new URLSearchParams(router.state.location.search);
    expect(params.get("t.search")).toBe("typed");
    expect(params.get("t.f_st")).toBe("y");
  } finally { router.dispose(); }
});

it("drops typing when a consumer reset navigates away from it, even with the search unchanged", async () => {
  function Fixture() {
    const navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /><button onClick={() => navigate("/")}>Reset</button></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture, loader: slowLoader(200) }], "/?t.f_x=1");

  try {
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await settle(60);
    await settle(500);
    expect(router.state.location.search).toBe("");
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
  } finally { router.dispose(); }
});

it("lets setSearch with the committed search replace newer typing once that search has landed", async () => {
  let table: UseTableStateReturn | undefined;

  function Fixture() {
    table = useTableState({ paramPrefix: "t" });

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/");

  try {
    await settle();
    const input = screen.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "abc" } });
    await settle(100);
    expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("abc");
    fireEvent.change(input, { target: { value: "abcd" } });
    act(() => table?.setSearch("abc"));
    await settle(200);
    expect(input).toHaveValue("abc");
    expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("abc");
  } finally { router.dispose(); }
});

it("keeps setSearch's identity while a navigation starts", async () => {
  const seen = new Set<unknown>();

  function Fixture() {
    const table = useTableState();
    seen.add(table.setSearch);

    return <Link to="/?x=1">Go</Link>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture, loader: slowLoader(50) }], "/");

  try {
    await settle();
    const before = seen.size;
    fireEvent.click(screen.getByRole("link", { name: "Go" }));
    await settle(10);
    expect(seen.size).toBe(before);
  } finally { router.dispose(); }
});

it("renders a table on the server, where a static router cannot be subscribed", async () => {
  function Page() {
    const table = useTableState();

    return <Table paramPrefix="t"><TableSearch />page {table.page}</Table>;
  }

  const handler = createStaticHandler([{ path: "/", Component: Page }]);
  const context = await handler.query(new Request("http://localhost/?page=2"));

  if (context instanceof Response) throw new Error("Unexpected response");
  const html = renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, context)} context={context} />);

  expect(html).toContain("page");
});

it("drops typing on a consumer reset to an address a table wrote earlier", async () => {
  let table: UseTableStateReturn | undefined;

  function Fixture() {
    table = useTableState({ paramPrefix: "t" });
    const navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={50} />
      <button onClick={() => navigate("/?t.f_x=1")}>Chip</button>
      <button onClick={() => navigate("/")}>Clear</button></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/?t.page=3");

  try {
    await settle();
    act(() => table?.resetAll());
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Chip" }));
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    await settle(500);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
    expect(router.state.location.search).toBe("");
  } finally { router.dispose(); }
});

it("drops typing when a consumer navigation and a table write land in one handler", async () => {
  let table: UseTableStateReturn | undefined;

  function Fixture() {
    table = useTableState({ paramPrefix: "t" });
    const navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={50} />
      <button onClick={() => { navigate("/?f_x=2"); table?.setPage(2); }}>Both</button></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/?f_x=1");

  try {
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    fireEvent.click(screen.getByRole("button", { name: "Both" }));
    await settle(500);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({ f_x: "2", "t.page": "2" });
  } finally { router.dispose(); }
});

it("drops typing when a sibling effect navigates in the keystroke's commit, before the input re-subscribes", async () => {
  function Nav({ q }: { q: string }) {
    const navigate = useNavigate();

    useEffect(() => {
      if (q === "foo") navigate("/?x=1");
    }, [q, navigate]);

    return null;
  }

  function Fixture() {
    useTableState();
    const [q, setQ] = useState("");

    return <Table paramPrefix=""><Nav q={q} /><TableSearch debounceMs={50} onChange={event => setQ(event.target.value)} /></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture, loader: slowLoader(200) }], "/");

  try {
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });

    for (let step = 0; step < 6; step++) await settle(100);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
    expect(router.state.location.search).toBe("?x=1");
  } finally { router.dispose(); }
});

it("shows the search that stayed when a blocker stops setSearch", async () => {
  let table: UseTableStateReturn | undefined;

  function Fixture() {
    table = useTableState({ paramPrefix: "t" });
    const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.search !== nextLocation.search);

    useEffect(() => {
      if (blocker.state === "blocked") blocker.reset();
    }, [blocker]);

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/?t.search=keep");

  try {
    await settle();
    act(() => table?.setSearch("bar"));
    await settle(200);
    expect(router.state.location.search).toBe("?t.search=keep");
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("keep");
  } finally { router.dispose(); }
});

it("keeps typing through an injected adapter that rebuilds its params each render", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let search = "";

  setRouterAdapter(function useFreshAdapter() {
    const [, rerender] = useState(0);

    return {
      searchParams: new URLSearchParams(search),
      setSearchParams: next => {
        search = (next instanceof URLSearchParams ? next : next(new URLSearchParams(search))).toString();
        rerender(count => count + 1);
      },
      Link: ({ to, children }) => <a href={to}>{children}</a>,
    };
  });

  function Page() {
    useTableState();

    return <Table paramPrefix=""><TableSearch debounceMs={50} /></Table>;
  }

  render(<Page />);
  await settle();
  fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "abc" } });
  await settle(5);
  expect(screen.getByPlaceholderText("Search...")).toHaveValue("abc");
  await settle(200);
  expect(new URLSearchParams(search).get("search")).toBe("abc");
});

const step = async (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += 10) await settle(10);
};

it("keeps newer typing while the input's earlier write is still loading", async () => {
  function Fixture() {
    useTableState({ paramPrefix: "t" });

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture, loader: slowLoader(200) }], "/");

  try {
    await settle();
    const input = screen.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "abc" } });
    await step(60);
    fireEvent.change(input, { target: { value: "abcd" } });
    await step(20);
    expect(input).toHaveValue("abcd");
    await step(600);
    expect(input).toHaveValue("abcd");
    expect(new URLSearchParams(router.state.location.search).get("t.search")).toBe("abcd");
  } finally { router.dispose(); }
});

it("treats its own writes as its own on a router that starts navigations asynchronously (getContext)", async () => {
  let first: UseTableStateReturn | undefined;
  let second: UseTableStateReturn | undefined;

  function Fixture() {
    first = useTableState({ paramPrefix: "a" });
    second = useTableState({ paramPrefix: "b" });

    return <Table paramPrefix="a"><TableSearch debounceMs={50} /></Table>;
  }

  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const router = createMemoryRouter([{ path: "/", Component: Fixture }], { initialEntries: ["/"], getContext: () => new RouterContextProvider() });

  render(<RouterProvider router={router} />);

  try {
    await step(10);
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    act(() => {
      first?.setPage(2);
      second?.setPage(3);
    });
    await step(200);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("foo");
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({ "a.page": "1", "a.search": "foo", "b.page": "3" });
  } finally { router.dispose(); }
});

it("drops typing on a MemoryRouter when a consumer navigation and a table write share a handler", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let search = "";

  function Location() {
    search = useSearchParams()[0].toString();

    return null;
  }

  function Fixture() {
    const table = useTableState({ paramPrefix: "t" });
    const navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /><button onClick={() => { navigate("/?f=2"); table.setPage(2); }}>Go</button></Table>;
  }

  render(<MemoryRouter initialEntries={["/?f=1"]}><Location /><Fixture /></MemoryRouter>);
  await settle();
  fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
  fireEvent.click(screen.getByRole("button", { name: "Go" }));
  await step(300);
  expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
  expect(Object.fromEntries(new URLSearchParams(search))).toEqual({ f: "2", "t.page": "2" });
});

it("keeps typing when a blocker stops a write that leaves the search alone", async () => {
  let table: UseTableStateReturn | undefined;

  function Fixture() {
    table = useTableState({ paramPrefix: "t" });
    const blocker = useBlocker(({ nextLocation }) => nextLocation.search.includes("t.page=9"));

    useEffect(() => {
      if (blocker.state === "blocked") blocker.reset();
    }, [blocker]);

    return <Table paramPrefix="t"><TableSearch debounceMs={500} /></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture }], "/");

  try {
    await settle();
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    act(() => table?.setPage(9));
    await step(20);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("foo");
  } finally { router.dispose(); }
});

it("keeps typing under a RouterAdapterProvider whose adapter rebuilds its params each render", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let search = "";

  function Host({ children }: { children: ReactNode }) {
    const [, rerender] = useState(0);

    const adapter: RouterAdapterValue = {
      searchParams: new URLSearchParams(search),
      setSearchParams: next => {
        search = (next instanceof URLSearchParams ? next : next(new URLSearchParams(search))).toString();
        rerender(count => count + 1);
      },
      Link: ({ to, children: label }) => <a href={to}>{label}</a>,
    };

    return <RouterAdapterProvider value={adapter}>{children}</RouterAdapterProvider>;
  }

  function App() {
    const [keystrokes, setKeystrokes] = useState(0);

    return <div data-keystrokes={keystrokes}><Host><Table paramPrefix=""><TableSearch debounceMs={50} onChange={() => setKeystrokes(count => count + 1)} /></Table></Host></div>;
  }

  render(<App />);
  await settle();
  fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "abc" } });
  await settle(5);
  expect(screen.getByPlaceholderText("Search...")).toHaveValue("abc");
  await step(200);
  expect(new URLSearchParams(search).get("search")).toBe("abc");
});

it("keeps text typed while someone else's navigation loads once that navigation lands", async () => {
  function Fixture() {
    useTableState({ paramPrefix: "t" });
    const navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={1000} /><button onClick={() => navigate("/?f=2")}>Go</button></Table>;
  }

  const router = slowRouter([{ path: "/", Component: Fixture, loader: slowLoader(300) }], "/?f=1");

  try {
    await step(10);
    const input = screen.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "foo" } });
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    await step(20);
    expect(input).toHaveValue("");
    fireEvent.change(input, { target: { value: "bar" } });
    await step(500);
    expect(input).toHaveValue("bar");
    expect(router.state.location.search).toBe("?f=2");
  } finally { router.dispose(); }
});

it("keeps typing when a table writes while a blocker holds another navigation on a getContext router", async () => {
  let table: UseTableStateReturn | undefined;
  let navigate: ReturnType<typeof useNavigate> | undefined;

  const realStep = async (ms: number) => {
    for (let elapsed = 0; elapsed < ms; elapsed += 10) await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
  };

  function Fixture() {
    table = useTableState({ paramPrefix: "t" });
    navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /></Table>;
  }

  function Page() {
    useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);

    return <Fixture />;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page }, { path: "/away", Component: () => null }], { initialEntries: ["/"], getContext: () => new RouterContextProvider() });

  render(<RouterProvider router={router} />);

  try {
    await realStep(10);
    act(() => { void navigate?.("/away"); });
    await realStep(20);
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "zzz" } });
    act(() => table?.setPage(4));
    await realStep(20);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("zzz");
  } finally { router.dispose(); }
});

const realStep = async (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += 10) await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
};

it("keeps typing when the navigation a blocker holds has the same search on another path", async () => {
  let table: UseTableStateReturn | undefined;
  let navigate: ReturnType<typeof useNavigate> | undefined;

  function Page() {
    useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname);
    table = useTableState({ paramPrefix: "t" });
    navigate = useNavigate();

    return <Table paramPrefix="t"><TableSearch debounceMs={50} /></Table>;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page }, { path: "/away", Component: () => null }], { initialEntries: ["/"], getContext: () => new RouterContextProvider() });

  render(<RouterProvider router={router} />);

  try {
    await realStep(10);
    act(() => { void navigate?.("/away?t.page=4"); });
    await realStep(20);
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "zzz" } });
    act(() => table?.setPage(4));
    await realStep(20);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("zzz");
  } finally { router.dispose(); }
});

it("keeps typing when the reader lets a held table write through", async () => {
  let table: UseTableStateReturn | undefined;
  let proceed: (() => void) | undefined;

  function Page() {
    const blocker = useBlocker(({ nextLocation }) => nextLocation.search.includes("t.page=9"));

    useEffect(() => {
      proceed = blocker.state === "blocked" ? () => blocker.proceed() : undefined;
    }, [blocker]);

    table = useTableState({ paramPrefix: "t" });

    return <Table paramPrefix="t"><TableSearch debounceMs={1000} /></Table>;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page }], { initialEntries: ["/"] });

  render(<RouterProvider router={router} />);

  try {
    await realStep(10);
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    act(() => table?.setPage(9));
    await realStep(20);
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("foo");
    act(() => proceed?.());
    await realStep(30);
    expect(router.state.location.search).toBe("?t.page=9");
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("foo");
  } finally { router.dispose(); }
});

it("forgets a held write once its blocker unmounts, so a later consumer navigation to it drops typing", async () => {
  let table: UseTableStateReturn | undefined;
  let navigate: ReturnType<typeof useNavigate> | undefined;
  let unguard: (() => void) | undefined;

  function Guard() {
    useBlocker(({ nextLocation }) => nextLocation.search.includes("t.page=9"));

    return null;
  }

  function Page() {
    const [guarded, setGuarded] = useState(true);

    table = useTableState({ paramPrefix: "t" });
    navigate = useNavigate();
    unguard = () => setGuarded(false);

    return <>{guarded && <Guard />}<Table paramPrefix="t"><TableSearch debounceMs={1000} /></Table></>;
  }

  const router = createMemoryRouter([{ path: "/", Component: Page }], { initialEntries: ["/"] });

  render(<RouterProvider router={router} />);

  try {
    await realStep(10);
    act(() => table?.setPage(9));
    await realStep(20);
    act(() => unguard?.());
    await realStep(20);
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "foo" } });
    act(() => { void navigate?.("/?t.page=9"); });
    await realStep(30);
    expect(router.state.location.search).toBe("?t.page=9");
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
  } finally { router.dispose(); }
});
