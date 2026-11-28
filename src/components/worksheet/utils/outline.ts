import type { WorkbookRow, WorkbookRowKind, WorkbookSheet } from "../../../types/worksheet";
import { catalogValue } from "../../../utils/catalogValue";
import { isFigure } from "./sheetFormat";

/** A cell by its row index in `sheet.rows` and its column index in `sheet.columns`. */
export interface CellRef {
  r: number;
  c: number;
}

/** A range, from where it was started (`anchor`) to the active cell (`focus`). */
export interface Selection {
  anchor: CellRef;
  focus: CellRef;
}

export interface ShownRow {
  row: WorkbookRow;
  /** Index in `sheet.rows`; the row number is this plus one. */
  index: number;
}

/** Rows merged across every column and centred. */
export const MERGED_KINDS: ReadonlySet<WorkbookRowKind> = new Set(["title", "subtitle", "note", "spacer"]);

/** Rows that take zebra banding. */
export const BODY_KINDS: ReadonlySet<WorkbookRowKind> = new Set(["section", "line", "detail", "subtotal", "total"]);

/** Rows whose accounting figures carry a data bar. */
export const BAR_KINDS: ReadonlySet<WorkbookRowKind> = new Set(["line", "detail"]);

export const START: Selection = { anchor: { r: 0, c: 0 }, focus: { r: 0, c: 0 } };

export function bounds(selection: Selection) {
  return {
    r1: Math.min(selection.anchor.r, selection.focus.r),
    r2: Math.max(selection.anchor.r, selection.focus.r),
    c1: Math.min(selection.anchor.c, selection.focus.c),
    c2: Math.max(selection.anchor.c, selection.focus.c),
  };
}

export function inRange(selection: Selection, r: number, c: number): boolean {
  const { r1, r2, c1, c2 } = bounds(selection);

  return r >= r1 && r <= r2 && c >= c1 && c <= c2;
}

/** A row is hidden when its group is folded, except the group's subtotal, which stays as in Excel. */
export function isHidden(row: WorkbookRow, folded: ReadonlySet<string>): boolean {
  return Boolean(row.group && folded.has(row.group) && row.kind !== "subtotal");
}

/** The rows an outline leaves showing, each with its original index so row numbers keep their gaps. */
export function visibleRows(rows: readonly WorkbookRow[], folded: ReadonlySet<string>): ShownRow[] {
  return rows.flatMap((row, index) => (isHidden(row, folded) ? [] : [{ row, index }]));
}

/** Ids of every section row, the groups level 1 folds. */
export function sectionIds(rows: readonly WorkbookRow[]): string[] {
  return rows.flatMap((row) => (row.kind === "section" ? [row.id] : []));
}

/** The largest absolute amount in each accounting column, so a data bar reads against its own column. */
export function columnPeaks(sheet: WorkbookSheet): Map<string, number> {
  const peaks = new Map<string, number>();

  for (const column of sheet.columns) {
    if (column.format !== "accounting") continue;
    let peak = 0;

    for (const row of sheet.rows) {
      const value = row.cells?.[column.key];

      if (BAR_KINDS.has(row.kind) && isFigure(value)) peak = Math.max(peak, Math.abs(value));
    }

    peaks.set(column.key, peak);
  }

  return peaks;
}

/** A data bar's length as a share of its column's peak, from 0 to 1. */
export function barFill(value: number, peak: number): number {
  if (!peak) return 0;

  return Math.min(1, Math.abs(value) / peak);
}

/** Every number in the selected range among the rows showing. */
export function selectedNumbers(sheet: WorkbookSheet, shown: readonly ShownRow[], selection: Selection): number[] {
  const { r1, r2, c1, c2 } = bounds(selection);
  const numbers: number[] = [];

  for (const { row, index } of shown) {
    if (index < r1 || index > r2) continue;

    for (let column = c1; column <= c2; column += 1) {
      const key = sheet.columns[column]?.key;
      const value = key ? row.cells?.[key] : undefined;

      if (isFigure(value)) numbers.push(value);
    }
  }

  return numbers;
}

/**
 * Moves the selection off rows a fold has hidden: a hidden cell moves to its section row,
 * as Excel moves the active cell when its rows collapse.
 */
export function keepVisible(selection: Selection, rows: readonly WorkbookRow[], folded: ReadonlySet<string>): Selection {
  const focusRow = rows[selection.focus.r];
  const anchorRow = rows[selection.anchor.r];

  if ((!focusRow || !isHidden(focusRow, folded)) && (!anchorRow || !isHidden(anchorRow, folded))) return selection;

  const target = focusRow && isHidden(focusRow, folded) ? focusRow : anchorRow;
  const section = rows.findIndex((row) => row.id === target?.group);
  const cell = { r: Math.max(0, section), c: selection.focus.c };

  return { anchor: cell, focus: cell };
}

const STEPS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
} as const satisfies Record<string, readonly [number, number]>;

export interface MoveKey {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

/** Where a navigation key takes the active cell among the rows showing, or `null` for a key that does not move. */
export function nextCell(
  { key, ctrlKey, metaKey }: MoveKey,
  focus: CellRef,
  shown: readonly ShownRow[],
  columnCount: number,
): CellRef | null {
  const order = shown.map(({ index }) => index);
  const lastColumn = Math.max(0, columnCount - 1);
  const jump = Boolean(ctrlKey || metaKey);

  if (!order.length) return null;

  if (key === "Home") return jump ? { r: order[0], c: 0 } : { r: focus.r, c: 0 };

  if (key === "End") return jump ? { r: order[order.length - 1], c: lastColumn } : { r: focus.r, c: lastColumn };

  const step = catalogValue(STEPS, key);

  if (!step) return null;

  const at = Math.max(0, order.indexOf(focus.r));

  if (jump && step[0]) return { r: step[0] < 0 ? order[0] : order[order.length - 1], c: focus.c };

  if (jump && step[1]) return { r: order[at], c: step[1] < 0 ? 0 : lastColumn };

  const row = order[Math.min(order.length - 1, Math.max(0, at + step[0]))];
  const column = Math.min(lastColumn, Math.max(0, focus.c + step[1]));

  return { r: row, c: column };
}
