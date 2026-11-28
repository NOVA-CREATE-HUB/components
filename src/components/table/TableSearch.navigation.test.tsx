import { act, fireEvent, render, screen } from "@testing-library/react";
import { useMemo, useState, type ReactNode } from "react";
import { createMemoryRouter, RouterProvider, useSearchParams } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { RouterAdapterProvider } from "../../contexts/router-adapter-context";
import { useTableState } from "../../hooks/useTableState";
import { Table, TableContent } from "./Table";
import { TableSearch } from "./TableHeader";

afterEach(() => vi.useRealTimers());

async function mountSlowTable(Component: () => ReactNode, query: string) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let initial = true;

  const router = createMemoryRouter([{ path: "/", Component, loader: async () => {
    if (!initial) await new Promise(resolve => setTimeout(resolve, 200));
    initial = false;

    return null;
  } }], { initialEntries: [`/?${query}`] });

  render(<RouterProvider router={router} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });

  return router;
}

it.each(["consumer", "setters"])("cancels an old edit when %s resets search before a loader commits", async mode => {
  function Fixture() {
    const state = useTableState({ paramPrefix: "test" });
    const [, setParams] = useSearchParams();

    const reset = () => {
      if (mode === "setters") {
        state.setSearch("");
        state.setFilters({});
      } else setParams(previous => new URLSearchParams([...previous].filter(([key]) => !key.startsWith("test."))));
    };

    return <Table paramPrefix="test"><TableSearch debounceMs={50} /><button onClick={reset}>Reset</button></Table>;
  }

  const router = await mountSlowTable(Fixture, "test.search=old&test.page=9&test.f_x=1&keep=good");

  try {
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "old pending" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(60); });
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    const params = new URLSearchParams(router.state.location.search);
    expect(params.has("test.search")).toBe(false);
    expect(params.has("test.f_x")).toBe(false);
    expect(params.get("keep")).toBe("good");
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
  } finally { router.dispose(); }
});

it("preserves one table's pending reset when another table writes its search", async () => {
  function Fixture() {
    const first = useTableState({ paramPrefix: "a" });

    return <><Table paramPrefix="a"><TableSearch placeholder="Search A" /><button onClick={first.resetAll}>Reset A</button></Table>
      <Table paramPrefix="b"><TableSearch placeholder="Search B" debounceMs={50} /></Table></>;
  }

  const router = await mountSlowTable(Fixture, "a.search=old&a.page=9&a.f_x=1&keep=good");

  try {
    fireEvent.change(screen.getByPlaceholderText("Search B"), { target: { value: "bbb" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset A" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(60); });
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    const params = new URLSearchParams(router.state.location.search);
    expect([...params.keys()].some(key => key.startsWith("a."))).toBe(false);
    expect(params.get("b.search")).toBe("bbb");
    expect(params.get("keep")).toBe("good");
  } finally { router.dispose(); }
});

it("preserves a reset when a new edit is typed before its loader commits", async () => {
  function Fixture() {
    const state = useTableState({ paramPrefix: "test" });

    return <Table paramPrefix="test"><TableSearch debounceMs={50} /><button onClick={state.resetAll}>Reset</button></Table>;
  }

  const router = await mountSlowTable(Fixture, "test.search=old&test.f_x=1&test.sort=name&test.direction=desc&keep=good");

  try {
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    fireEvent.change(screen.getByPlaceholderText("Search..."), { target: { value: "new" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(60); });
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    const params = new URLSearchParams(router.state.location.search);
    expect(params.get("test.search")).toBe("new");

    for (const key of ["test.f_x", "test.sort", "test.direction"]) expect(params.has(key)).toBe(false);
    expect(params.get("keep")).toBe("good");
  } finally { router.dispose(); }
});

it("keeps the committed search visible when a custom failure Reset does not navigate", async () => {
  const onReset = vi.fn();

  function Fixture() {
    return <Table paramPrefix="test" error={{ title: "Could not load", onReset }}>
      <TableSearch /><TableContent columns={[{ id: "name", header: "Name" }]} data={[]} />
    </Table>;
  }

  const router = await mountSlowTable(Fixture, "test.search=old");

  try {
    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    expect(onReset).toHaveBeenCalledOnce();
    expect(screen.getByPlaceholderText("Search...")).toHaveValue("old");
    expect(router.state.location.search).toBe("?test.search=old");
  } finally { router.dispose(); }
});

it("isolates pending search edits across RouterAdapterProvider instances with the same prefix", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

  function Scope({ name }: { name: string }) {
    const [searchParams, setParams] = useState(() => new URLSearchParams("orders.search=keepme"));
    const adapter = useMemo(() => ({ searchParams, setSearchParams: setParams, Link: () => null }), [searchParams]);

    return <RouterAdapterProvider value={adapter}><ScopedTable name={name} /></RouterAdapterProvider>;
  }

  function ScopedTable({ name }: { name: string }) {
    const state = useTableState({ paramPrefix: "orders" });

    return <Table paramPrefix="orders"><TableSearch placeholder={name} debounceMs={50} />
      <button onClick={state.resetAll}>Reset {name}</button></Table>;
  }

  render(<><Scope name="page" /><Scope name="modal" /></>);
  fireEvent.change(screen.getByPlaceholderText("page"), { target: { value: "keepme pending" } });
  fireEvent.click(screen.getByRole("button", { name: "Reset modal" }));
  expect(screen.getByPlaceholderText("page")).toHaveValue("keepme pending");
  await act(async () => { await vi.advanceTimersByTimeAsync(100); });
  expect(screen.getByPlaceholderText("page")).toHaveValue("keepme pending");
  expect(screen.getByPlaceholderText("modal")).toHaveValue("");
});

it("keeps typing when onSearch is the table's own setSearch and its write is still loading", async () => {
  function Fixture() {
    const state = useTableState({ paramPrefix: "test" });

    return <Table paramPrefix="test"><TableSearch debounceMs={50} onSearch={state.setSearch} /></Table>;
  }

  const router = await mountSlowTable(Fixture, "test.search=old&keep=good");

  try {
    const input = screen.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "abc" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(60); });
    expect(input).toHaveValue("abc");
    fireEvent.change(input, { target: { value: "abcd" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(60); });
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(new URLSearchParams(router.state.location.search).get("test.search")).toBe("abcd");
    expect(input).toHaveValue("abcd");
  } finally { router.dispose(); }
});
