import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { TableColumn } from "../../types/table";
import { Table, TableContent } from "./Table";
import { TableFilter } from "./TableHeader";

const rows = [
  { id: 1, name: "Bravo", owner: "Ada" },
  { id: 2, name: "Alpha", owner: "Zoe" },
];

const columns: TableColumn<(typeof rows)[number]>[] = [
  { id: "name", header: "Name", accessorKey: "name", sortable: true },
  { id: "owner", header: "Owner", accessorKey: "owner", sortable: true },
  { id: "id", header: "ID", accessorKey: "id" },
];

const modes = ["populated", "empty", "loading", "virtual"] as const;

describe("Table accessible names", () => {
  it.each(modes)("names the %s table directly", (mode) => {
    render(
      <Table paramPrefix="records" height={300}>
        <TableContent
          columns={columns}
          data={mode === "empty" ? [] : rows}
          loading={mode === "loading"}
          virtualRowHeight={mode === "virtual" ? 40 : undefined}
          aria-label="Records"
          data-testid="content"
        />
      </Table>,
    );
    expect(screen.getByRole("table", { name: "Records" })).toHaveAttribute("aria-label", "Records");
    expect(screen.getByTestId("content")).not.toHaveAttribute("aria-label");
  });

  it.each(modes)("uses labelledby ahead of label on the %s table", (mode) => {
    render(
      <Table paramPrefix="records" height={300}>
        <h2 id="records-title">Records</h2>
        <TableContent
          columns={columns}
          data={mode === "empty" ? [] : rows}
          loading={mode === "loading"}
          virtualRowHeight={mode === "virtual" ? 40 : undefined}
          aria-label="Fallback name"
          aria-labelledby="records-title"
          data-testid="content"
        />
      </Table>,
    );
    expect(screen.getByRole("table", { name: "Records" })).toHaveAttribute("aria-labelledby", "records-title");
    expect(screen.getByTestId("content")).not.toHaveAttribute("aria-labelledby");
  });
});

describe("Table keyboard sorting", () => {
  it("sorts with Enter and Space without submitting and moves aria-sort to the active column", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Table paramPrefix="records">
          <TableContent columns={columns} data={rows} />
        </Table>
      </form>,
    );
    const nameHeader = screen.getByRole("columnheader", { name: "Name" });
    const ownerHeader = screen.getByRole("columnheader", { name: "Owner" });
    expect(nameHeader).not.toHaveAttribute("aria-sort");
    expect(within(screen.getByRole("columnheader", { name: "ID" })).queryByRole("button")).not.toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole("checkbox", { name: "Select all rows" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Name" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Alpha");
    await user.keyboard(" ");
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Bravo");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(ownerHeader).toHaveAttribute("aria-sort", "ascending");
    expect(nameHeader).not.toHaveAttribute("aria-sort");
    await user.click(screen.getByRole("button", { name: "Owner" }));
    expect(ownerHeader).toHaveAttribute("aria-sort", "descending");
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Zoe");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("TableFilter accessible names", () => {
  it("uses its visible label by default", () => {
    render(<MemoryRouter><Table paramPrefix="records"><TableFilter /></Table></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Filters" })).not.toHaveAttribute("aria-label");
  });

  it("opens with a custom accessible label", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter><Table paramPrefix="records">
        <TableFilter aria-label="Filter records"><span>Record fields</span></TableFilter>
      </Table></MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Filter records" }));
    expect(screen.getByText("Record fields")).toBeVisible();
  });

  it("names the opened filter panel", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter><Table paramPrefix="records">
        <TableFilter><span>Record fields</span></TableFilter>
      </Table></MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog", { name: "Filters" })).toBeInTheDocument();
  });

  it("accepts an external label for the trigger", () => {
    render(
      <MemoryRouter><Table paramPrefix="records">
        <span id="filters-title">Record filters</span>
        <TableFilter aria-label="Fallback name" aria-labelledby="filters-title" />
      </Table></MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: "Record filters" })).toHaveAttribute("aria-labelledby", "filters-title");
  });

  it("names the open panel after its Filters heading by default", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><Table paramPrefix="records"><TableFilter /></Table></MemoryRouter>);
    await user.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog", { name: "Filters" })).toBeInTheDocument();
  });

  it("names the panel after the trigger's aria-label", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><Table paramPrefix="records"><TableFilter aria-label="Filter records" /></Table></MemoryRouter>);
    await user.click(screen.getByRole("button", { name: "Filter records" }));
    expect(screen.getByRole("dialog", { name: "Filter records" })).toBeInTheDocument();
  });

  it("names the panel after the trigger's aria-labelledby", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter><Table paramPrefix="records">
        <span id="filters-title">Record filters</span>
        <TableFilter aria-label="Fallback name" aria-labelledby="filters-title" />
      </Table></MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Record filters" }));
    expect(screen.getByRole("dialog", { name: "Record filters" })).toBeInTheDocument();
  });

  it("takes an explicit popoverLabel over the trigger's name", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter><Table paramPrefix="records">
        <TableFilter aria-label="Filter records" popoverLabel="Record filter options" />
      </Table></MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Filter records" }));
    expect(screen.getByRole("dialog", { name: "Record filter options" })).toBeInTheDocument();
  });
});
