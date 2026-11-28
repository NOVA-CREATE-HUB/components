import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Workbook } from "../../types/worksheet";
import { Worksheet } from "./Worksheet";
import { columnLetter, displayCell, rawCell } from "./utils/sheetFormat";
import { barFill, nextCell, visibleRows } from "./utils/outline";

/*
 Row numbers in the Statement sheet:
  1 title            7 subtotal s1  =SUM(B4:B6)
  2 head             8 section s2
  3 section s1       9 line d   400
  4 line a  100     10 subtotal s2  =SUM(B9:B9)
  5 line b  -20     11 total        =B7+B10
  6 line c   50
*/
const workbook: Workbook = {
  fileName: "Position.xlsx",
  sheets: [
    {
      name: "Statement",
      columns: [
        { key: "label", width: 240 },
        { key: "current", width: 120, format: "accounting" },
        { key: "prior", width: 120, format: "accounting" },
      ],
      rows: [
        { id: "title", kind: "title", cells: { label: "NOVA CREATE HUB" } },
        { id: "head", kind: "head", cells: { label: "In GHS", current: "2025", prior: "2024" } },
        { id: "s1", kind: "section", cells: { label: "Current assets" } },
        { id: "a", kind: "line", group: "s1", indent: 1, cells: { label: "Cash", current: 100, prior: 80 } },
        { id: "b", kind: "line", group: "s1", indent: 1, cells: { label: "Allowance", current: -20, prior: -10 } },
        { id: "c", kind: "line", group: "s1", indent: 1, cells: { label: "Prepayments", current: 50, prior: 40 } },
        {
          id: "s1-total",
          kind: "subtotal",
          group: "s1",
          cells: { label: "Total current assets", current: 130, prior: 110 },
          formulas: { current: "=SUM(B4:B6)", prior: "=SUM(C4:C6)" },
        },
        { id: "s2", kind: "section", cells: { label: "Non-current assets" } },
        { id: "d", kind: "line", group: "s2", indent: 1, cells: { label: "Buildings", current: 400, prior: 420 } },
        {
          id: "s2-total",
          kind: "subtotal",
          group: "s2",
          cells: { label: "Total non-current assets", current: 400, prior: 420 },
          formulas: { current: "=SUM(B9:B9)" },
        },
        {
          id: "total",
          kind: "total",
          cells: { label: "Total assets", current: 530, prior: 530 },
          formulas: { current: "=B7+B10" },
        },
      ],
    },
    {
      name: "Notes",
      columns: [
        { key: "code", width: 80 },
        { key: "amount", width: 120, format: "accounting" },
      ],
      rows: [
        { id: "n1", kind: "detail", cells: { code: "1010", amount: 60 } },
        { id: "n2", kind: "detail", cells: { code: "1020", amount: 40 } },
      ],
    },
  ],
};

function rowNumbers() {
  return screen.getAllByRole("rowheader").map((header) => header.textContent);
}

function cell(row: number, column: number) {
  const header = screen.getAllByRole("rowheader").find((h) => h.textContent === String(row));

  if (!header) throw new Error(`Row ${row} is not showing`);

  return within(header.closest("tr")!).getAllByRole("gridcell")[column];
}

function nameBox() {
  return screen.getByLabelText("Selected cell");
}

function formulaBar() {
  return screen.getByLabelText("Cell contents");
}

function statusBar(container: HTMLElement) {
  const status = container.querySelector<HTMLElement>(".nova-worksheet__status");

  if (!status) throw new Error("No status bar");

  return status;
}

describe("sheet formatting", () => {
  it("names columns as Excel does, past Z", () => {
    expect([0, 1, 25, 26, 27, 51, 52, 701, 702].map(columnLetter)).toEqual([
      "A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA",
    ]);
  });

  it("shows accounting figures with grouping, two decimals and negatives in brackets", () => {
    expect(displayCell(1234567.5, "accounting")).toBe("1,234,567.50");
    expect(displayCell(-1234.5, "accounting")).toBe("(1,234.50)");
    expect(displayCell(0, "accounting")).toBe("0.00");
    expect(displayCell(-5, "number")).toBe("-5.00");
    expect(displayCell(12, "text")).toBe("12");
    expect(displayCell(null, "accounting")).toBe("");
    expect(displayCell("", "accounting")).toBe("");
  });

  it("keeps the raw number for the formula bar", () => {
    expect(rawCell(1234567.5)).toBe("1234567.5");
    expect(rawCell(-20)).toBe("-20");
    expect(rawCell("Cash")).toBe("Cash");
    expect(rawCell(undefined)).toBe("");
  });

  it("scales a data bar to its column's peak", () => {
    expect(barFill(100, 400)).toBe(0.25);
    expect(barFill(-20, 400)).toBe(0.05);
    expect(barFill(5, 0)).toBe(0);
  });

  it("moves among showing rows only", () => {
    const shown = visibleRows(workbook.sheets[0].rows, new Set(["s1"]));

    expect(nextCell({ key: "ArrowDown" }, { r: 2, c: 1 }, shown, 3)).toEqual({ r: 6, c: 1 });
    expect(nextCell({ key: "End", ctrlKey: true }, { r: 2, c: 1 }, shown, 3)).toEqual({ r: 10, c: 2 });
    expect(nextCell({ key: "Tab" }, { r: 2, c: 1 }, shown, 3)).toBeNull();
  });
});

describe("Worksheet", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("draws the title bar, column letters, filler columns and row numbers", () => {
    const { container } = render(<Worksheet workbook={workbook} />);

    expect(screen.getByText("Position.xlsx")).toBeInTheDocument();
    expect(screen.getByText("Read only")).toBeInTheDocument();
    expect(screen.getByRole("grid", { name: /Statement worksheet/ })).toHaveAttribute("tabindex", "0");

    const letters = [...container.querySelectorAll(".nova-worksheet__col-head")].map((th) => th.textContent);
    expect(letters).toEqual(["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
    expect(screen.getAllByRole("columnheader").every((th) => th.getAttribute("scope") === "col")).toBe(true);
    expect(rowNumbers()).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]);
    expect(screen.getAllByRole("rowheader")[0]).toHaveAttribute("scope", "row");
  });

  it("merges a title across the columns and shows accounting figures with rules", () => {
    render(<Worksheet workbook={workbook} />);

    expect(cell(1, 0)).toHaveAttribute("colspan", "3");
    expect(cell(1, 0)).toHaveTextContent("NOVA CREATE HUB");

    expect(cell(5, 1)).toHaveTextContent("(20.00)");
    expect(cell(5, 1)).toHaveClass("nova-worksheet__cell--negative");
    expect(cell(4, 1)).not.toHaveClass("nova-worksheet__cell--negative");

    expect(cell(7, 1).querySelector(".nova-worksheet__value--subtotal")).not.toBeNull();
    expect(cell(11, 1).querySelector(".nova-worksheet__value--total")).not.toBeNull();
    expect(cell(7, 0).querySelector(".nova-worksheet__value--subtotal")).toBeNull();
  });

  it("bands every other body row", () => {
    const { container } = render(<Worksheet workbook={workbook} />);

    expect(container.querySelectorAll(".nova-worksheet__row--band").length).toBeGreaterThan(0);
    expect(cell(1, 0).closest("tr")).not.toHaveClass("nova-worksheet__row--band");
  });

  it("sizes data bars against each column's largest line and leaves subtotals bare", () => {
    render(<Worksheet workbook={workbook} />);

    const fill = (row: number, column: number) =>
      cell(row, column).querySelector<HTMLElement>(".nova-worksheet__bar")?.style.getPropertyValue("--nova-worksheet-bar-fill");

    expect(fill(4, 1)).toBe("0.25");
    expect(fill(9, 1)).toBe("1");
    expect(fill(5, 1)).toBe("0.05");
    expect(cell(5, 1).querySelector(".nova-worksheet__bar")).toHaveClass("nova-worksheet__bar--negative");
    expect(fill(4, 2)).toBe(String(80 / 420));
    expect(cell(7, 1).querySelector(".nova-worksheet__bar")).toBeNull();
    expect(cell(4, 0).querySelector(".nova-worksheet__bar")).toBeNull();
  });

  it("folds a section to its subtotal and keeps the row numbers' gap", () => {
    render(<Worksheet workbook={workbook} />);

    const toggle = screen.getByRole("button", { name: "Collapse Current assets" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(toggle);

    expect(rowNumbers()).toEqual(["1", "2", "3", "7", "8", "9", "10", "11"]);
    expect(screen.getByRole("button", { name: "Expand Current assets" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Cash")).not.toBeInTheDocument();
    expect(screen.getByText("Total current assets")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expand Current assets" }));
    expect(rowNumbers()).toHaveLength(11);
  });

  it("shows totals only at level 1 and every line at level 2", () => {
    render(<Worksheet workbook={workbook} />);

    fireEvent.click(screen.getByRole("button", { name: "Show totals only" }));
    expect(rowNumbers()).toEqual(["1", "2", "3", "7", "8", "10", "11"]);

    fireEvent.click(screen.getByRole("button", { name: "Show every line" }));
    expect(rowNumbers()).toHaveLength(11);
  });

  it("moves the active cell off a row a fold hides", () => {
    render(<Worksheet workbook={workbook} />);

    fireEvent.click(cell(5, 1));
    expect(nameBox()).toHaveTextContent("B5");

    fireEvent.click(screen.getByRole("button", { name: "Show totals only" }));
    expect(nameBox()).toHaveTextContent("B3");
  });

  it("shows the cell's value or its formula in the formula bar", () => {
    render(<Worksheet workbook={workbook} />);

    expect(nameBox()).toHaveTextContent("A1");
    expect(formulaBar()).toHaveTextContent("NOVA CREATE HUB");

    fireEvent.click(cell(4, 1));
    expect(nameBox()).toHaveTextContent("B4");
    expect(formulaBar()).toHaveTextContent("100");

    fireEvent.click(cell(7, 1));
    expect(nameBox()).toHaveTextContent("B7");
    expect(formulaBar()).toHaveTextContent("=SUM(B4:B6)");

    fireEvent.click(cell(11, 1));
    expect(formulaBar()).toHaveTextContent("=B7+B10");

    fireEvent.click(cell(11, 2));
    expect(formulaBar()).toHaveTextContent("530");
  });

  it("selects a range with Shift+click and sums it in the status bar", () => {
    const { container } = render(<Worksheet workbook={workbook} />);

    expect(statusBar(container)).toHaveTextContent("Ready");
    expect(statusBar(container)).toHaveAttribute("aria-live", "polite");

    fireEvent.click(cell(4, 1));
    expect(statusBar(container)).toHaveTextContent("Ready");

    fireEvent.click(cell(6, 1), { shiftKey: true });

    expect(cell(4, 1)).toHaveAttribute("aria-selected", "true");
    expect(cell(5, 1)).toHaveAttribute("aria-selected", "true");
    expect(cell(6, 1)).toHaveAttribute("aria-selected", "true");
    expect(cell(6, 2)).toHaveAttribute("aria-selected", "false");
    expect(cell(6, 1)).toHaveClass("nova-worksheet__cell--active");
    expect(nameBox()).toHaveTextContent("B6");

    const status = statusBar(container);
    expect(status).toHaveTextContent("Average: 43.33");
    expect(status).toHaveTextContent("Count: 3");
    expect(status).toHaveTextContent("Sum: 130.00");
  });

  it("highlights the selected rows' numbers and columns' letters", () => {
    const { container } = render(<Worksheet workbook={workbook} />);

    fireEvent.click(cell(4, 1));
    fireEvent.click(cell(5, 2), { shiftKey: true });

    const lit = [...container.querySelectorAll(".nova-worksheet__col-head--lit")].map((th) => th.textContent);
    expect(lit).toEqual(["B", "C"]);
    const litRows = [...container.querySelectorAll(".nova-worksheet__row-head--lit")].map((th) => th.textContent);
    expect(litRows).toEqual(["4", "5"]);
  });

  it("selects a whole column from its letter", () => {
    const { container } = render(<Worksheet workbook={workbook} />);

    fireEvent.click(within(container.querySelector("thead")!).getByText("B"));

    expect(statusBar(container)).toHaveTextContent("Count: 7");
    expect(cell(1, 0)).toHaveAttribute("aria-selected", "false");
    expect(cell(9, 1)).toHaveAttribute("aria-selected", "true");
  });

  it("moves and extends the selection with the arrow keys, skipping folded rows", () => {
    const { container } = render(<Worksheet workbook={workbook} />);
    const grid = screen.getByRole("grid");

    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    expect(nameBox()).toHaveTextContent("B4");
    expect(grid).toHaveAttribute("aria-activedescendant", cell(4, 1).id);

    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    expect(nameBox()).toHaveTextContent("B6");
    expect(statusBar(container)).toHaveTextContent("Sum: 130.00");

    fireEvent.keyDown(grid, { key: "ArrowUp" });
    expect(nameBox()).toHaveTextContent("B5");
    expect(cell(6, 1)).toHaveAttribute("aria-selected", "false");
    expect(statusBar(container)).toHaveTextContent("Ready");

    fireEvent.keyDown(grid, { key: "ArrowUp" });
    fireEvent.keyDown(grid, { key: "ArrowUp" });
    expect(nameBox()).toHaveTextContent("B3");

    fireEvent.keyDown(grid, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Expand Current assets" })).toBeInTheDocument();

    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(nameBox()).toHaveTextContent("B7");

    fireEvent.keyDown(grid, { key: "End" });
    expect(nameBox()).toHaveTextContent("C7");
    fireEvent.keyDown(grid, { key: "Home", ctrlKey: true });
    expect(nameBox()).toHaveTextContent("A1");
  });

  it("switches sheets and resets the selection and folds", () => {
    const onSheetChange = vi.fn();
    render(<Worksheet workbook={workbook} onSheetChange={onSheetChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Show totals only" }));
    fireEvent.click(cell(7, 1));

    fireEvent.click(screen.getByRole("tab", { name: "Notes" }));
    expect(onSheetChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole("tab", { name: "Notes" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("grid", { name: /Notes worksheet/ })).toBeInTheDocument();
    expect(nameBox()).toHaveTextContent("A1");
    expect(rowNumbers()).toEqual(["1", "2"]);
    expect(screen.queryByRole("button", { name: "Show totals only" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Statement" }));
    expect(rowNumbers()).toHaveLength(11);
    expect(nameBox()).toHaveTextContent("A1");
  });

  it("moves between sheet tabs with the arrow keys", () => {
    render(<Worksheet workbook={workbook} />);
    const statement = screen.getByRole("tab", { name: "Statement" });

    expect(statement).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Notes" })).toHaveAttribute("tabindex", "-1");

    statement.focus();
    fireEvent.keyDown(statement, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Notes" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Notes" })).toHaveFocus();
  });

  it("takes translated labels and hides the title bar on request", () => {
    const { container } = render(
      <Worksheet workbook={workbook} showTitleBar={false} labels={{ ready: "Prêt", showTotalsOnly: "Totaux" }} />,
    );

    expect(screen.queryByText("Position.xlsx")).not.toBeInTheDocument();
    expect(statusBar(container)).toHaveTextContent("Prêt");
    expect(screen.getByRole("button", { name: "Totaux" })).toBeInTheDocument();
  });
});
