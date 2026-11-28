import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { TableBulkActions } from "./TableBulkActions";
import { Button } from "../button";
import { useTableState } from "../../hooks/useTableState";
import { Table, TableContent } from "./Table";
import { TableHeader, TableSearch, TableFilter } from "./TableHeader";
import { Pagination, TablePagination } from "./TablePagination";

const columns = [{ id: "name", header: "Name", accessorKey: "name" as const, sortable: true }];

const data = [{ name: "Zulu" }, { name: "Alpha" }];

describe("server table state", () => {
  it("shows a retryable failure instead of stale rows or empty totals and recovers", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();

    const view = (failed: boolean) => <MemoryRouter><Table paramPrefix="people" error={failed ? { title: "People could not load", description: "Please retry", onRetry: retry } : null}>
      <TableHeader><TableSearch /></TableHeader>
      <TableContent columns={columns} data={data} loading={failed} />
      <TablePagination totalPages={3} totalItems={25} />
    </Table></MemoryRouter>;

    const { rerender } = render(view(true));
    expect(screen.getByRole("alert")).toHaveTextContent("People could not load");
    expect(screen.queryByText("Zulu")).not.toBeInTheDocument();
    expect(screen.queryByText("No records")).not.toBeInTheDocument();
    expect(screen.getByText("Total unavailable")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search...")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
    rerender(view(false));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Zulu")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search...")).toBeEnabled();
  });

  it("hides previously selected bulk actions while a request has failed", () => {
    const remove = vi.fn();

    render(<Table paramPrefix="people" error={{ title: "Request failed" }}>
      <TableContent columns={columns} data={data} rowKey={row => row.name}
        selectable selectedIds={new Set(["Zulu"])} bulkActionsFooter
        bulkActions={[{ id: "remove", label: "Remove selected", onClick: remove }]} />
    </Table>);
    expect(screen.getByRole("alert")).toHaveTextContent("Request failed");
    expect(screen.queryByRole("button", { name: "Remove selected" })).not.toBeInTheDocument();
  });

  it("requests server ordering without reordering the supplied page, and reflects external changes", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    const { rerender } = render(<TableContent columns={columns} data={data} manualSorting sort={{ column: "name", direction: "asc" }} onSortChange={onSortChange} />);
    expect(screen.getAllByRole("row").slice(1).map(row => within(row).getAllByRole("cell").map(cell => cell.textContent).filter(Boolean).join(""))).toEqual(["Zulu", "Alpha"]);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "ascending");
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({ column: "name", direction: "desc" });
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "ascending");
    rerender(<TableContent columns={columns} data={data} manualSorting sort={{ column: "name", direction: "desc" }} onSortChange={onSortChange} />);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "descending");
  });

  it("provides router-independent paging with disabled and unknown-total states", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination page={2} pageSize={10} totalItems={35} onPageChange={onPageChange} />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toHaveTextContent("Showing 11-20 of 35");
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
    rerender(<Pagination page={2} pageSize={10} onPageChange={onPageChange} disabled unavailableLabel="Total unavailable" />);
    expect(screen.getByText("Total unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });
  it("seeds header direction from namespaced URL state and returns to page one on sort", async () => {
    const user = userEvent.setup();

    function ServerPage() {
      const state = useTableState({ paramPrefix: "people" });

      return <>
        <output aria-label="Current page">{state.page}</output>
        <TableContent columns={columns} data={data} manualSorting sort={state.sort} onSortChange={state.setSort} />
      </>;
    }

    render(<MemoryRouter initialEntries={["/?people.page=3&people.sort=name&people.direction=desc"]}><ServerPage /></MemoryRouter>);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "descending");
    expect(screen.getByLabelText("Current page")).toHaveTextContent("3");
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByLabelText("Current page")).toHaveTextContent("1");
  });
  it("preserves healthy totals-only paging and permits standalone unknown-total navigation", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const { rerender } = render(<MemoryRouter><TablePagination totalPages={4} /></MemoryRouter>);

    expect(screen.queryByText("Total unavailable")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
    rerender(<Pagination page={3} pageSize={10} onPageChange={onPageChange} />);
    await user.click(screen.getByRole("button", { name: "Previous page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(4);
    expect(screen.queryByText("Total unavailable")).not.toBeInTheDocument();
  });

  it("offers URL recovery without disabling unrelated actions, and preserves other tables", async () => {
    const user = userEvent.setup();

    function Location() {
      return <output aria-label="URL">{useLocation().search}</output>;
    }

    render(<MemoryRouter initialEntries={["/?people.sort=invalid&people.page=999&people.f_status=bad&other.page=7&tab=active"]}>
      <Table paramPrefix="people" error={{ title: "Rejected parameters", onRetry: vi.fn() }}>
        <TableHeader><TableSearch /><Button>Create person</Button></TableHeader>
        <TableContent columns={columns} data={data} />
      </Table><Location />
    </MemoryRouter>);
    expect(screen.getByRole("button", { name: "Create person" })).toBeEnabled();
    expect(screen.getByRole("alert").querySelector(".nova-empty-state__medallion")).toHaveTextContent("!");
    await user.click(screen.getByRole("button", { name: "Reset table" }));
    expect(screen.getByLabelText("URL")).toHaveTextContent("?other.page=7&tab=active");
  });

  it("supports controlled recovery without a router", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    render(<TableContent columns={columns} data={data} error={{ title: "Failed", onReset: reset, resetLabel: "Clear request" }} />);
    await user.click(screen.getByRole("button", { name: "Clear request" }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("hides composed and content-local bulk actions during failure", () => {
    const props = { selectedIds: new Set(["Zulu"]), actions: [{ id: "remove", label: "Remove selected", onClick: vi.fn() }] };

    const { rerender } = render(<Table paramPrefix="people" error={{ title: "Failed" }}><TableBulkActions {...props} /></Table>);
    expect(screen.queryByText("Selected 1")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove selected" })).not.toBeInTheDocument();
    rerender(<TableContent columns={columns} data={data} error={{ title: "Failed" }} bulkActionsFooter selectedIds={props.selectedIds} bulkActions={props.actions} />);
    expect(screen.queryByRole("button", { name: "Remove selected" })).not.toBeInTheDocument();
  });

  it("closes an open filter on failure without reopening it on recovery", async () => {
    const user = userEvent.setup();

    const view = (failed: boolean) => <MemoryRouter><Table paramPrefix="people" error={failed ? { title: "Failed" } : null}>
      <TableHeader><TableFilter><input name="status" aria-label="Status" /></TableFilter></TableHeader>
      <TableContent columns={columns} data={data} />
    </Table></MemoryRouter>;

    const { rerender } = render(view(false));

    await user.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    rerender(view(true));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    rerender(view(false));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

});
