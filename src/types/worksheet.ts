import type { HTMLAttributes } from "react";

/** A cell's raw value, as the formula bar shows it. Money is a plain number, never a formatted string. */
export type WorkbookCellValue = string | number | null | undefined;

/**
 * How a column's numbers read in the grid.
 * - `text`: the value as given.
 * - `accounting`: two decimals with grouping, a negative in brackets and in the error text tone, and a data bar behind line and detail rows.
 * - `number`: two decimals with grouping, a negative with a minus sign.
 */
export type WorkbookColumnFormat = "text" | "accounting" | "number";

/** One column of a sheet. Its letter (A, B, C…) comes from its position. */
export interface WorkbookColumn {
  /** Key into each row's `cells` and `formulas`. */
  key: string;
  /** Width in pixels, as a dragged Excel column would be. Default 120. */
  width?: number;
  /** Text alignment. `accounting` and `number` columns align right unless set. */
  align?: "left" | "right" | "center";
  /** Default `text`. */
  format?: WorkbookColumnFormat;
}

/**
 * What a row is, which decides how it is drawn.
 * - `title`, `subtitle`, `note`, `spacer`: merged across every column and centred.
 * - `head`: the column headings.
 * - `section`: a heading that starts an outline group; its rows name it in `group`.
 * - `line`, `detail`: figures, with data bars behind accounting cells.
 * - `subtotal`: a single rule above its figures; kept when its section is folded.
 * - `total`: the closing figure, a single rule above and a double rule below.
 */
export type WorkbookRowKind =
  | "title"
  | "subtitle"
  | "note"
  | "spacer"
  | "head"
  | "section"
  | "line"
  | "detail"
  | "subtotal"
  | "total";

/** One row of a sheet. Its row number (1, 2, 3…) comes from its position and never changes when rows fold. */
export interface WorkbookRow {
  /** Stable id. A `section` row's id is what its rows name in `group`. */
  id: string;
  kind: WorkbookRowKind;
  /** Values by column key. A merged row (`title`, `subtitle`, `note`) reads the first column's value. */
  cells?: Record<string, WorkbookCellValue>;
  /** The formula behind a cell, such as `=SUM(B13:B15)`, shown in the formula bar instead of its value. */
  formulas?: Record<string, string>;
  /** Indent steps for the first column. */
  indent?: number;
  /** The outline group this row folds into: the `id` of its `section` row. */
  group?: string;
}

/** One sheet of a workbook, shown as a tab at the bottom. */
export interface WorkbookSheet {
  /** Tab name, such as "Statement". */
  name: string;
  columns: WorkbookColumn[];
  rows: WorkbookRow[];
}

/** A read-only workbook: what `Worksheet` renders. It is data for display; the library never writes an .xlsx file from it. */
export interface Workbook {
  /** The file name in the title bar, such as "Statement of Financial Position.xlsx". */
  fileName: string;
  sheets: WorkbookSheet[];
}

/** Copy for a translated interface. Every key has an English default. */
export interface WorksheetLabels {
  /** Badge in the title bar. Default "Read only". */
  readOnly: string;
  /** Status bar with fewer than two numbers selected. Default "Ready". */
  ready: string;
  /** Default "Average". */
  average: string;
  /** Default "Count". */
  count: string;
  /** Default "Sum". */
  sum: string;
  /** Outline level 1 button. Default "Show totals only". */
  showTotalsOnly: string;
  /** Outline level 2 button. Default "Show every line". */
  showEveryLine: string;
  /** Fold toggle on an open section. Default `Collapse ${section}`. */
  collapse: (section: string) => string;
  /** Fold toggle on a folded section. Default `Expand ${section}`. */
  expand: (section: string) => string;
  /** Name of the name box. Default "Selected cell". */
  selectedCell: string;
  /** Name of the formula bar. Default "Cell contents". */
  cellContents: string;
  /** Name of the sheet tab list. Default "Sheets". */
  sheets: string;
  /** Name of the grid. Default `${sheet} worksheet. Use the arrow keys to move between cells.` */
  grid: (sheet: string) => string;
}

/** Part-level class overrides. */
export interface WorksheetClassNames {
  root?: string;
  /** File icon, name and read-only badge. */
  titleBar?: string;
  /** Name box and `fx` formula bar. */
  formulaBar?: string;
  /** Scrolling area around the grid. */
  grid?: string;
  /** The `<table role="grid">`. */
  table?: string;
  /** Sheet tabs and status bar row. */
  footer?: string;
  /** Each sheet tab. */
  tab?: string;
  /** Status bar: Ready, or Average, Count and Sum. */
  status?: string;
}

export interface WorksheetProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The workbook to show. */
  workbook: Workbook;
  /** Sheet open first. Default 0. */
  defaultSheet?: number;
  /** Called with the index of the sheet a tab opens. */
  onSheetChange?: (index: number) => void;
  /**
   * Show the title bar (file icon, file name, read-only badge). Default `true`.
   * `DocumentViewer` hides it while its own toolbar shows the file name.
   */
  showTitleBar?: boolean;
  /** Number locale for accounting and number cells. Default `"en-GH"`. */
  locale?: string;
  labels?: Partial<WorksheetLabels>;
  classNames?: WorksheetClassNames;
  className?: string;
}
