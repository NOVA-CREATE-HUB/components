import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider, MemoryRouter, useLocation, useSearchParams } from "react-router-dom";
import { type ReactNode, useEffect, useState } from "react";
import { RouterAdapterProvider } from "../../contexts/router-adapter-context";
import type { RouterAdapterValue } from "../../types/router-adapter";
import { Combobox } from "../combobox";
import { Dropdown } from "../dropdown";
import { Table, TableContent, TableFooter } from "./Table";
import { TableHeader, TableSearch, TableFilter } from "./TableHeader";
import { TablePagination } from "./TablePagination";
import { useTablePagination } from "../../hooks/useTablePagination";
import { useTableState } from "../../hooks/useTableState";

const ROLE_OPTIONS = [
  { value: "Admin", label: "Admin" },
  { value: "Editor", label: "Editor" },
];

it.each([
  ["test.search=old&test.page=999&keep=good", "old pending", false],
  ["test.page=9&keep=good", "abc", false],
  ["test.page=9&keep=good", "x", true],
] as const)("cancels search on reset before a slow loader commits (%s, in flight: %s)", async (query, edit, inFlight) => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let first = true;

  function Fixture() {
    const state = useTableState({ paramPrefix: "test" });

    return <Table paramPrefix="test"><TableSearch debounceMs={50} /><button onClick={state.resetAll}>Reset request</button></Table>;
  }

  const router = createMemoryRouter([{ path: "/", Component: Fixture, loader: async () => {
    if (first) {
      first = false;

      return null;
    }

    await new Promise(resolve => setTimeout(resolve, 200));

    return null;
  } }], { initialEntries: [`/?${query}`] });

  try {
    render(<RouterProvider router={router} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    const input = screen.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: edit } });

    if (inFlight) await act(async () => { await vi.advanceTimersByTimeAsync(60); });
    fireEvent.click(screen.getByRole("button", { name: "Reset request" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(120); });
    expect(router.state.navigation.location?.search).toBe("?keep=good");
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
    expect(router.state.location.search).toBe("?keep=good");
    expect(input).toHaveValue("");
  } finally {
    router.dispose();
    vi.useRealTimers();
  }
});

const STATUS_OPTIONS = [
  { value: "Active", label: "Active" },
  { value: "Inactive", label: "Inactive" },
];

function PaginationSizeProbe() {
  const pagination = useTablePagination({ paramPrefix: "test" });
  const tableState = useTableState({ paramPrefix: "test" });

  return (
    <>
      <output aria-label="Pagination fetch size">{pagination.pageSize}</output>
      <output aria-label="Table state fetch size">{tableState.pageSize}</output>
    </>
  );
}

describe("Table", () => {
  it("renders header, content, and footer", () => {
    render(
      <Table paramPrefix="test">
        <TableHeader>Header</TableHeader>
        <TableContent>Table content</TableContent>
        <TableFooter>Footer</TableFooter>
      </Table>,
    );

    expect(screen.getByText("Header")).toBeInTheDocument();
    expect(screen.getByText("Table content")).toBeInTheDocument();
    expect(screen.getByText("Footer")).toBeInTheDocument();
  });

  it("applies the no-border class when TableFooter noBorder is set", () => {
    render(
      <Table paramPrefix="test">
        <TableFooter noBorder>Footer</TableFooter>
      </Table>,
    );

    expect(screen.getByText("Footer")).toHaveClass("nova-table__footer--no-border");
  });

  it("renders search and accepts input", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Table paramPrefix="test">
          <TableHeader>
            <TableSearch />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    const input = screen.getByPlaceholderText("Search...");
    await user.type(input, "hello");
    expect(input).toHaveValue("hello");
  });

  it("keeps a keystroke typed while its own debounced URL write is still landing", async () => {
    const user = userEvent.setup();
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    function SlowUrl({ children }: { children: ReactNode }) {
      const [params, setParams] = useState(() => new URLSearchParams());

      const adapter: RouterAdapterValue = {
        searchParams: params,
        setSearchParams: (next) => {
          setTimeout(() => setParams((prev) => (next instanceof URLSearchParams ? next : next(prev))), 40);
        },
        Link: () => null,
      };

      return <RouterAdapterProvider value={adapter}>{children}</RouterAdapterProvider>;
    }

    render(
      <SlowUrl>
        <Table paramPrefix="test">
          <TableHeader>
            <TableSearch debounceMs={50} />
          </TableHeader>
        </Table>
      </SlowUrl>,
    );

    const input = screen.getByPlaceholderText("Search...");
    await user.type(input, "c");
    await sleep(60);
    await user.type(input, "o");
    await sleep(200);
    await user.type(input, "de");
    await sleep(200);

    expect(input).toHaveValue("code");
  });

  it.each([false, true])("does not replay a debounced search after an external reset (pending edit: %s)", async pendingEdit => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    try {
      const requests: string[] = [];
      let resetRequested = false;

      function ResetSearchFixture() {
        const [params, setParams] = useSearchParams();

        useEffect(() => {
          if (resetRequested) requests.push(params.toString());
        }, [params]);

        return <Table paramPrefix="test"><TableHeader><TableSearch debounceMs={50} /></TableHeader>
          <button onClick={() => {
            resetRequested = true;
            setParams(previous => {
              const next = new URLSearchParams(previous);

              next.delete("test.search");
              next.delete("test.page");

              return next;
            });
          }}>Reset request</button><output data-testid="reset-search-params">{params.toString()}</output></Table>;
      }

      render(<MemoryRouter initialEntries={["/?test.search=old&test.page=999&keep=good"]}><ResetSearchFixture /></MemoryRouter>);
      const input = screen.getByPlaceholderText("Search...");

      if (pendingEdit) fireEvent.change(input, { target: { value: "old pending" } });
      fireEvent.click(screen.getByRole("button", { name: "Reset request" }));
      await act(async () => { await vi.advanceTimersByTimeAsync(200); });
      expect(input).toHaveValue("");
      expect(requests).toEqual(["keep=good"]);
      expect(screen.getByTestId("reset-search-params")).toHaveTextContent("keep=good");
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders filter popover with apply and reset", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onReset = vi.fn();

    render(
      <MemoryRouter>
        <Table paramPrefix="test">
          <TableHeader>
            <TableFilter onApply={onApply} onReset={onReset}>
              <div>Filter form</div>
            </TableFilter>
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Filters" }));

    expect(screen.getByText("Filter form")).toBeInTheDocument();
    expect(screen.getByText("Apply Filter")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument();

    await user.click(screen.getByText("Apply Filter"));
    expect(onApply).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Filters" }));
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("renders pagination controls", () => {
    render(
      <MemoryRouter initialEntries={["/?test.page=3&test.pageSize=10"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={10} />
          </TableFooter>
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Previous page")).toBeInTheDocument();
    expect(screen.getByLabelText("Next page")).toBeInTheDocument();
    const currentBtn = screen.getByRole("button", { name: "3" });
    expect(currentBtn).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "10" })).toBeInTheDocument();
  });

  it.each([
    [42, 5, "/?test.page=2&test.pageSize=10", "Showing 11-20 of 42"],
    // An empty list reads like the NOVA CREATE HUB Kit pager, with no range and no dash.
    [0, 0, "/", "No records"],
    // A page past the end holds no rows, so the line names none.
    [42, 5, "/?test.page=10&test.pageSize=10", "Showing 0 of 42"],
    [5, 5, "/?test.page=2&test.pageSize=10", "Showing 0 of 5"],
    // A page size that is not a whole number of at least 1 falls back to the default.
    [42, 5, "/?test.page=1&test.pageSize=0", "Showing 1-10 of 42"],
    [42, 5, "/?test.page=6&test.pageSize=-10", "Showing 0 of 42"],
    [42, 5, "/?test.page=1&test.pageSize=-10", "Showing 1-10 of 42"],
    [42, 5, "/?test.page=-3&test.pageSize=10", "Showing 1-10 of 42"],
    // The server's page count wins: page 4 of 3 is past the end.
    [42, 3, "/?test.page=4&test.pageSize=10", "Showing 0 of 42"],
    // A hand-edited page size is capped at the largest option, 100.
    [420, 0, "/?test.page=1&test.pageSize=100000", "Showing 1-100 of 420"],
  ])(
    "reads %i results over %i pages at %s as %s",
    (totalItems, totalPages, url, expected) => {
      const { container } = render(
        <MemoryRouter initialEntries={[url]}>
          <Table paramPrefix="test">
            <TableFooter>
              <TablePagination totalPages={totalPages} totalItems={totalItems} />
            </TableFooter>
          </Table>
        </MemoryRouter>,
      );

      const results = container.querySelector(".nova-table__page-results");
      expect(results?.firstChild?.textContent).toBe(expected);
      expect(results?.textContent).not.toMatch(new RegExp("[\\u2013\\u2014]"));
    },
  );

  it("marks page 1 current when the URL asks for page 0", () => {
    render(
      <MemoryRouter initialEntries={["/?test.page=0"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={5} totalItems={42} />
          </TableFooter>
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps custom pager selections in sync with both data hooks", async () => {
    const user = userEvent.setup();
    let search = "";

    function Location() {
      search = useLocation().search;

      return null;
    }

    render(
      <MemoryRouter initialEntries={["/?test.page=3&test.pageSize=25&view=list&members.page=4"]}>
        <Table paramPrefix="test">
          <PaginationSizeProbe />
          <TableFooter>
            <TablePagination totalPages={20} totalItems={1000} pageSizeOptions={[25, 50, 200]} />
          </TableFooter>
        </Table>
        <Location />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("combobox", { name: "Rows per page" }));
    await user.click(screen.getByRole("option", { name: "200 per page" }));

    expect(screen.getByLabelText("Pagination fetch size")).toHaveTextContent("200");
    expect(screen.getByLabelText("Table state fetch size")).toHaveTextContent("200");
    expect(screen.getByText("Showing 1-200 of 1000")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Rows per page" })).toHaveTextContent("200 per page");
    const params = new URLSearchParams(search);
    expect(params.get("test.pageSize")).toBe("200");
    expect(params.get("test.page")).toBe("1");
    expect(params.get("view")).toBe("list");
    expect(params.get("members.page")).toBe("4");
  });

  it("draws the page buttons from the item count when totalPages is 0", () => {
    render(
      <MemoryRouter initialEntries={["/?test.page=5&test.pageSize=10"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={0} totalItems={42} />
          </TableFooter>
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByText("Showing 41-42 of 42")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("button", { name: /^\d+$/ })).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("reads No records with no page buttons when totalPages and totalItems are 0", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={0} totalItems={0} />
          </TableFooter>
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByText("No records")).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: /^\d+$/ })).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("goes from past the end to the last page in one press of Previous", async () => {
    const user = userEvent.setup();
    let search = "";

    function Location() {
      search = useLocation().search;

      return null;
    }

    render(
      <MemoryRouter initialEntries={["/?test.page=10&test.pageSize=10"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={5} totalItems={42} />
          </TableFooter>
        </Table>
        <Location />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Previous page" }));

    expect(new URLSearchParams(search).get("test.page")).toBe("5");
    expect(screen.getByText("Showing 41-42 of 42")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5" })).toHaveAttribute("aria-current", "page");
  });

  it("disables prev/next at boundaries", () => {
    render(
      <MemoryRouter initialEntries={["/?page=1"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={1} />
          </TableFooter>
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Previous page")).toBeDisabled();
    expect(screen.getByLabelText("Next page")).toBeDisabled();
  });

  it("clicking page numbers updates URL", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/?page=2"]}>
        <Table paramPrefix="test">
          <TableFooter>
            <TablePagination totalPages={5} />
          </TableFooter>
        </Table>
      </MemoryRouter>,
    );

    await user.click(screen.getByText("1"));
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await user.click(screen.getByText("5"));
    expect(screen.getByRole("button", { name: "5" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await user.click(screen.getByLabelText("Next page"));
    expect(screen.getByRole("button", { name: "5" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await user.click(screen.getByLabelText("Previous page"));
    expect(screen.getByRole("button", { name: "4" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("forwards className to root", () => {
    const { container } = render(
      <Table paramPrefix="test" className="custom">Content</Table>,
    );

    expect(container.firstChild).toHaveClass("custom");
  });

  it("renders skeleton rows when loading", () => {
    const { container } = render(
      <Table paramPrefix="test">
        <TableContent
          loading
          loadingRows={3}
          columns={[
            { id: "name", header: "Name" },
            { id: "email", header: "Email" },
          ]}
          data={[]}
          rowKey={(row: { id: number }) => row.id}
        />
      </Table>,
    );

    // Header labels still render
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    // Skeleton cells render (3 rows × 2 columns = 6 skeleton td)
    const skeletons = container.querySelectorAll(".nova-table__skeleton--td");
    expect(skeletons.length).toBe(6);
    // No empty state text
    expect(screen.queryByText("No results")).not.toBeInTheDocument();
  });

  it("loading takes priority over no data", () => {
    render(
      <Table paramPrefix="test">
        <TableContent loading columns={[]} data={[]} />
      </Table>,
    );

    expect(screen.queryByText("No results")).not.toBeInTheDocument();
  });

  it("renders default empty text when data is empty", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[{ id: "name", header: "Name" }]}
          data={[]}
        />
      </Table>,
    );

    expect(screen.getByText("No results")).toBeInTheDocument();
  });

  it("renders the filtered-empty state when a search term is active", () => {
    render(
      <MemoryRouter initialEntries={["/?test.search=kwame"]}>
        <Table paramPrefix="test">
          <TableContent
            columns={[{ id: "name", header: "Name" }]}
            data={[]}
          />
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByText("No matching results")).toBeInTheDocument();
    expect(
      screen.getByText("Remove a filter or change the search terms."),
    ).toBeInTheDocument();
    expect(screen.queryByText("No results")).not.toBeInTheDocument();
  });

  it("renders the filtered-empty state when a filter value is active", () => {
    render(
      <MemoryRouter initialEntries={["/?test.f_role=admin"]}>
        <Table paramPrefix="test">
          <TableContent
            columns={[{ id: "name", header: "Name" }]}
            data={[]}
          />
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByText("No matching results")).toBeInTheDocument();
  });

  it("ignores page params when choosing the empty state", () => {
    render(
      <MemoryRouter initialEntries={["/?test.page=3"]}>
        <Table paramPrefix="test">
          <TableContent
            columns={[{ id: "name", header: "Name" }]}
            data={[]}
          />
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByText("No results")).toBeInTheDocument();
    expect(screen.queryByText("No matching results")).not.toBeInTheDocument();
  });

  it("lets filteredEmptyText override the filtered title", () => {
    render(
      <MemoryRouter initialEntries={["/?test.search=kwame"]}>
        <Table paramPrefix="test">
          <TableContent
            columns={[{ id: "name", header: "Name" }]}
            data={[]}
            filteredEmptyText="Nothing matches that search"
          />
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByText("Nothing matches that search")).toBeInTheDocument();
  });

  it("renders custom emptyText when provided", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[{ id: "name", header: "Name" }]}
          data={[]}
          emptyText="No members found"
        />
      </Table>,
    );

    expect(screen.getByText("No members found")).toBeInTheDocument();
    expect(screen.queryByText("No results")).not.toBeInTheDocument();
  });

  it("renders emptyIcon when provided", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[{ id: "name", header: "Name" }]}
          data={[]}
          emptyIcon={<span data-testid="empty-icon" />}
        />
      </Table>,
    );

    expect(screen.getByTestId("empty-icon")).toBeInTheDocument();
  });

  it("renders default empty text when columns are empty too", () => {
    render(
      <Table paramPrefix="test">
        <TableContent columns={[]} data={[]} />
      </Table>,
    );

    expect(screen.getByText("No results")).toBeInTheDocument();
  });

  it("renders empty state in virtual path when data is empty", () => {
    render(
      <Table paramPrefix="test" height={400}>
        <TableContent
          columns={[{ id: "name", header: "Name" }]}
          data={[]}
          virtualRowHeight={44}
          emptyIcon={<span data-testid="virtual-empty-icon" />}
          emptyText="Virtual empty"
        />
      </Table>,
    );

    expect(screen.getByTestId("virtual-empty-icon")).toBeInTheDocument();
    expect(screen.getByText("Virtual empty")).toBeInTheDocument();
  });

  it("renders the EmptyState illustration by default", () => {
    const { container } = render(
      <Table paramPrefix="test">
        <TableContent
          columns={[{ id: "name", header: "Name" }]}
          data={[]}
        />
      </Table>,
    );

    expect(
      container.querySelector(".nova-empty-state__illustration"),
    ).toBeInTheDocument();
    // No legacy icon wrapper in the new path
    expect(container.querySelector(".nova-table__empty-icon")).toBeNull();
  });

  it("renders selection column when selectable", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    expect(screen.getByLabelText("Select all rows")).toBeInTheDocument();
    expect(screen.getByLabelText("Select row")).toBeInTheDocument();
  });

  it("toggles individual row selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          onSelectionChange={onChange}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    await user.click(screen.getByLabelText("Select row"));
    expect(onChange).toHaveBeenCalledTimes(1);
    const newSet: Set<string> = onChange.mock.calls[0][0];
    expect(newSet.has("Alice")).toBe(true);
  });

  it("select all toggles all rows", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          onSelectionChange={onChange}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }, { name: "Bob" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    await user.click(screen.getByLabelText("Select all rows"));
    const newSet: Set<string> = onChange.mock.calls[0][0];
    expect(newSet.has("Alice")).toBe(true);
    expect(newSet.has("Bob")).toBe(true);
  });

  it("select all deselects when all are selected", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          selectedIds={new Set(["Alice", "Bob"])}
          onSelectionChange={onChange}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }, { name: "Bob" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    await user.click(screen.getByLabelText("Select all rows"));
    const newSet: Set<string> = onChange.mock.calls[0][0];
    expect(newSet.size).toBe(0);
  });

  it("renders selection skeleton when selectable and loading", () => {
    const { container } = render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          loading
          loadingRows={2}
          columns={[
            { id: "name", header: "Name" },
          ]}
          data={[]}
          rowKey={(row: { id: number }) => row.id}
        />
      </Table>,
    );

    // One checkbox skeleton in header + 2 rows = 3 checkbox skeletons
    const cbs = container.querySelectorAll(".nova-table__skeleton--cb");
    expect(cbs.length).toBe(3);
  });

  it("renders selection column alongside data columns", () => {
    const { container } = render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          columns={[
            { id: "name", header: "Name" },
            { id: "email", header: "Email" },
          ]}
          data={[{ name: "A", email: "a@b.com" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    // Select-all checkbox in header + row checkbox + 2 data cells
    const checkboxes = container.querySelectorAll(
      ".nova-table__checkbox-cell",
    );

    expect(checkboxes.length).toBe(2); // header + 1 row
  });

  it("select-all toggles from partially selected state", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          selectedIds={new Set(["Alice"])}
          onSelectionChange={onChange}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }, { name: "Bob" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    const selectAll = screen.getByLabelText("Select all rows");
    expect(selectAll).toHaveAttribute("aria-checked", "false");

    // Click from partial → select all
    await user.click(selectAll);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Set));
    const newSet: Set<string | number> = onChange.mock.calls[0][0];
    expect(newSet.has("Alice")).toBe(true);
    expect(newSet.has("Bob")).toBe(true);
  });

  it("select-all is unchecked when nothing selected", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }, { name: "Bob" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    const selectAll = screen.getByLabelText("Select all rows");
    expect(selectAll).toHaveAttribute("aria-checked", "false");
  });

  it("select-all is checked when all rows selected", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          selectedIds={new Set(["Alice", "Bob"])}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }, { name: "Bob" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    const selectAll = screen.getByLabelText("Select all rows");
    expect(selectAll).toHaveAttribute("aria-checked", "true");
  });

  it("works with numeric row keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          onSelectionChange={onChange}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ id: 42, name: "Alice" }]}
          rowKey={(row: { id: number }) => row.id}
        />
      </Table>,
    );

    await user.click(screen.getByLabelText("Select row"));
    const newSet: Set<string | number> = onChange.mock.calls[0][0];
    expect(newSet.has(42)).toBe(true);
  });

  it("does not crash when selectable without onSelectionChange", async () => {
    const user = userEvent.setup();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    // Clicking checkbox without onSelectionChange should not throw
    await user.click(screen.getByLabelText("Select row"));
    await user.click(screen.getByLabelText("Select all rows"));
    // Just asserting no crash — test passes if it gets here
  });

  it("deselects individual row from all-selected state", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          selectedIds={new Set(["Alice", "Bob"])}
          onSelectionChange={onChange}
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ name: "Alice" }, { name: "Bob" }]}
          rowKey={(row: { name: string }) => row.name}
        />
      </Table>,
    );

    // Click the first row checkbox (Alice) to deselect it
    const rowCheckboxes = screen.getAllByLabelText("Select row");
    await user.click(rowCheckboxes[0]);

    const newSet: Set<string | number> = onChange.mock.calls[0][0];
    expect(newSet.has("Alice")).toBe(false);
    expect(newSet.has("Bob")).toBe(true);
  });

  it("gives every header cell text, including select and actions", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[{ id: "edit", label: "Edit", onClick: vi.fn() }]}
        />
      </Table>,
    );

    const headerCells = document.querySelectorAll("thead tr th");
    expect(headerCells.length).toBeGreaterThan(2);
    headerCells.forEach((cell) => {
      expect(cell.textContent?.trim()).not.toBe("");
    });
  });

  it("opens popover on kebab click and shows row actions", async () => {
    const user = userEvent.setup();
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[
            { id: "edit", label: "Edit", onClick: vi.fn() },
            { id: "delete", label: "Delete", onClick: vi.fn() },
          ]}
        />
      </Table>,
    );

    const kebab = screen.getByLabelText("Row actions");
    await user.click(kebab);

    expect(screen.getByText("Edit")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("announces row actions as a menu of menuitems and moves through them with the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          columns={[{ id: "name", header: "Name", accessorKey: "name" }]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[
            { id: "edit", label: "Edit", onClick: vi.fn() },
            { id: "delete", label: "Delete", onClick: vi.fn() },
          ]}
          bulkActions={[{ id: "archive", label: "Archive", onClick: vi.fn() }]}
        />
      </Table>,
    );

    const kebab = screen.getByRole("button", { name: "Row actions" });
    expect(kebab).toHaveAttribute("aria-haspopup", "menu");
    await user.click(kebab);

    const menu = screen.getByRole("menu", { name: "Row actions" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(menu.querySelectorAll("button:not([role='menuitem'])")).toHaveLength(0);
    expect(screen.getByRole("group", { name: "Bulk actions" })).toBeInTheDocument();

    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Select", "Edit", "Delete", "Select all"]);
    items.forEach((item) => expect(item).toHaveAttribute("tabindex", "-1"));
    await waitFor(() => expect(items[0]).toHaveFocus());

    await user.keyboard("{ArrowDown}");
    expect(items[1]).toHaveFocus();
    await user.keyboard("{End}");
    expect(items[3]).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(items[0]).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(items[3]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(items[0]).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(kebab).toHaveFocus();
  });

  it("closes the row actions menu on Tab and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[{ id: "name", header: "Name", accessorKey: "name" }]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[{ id: "edit", label: "Edit", onClick: vi.fn() }]}
        />
      </Table>,
    );

    const kebab = screen.getByRole("button", { name: "Row actions" });
    await user.click(kebab);
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus());

    await user.keyboard("{Tab}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(kebab).toHaveFocus();
  });

  it("opens popover on right-click of the row and shows row actions", async () => {
    const user = userEvent.setup();
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[
            { id: "edit", label: "Edit", onClick: vi.fn() },
          ]}
        />
      </Table>,
    );

    const row = screen.getByText("Alpha").closest("tr")!;
    await user.pointer({ target: row, coords: { x: 500, y: 100 }, keys: "[MouseRight]" });

    expect(screen.getByText("Edit")).toBeInTheDocument();
  });

  it("closes popover after clicking an action", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[
            { id: "name", header: "Name", accessorKey: "name" },
          ]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[
            { id: "edit", label: "Edit", onClick: onAction },
          ]}
        />
      </Table>,
    );

    const kebab = screen.getByLabelText("Row actions");
    await user.click(kebab);
    expect(screen.getByText("Edit")).toBeInTheDocument();

    await user.click(screen.getByText("Edit"));
    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("draws no trigger on a row whose every action fails its condition", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          columns={[{ id: "name", header: "Name", accessorKey: "name" }]}
          data={[
            { id: "1", name: "Alpha", editable: true },
            { id: "2", name: "Beta", editable: false },
          ]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[
            {
              id: "edit",
              label: "Edit",
              onClick: vi.fn(),
              condition: (row: { editable: boolean }) => row.editable,
            },
          ]}
        />
      </Table>,
    );

    // One qualifying row, one not — so exactly one trigger, not two. A kebab on
    // the second row would open an empty menu, which reads as a broken control
    // rather than an unavailable one.
    expect(screen.getAllByLabelText("Row actions")).toHaveLength(1);
  });

  it("keeps the trigger when the row is selectable but has no actions", () => {
    render(
      <Table paramPrefix="test">
        <TableContent
          selectable
          columns={[{ id: "name", header: "Name", accessorKey: "name" }]}
          data={[{ id: "1", name: "Alpha" }]}
          rowKey={(row: { id: string }) => row.id}
          rowActions={[
            { id: "edit", label: "Edit", onClick: vi.fn(), condition: () => false },
          ]}
        />
      </Table>,
    );

    // The menu still carries Select, so it is not empty.
    expect(screen.getAllByLabelText("Row actions")).toHaveLength(1);
  });
});

describe("TableFilter spread: fields and table state", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function ParamProbe() {
    const { search } = useLocation();

    return <output data-testid="params">{decodeURIComponent(search)}</output>;
  }

  function Filters({
    roleName = "role",
    statusName = "status",
    initialRole = "",
    initialStatus = "",
  }: {
    roleName?: string;
    statusName?: string;
    initialRole?: string;
    initialStatus?: string;
  }) {
    const [role, setRole] = useState(initialRole);
    const [status, setStatus] = useState(initialStatus);

    return (
      <TableFilter variant="spread">
        <Dropdown
          name={roleName || undefined}
          value={role || null}
          onValueChange={(v) => setRole(v ?? "")}
          options={ROLE_OPTIONS}
          placeholder="All roles"
          aria-label="Filter by role"
        />
        <Combobox
          name={statusName || undefined}
          value={status || null}
          onValueChange={(v) => setStatus(v ?? "")}
          options={STATUS_OPTIONS}
          placeholder="All statuses"
          aria-label="Filter by status"
        />
      </TableFilter>
    );
  }

  it("keeps two fields inline", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <Filters />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    expect(document.querySelector(".nova-table__filter--spread")).not.toBeNull();
    expect(screen.queryByLabelText("Filter")).toBeNull();
  });

  it("groups a third field into the popover, whatever the variant asked for", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "info").mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <TableFilter variant="spread">
              <Dropdown
                name="role"
                value={null}
                onValueChange={() => {}}
                options={ROLE_OPTIONS}
                placeholder="All roles"
                aria-label="Filter by role"
              />
              <Dropdown
                name="status"
                value={null}
                onValueChange={() => {}}
                options={STATUS_OPTIONS}
                placeholder="All statuses"
                aria-label="Filter by status"
              />
              <Dropdown
                name="department"
                value={null}
                onValueChange={() => {}}
                options={ROLE_OPTIONS}
                placeholder="All departments"
                aria-label="Filter by department"
              />
            </TableFilter>
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    // No inline row: the fields are behind the popover's own trigger.
    expect(document.querySelector(".nova-table__filter--spread")).toBeNull();
    const trigger = screen.getByRole("button", { name: "Filters" });
    expect(screen.queryByLabelText("Filter by department")).toBeNull();

    await user.click(trigger);
    expect(screen.getByLabelText("Filter by department")).toBeInTheDocument();
    expect(screen.getByText("Apply Filter")).toBeInTheDocument();
  });

  it("counts fields through a layout wrapper", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <TableFilter variant="spread">
              <div>
                <Dropdown
                  name="role"
                  value={null}
                  onValueChange={() => {}}
                  options={ROLE_OPTIONS}
                  placeholder="All roles"
                  aria-label="Filter by role"
                />
                <Dropdown
                  name="status"
                  value={null}
                  onValueChange={() => {}}
                  options={STATUS_OPTIONS}
                  placeholder="All statuses"
                  aria-label="Filter by status"
                />
                <Dropdown
                  name="department"
                  value={null}
                  onValueChange={() => {}}
                  options={ROLE_OPTIONS}
                  placeholder="All departments"
                  aria-label="Filter by department"
                />
              </div>
            </TableFilter>
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    // One child element, three fields inside it: the fields are what counts.
    expect(document.querySelector(".nova-table__filter--spread")).toBeNull();
    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument();
  });

  it("writes a named Combobox's selection to the URL", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <Filters />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    await user.click(screen.getByLabelText("Filter by status"));
    await user.click(screen.getByText("Inactive"));

    expect(
      screen.getByRole("button", { name: /clear/i }),
    ).toBeInTheDocument();

    const status = document.querySelector<HTMLInputElement>(
      'input[name="status"]',
    );

    expect(status?.value).toBe("Inactive");
  });

  it("clear empties every field, not only the ones with native reset", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter
        initialEntries={["/?t.f_role=Admin&t.f_status=Inactive"]}
      >
        <Table paramPrefix="t">
          <TableHeader>
            <Filters initialRole="Admin" initialStatus="Inactive" />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Filter by role")).toHaveTextContent("Admin");
    expect(screen.getByLabelText("Filter by status")).toHaveTextContent(
      "Inactive",
    );

    await user.click(screen.getByRole("button", { name: /clear/i }));

    // Both fall back to their placeholders. The Dropdown is not restored to
    // the value it mounted with, and the Combobox does not keep a stale one.
    expect(screen.getByLabelText("Filter by role")).toHaveTextContent(
      "All roles",
    );
    expect(screen.getByLabelText("Filter by status")).toHaveTextContent(
      "All statuses",
    );
  });

  it("reports a field that takes a value but declares no name", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <Filters statusName="" />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('missing a "name"'),
    );
    expect(error.mock.calls.flat().join(" ")).toContain("Combobox");
  });

  it("reports a filter param that no field carries", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={["/?t.f_status=Inactive"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <Filters statusName="" />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(error.mock.calls.flat().join(" ")).toContain(
        'no field inside this TableFilter is named "status"',
      ),
    );
  });

  it("reports a field that was not seeded from the URL", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={["/?t.f_role=Admin"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <Filters />
          </TableHeader>
        </Table>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(error.mock.calls.flat().join(" ")).toContain(
        'the URL says "Admin"',
      ),
    );
  });

  it("leaves filter params it has no field for alone", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={["/?t.f_department=Finance"]}>
        <Table paramPrefix="t">
          <TableHeader>
            <Filters />
          </TableHeader>
        </Table>
        <ParamProbe />
      </MemoryRouter>,
    );

    await user.click(screen.getByLabelText("Filter by role"));
    await user.click(screen.getByRole("option", { name: "Editor" }));

    await waitFor(() =>
      expect(screen.getByTestId("params")).toHaveTextContent("t.f_role=Editor"),
    );
    // The department filter belongs to something else and survives the write.
    expect(screen.getByTestId("params")).toHaveTextContent(
      "t.f_department=Finance",
    );
  });
});
