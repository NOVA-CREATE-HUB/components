import { MinusIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties, KeyboardEvent, MouseEvent } from "react";
import type { WorkbookColumn, WorkbookRow, WorkbookSheet, WorksheetClassNames, WorksheetLabels } from "../../types/worksheet";
import { cn } from "../../utils/cn";
import {
  BAR_KINDS,
  BODY_KINDS,
  MERGED_KINDS,
  barFill,
  bounds,
  inRange,
  type Selection,
  type ShownRow,
} from "./utils/outline";
import { columnLetter, displayCell, isFigure } from "./utils/sheetFormat";

/** Empty columns past the data, as an Excel sheet never ends at the last filled column. */
const FILLERS = [0, 1, 2, 3, 4, 5];

const FILLER_WIDTH = 96;

const DEFAULT_WIDTH = 120;

const GUTTER_WIDTH = 52;

const ROW_HEADER_WIDTH = 44;

export interface WorksheetGridProps {
  sheet: WorkbookSheet;
  shown: readonly ShownRow[];
  selection: Selection;
  folded: ReadonlySet<string>;
  /** Show the outline gutter with level buttons and fold toggles. */
  outline: boolean;
  peaks: ReadonlyMap<string, number>;
  locale: string;
  labels: WorksheetLabels;
  cellId: (r: number, c: number) => string;
  onChoose: (r: number, c: number, extend: boolean) => void;
  /** Selects a whole row or column, from its header. */
  onSelectRange: (range: Selection) => void;
  onToggle: (group: string) => void;
  onLevel: (level: 1 | 2) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTableElement>) => void;
  classNames?: WorksheetClassNames;
}

function isNumeric(column: WorkbookColumn) {
  return column.format === "accounting" || column.format === "number";
}

function alignClass(column: WorkbookColumn) {
  const align = column.align ?? (isNumeric(column) ? "right" : "left");

  return align === "left" ? undefined : `nova-worksheet__cell--${align}`;
}

/** The rule under a figure: one line above a subtotal, a single and a double rule around the closing total. */
function ruleClass(row: WorkbookRow, money: boolean) {
  if (!money) return undefined;

  if (row.kind === "subtotal") return "nova-worksheet__value--subtotal";

  if (row.kind === "total") return "nova-worksheet__value--total";

  return undefined;
}

function sectionName(row: WorkbookRow, columns: readonly WorkbookColumn[]) {
  const value = row.cells?.[columns[0]?.key ?? ""];

  return value == null || value === "" ? row.id : String(value);
}

interface RowProps extends Omit<WorksheetGridProps, "shown" | "onLevel" | "onKeyDown" | "classNames"> {
  row: WorkbookRow;
  index: number;
  band: boolean;
}

function OutlineCell({ row, folded, sheet, labels, onToggle }: RowProps) {
  if (row.kind === "section") {
    const isFolded = folded.has(row.id);
    const name = sectionName(row, sheet.columns);

    return (
      <td className="nova-worksheet__gutter">
        <button
          type="button"
          tabIndex={-1}
          aria-expanded={!isFolded}
          aria-label={isFolded ? labels.expand(name) : labels.collapse(name)}
          className="nova-worksheet__toggle"
          onClick={() => onToggle(row.id)}
        >
          {isFolded ? <PlusIcon size={10} weight="bold" aria-hidden /> : <MinusIcon size={10} weight="bold" aria-hidden />}
        </button>
      </td>
    );
  }

  return (
    <td className="nova-worksheet__gutter">
      {row.group && !folded.has(row.group) ? <span aria-hidden className="nova-worksheet__bracket" /> : null}
    </td>
  );
}

function DataCell({ row, index, c, props }: { row: WorkbookRow; index: number; c: number; props: RowProps }) {
  const { sheet, selection, peaks, locale, cellId, onChoose } = props;
  const column = sheet.columns[c];
  const value = row.cells?.[column.key];
  const money = column.format === "accounting";
  const isNumber = isFigure(value);
  const focused = selection.focus.r === index && selection.focus.c === c;
  const showBar = money && isNumber && BAR_KINDS.has(row.kind);
  const style: CSSProperties | undefined = c === 0 && row.indent ? { "--nova-worksheet-indent": row.indent } : undefined;

  return (
    <td
      id={cellId(index, c)}
      role="gridcell"
      aria-selected={inRange(selection, index, c)}
      onClick={(event) => onChoose(index, c, event.shiftKey)}
      style={style}
      className={cn(
        "nova-worksheet__cell",
        alignClass(column),
        c === 0 && row.indent ? "nova-worksheet__cell--indent" : undefined,
        inRange(selection, index, c) && "nova-worksheet__cell--selected",
        focused && "nova-worksheet__cell--active",
        isNumeric(column) && "nova-worksheet__cell--figure",
        money && isNumber && Number(value) < 0 && "nova-worksheet__cell--negative",
      )}
    >
      {showBar ? (
        <span
          aria-hidden
          data-testid="worksheet-data-bar"
          className={cn("nova-worksheet__bar", Number(value) < 0 && "nova-worksheet__bar--negative")}
          style={{ "--nova-worksheet-bar-fill": barFill(Number(value), peaks.get(column.key) ?? 0) }}
        />
      ) : null}
      <span className={cn("nova-worksheet__value", ruleClass(row, money && value != null && value !== ""))}>
        {displayCell(value, column.format, locale)}
      </span>
    </td>
  );
}

function SheetRow(props: RowProps) {
  const { row, index, band, sheet, selection, outline, cellId, onChoose, onSelectRange } = props;
  const { r1, r2 } = bounds(selection);
  const merged = MERGED_KINDS.has(row.kind);
  const lit = index >= r1 && index <= r2;
  const lastColumn = sheet.columns.length - 1;

  return (
    <tr
      className={cn(
        "nova-worksheet__row",
        `nova-worksheet__row--${row.kind}`,
        band && BODY_KINDS.has(row.kind) && "nova-worksheet__row--band",
      )}
    >
      {outline ? <OutlineCell {...props} /> : null}
      <th
        scope="row"
        className={cn("nova-worksheet__row-head", lit && "nova-worksheet__row-head--lit")}
        onClick={(event: MouseEvent) =>
          onSelectRange({
            anchor: { r: event.shiftKey ? selection.anchor.r : index, c: 0 },
            focus: { r: index, c: lastColumn },
          })
        }
      >
        {index + 1}
      </th>
      {merged ? (
        <td
          id={cellId(index, 0)}
          role="gridcell"
          colSpan={sheet.columns.length}
          aria-selected={inRange(selection, index, 0)}
          onClick={(event) => onChoose(index, 0, event.shiftKey)}
          className={cn(
            "nova-worksheet__cell",
            "nova-worksheet__cell--merged",
            inRange(selection, index, 0) && "nova-worksheet__cell--selected",
            selection.focus.r === index && "nova-worksheet__cell--active",
          )}
        >
          {displayCell(row.cells?.[sheet.columns[0]?.key ?? ""])}
        </td>
      ) : (
        sheet.columns.map((column, c) => <DataCell key={column.key} row={row} index={index} c={c} props={props} />)
      )}
      {FILLERS.map((f) => (
        <td key={`filler-${f}`} aria-hidden className="nova-worksheet__cell nova-worksheet__cell--filler" />
      ))}
    </tr>
  );
}

function HeaderRow({ sheet, selection, outline, shown, labels, onSelectRange, onLevel }: WorksheetGridProps) {
  const { c1, c2 } = bounds(selection);
  const first = shown[0]?.index ?? 0;
  const last = shown[shown.length - 1]?.index ?? 0;

  return (
    <tr>
      {outline ? (
        <th scope="col" className="nova-worksheet__corner nova-worksheet__corner--outline">
          <span className="nova-worksheet__levels">
            <button type="button" aria-label={labels.showTotalsOnly} className="nova-worksheet__level" onClick={() => onLevel(1)}>
              1
            </button>
            <button type="button" aria-label={labels.showEveryLine} className="nova-worksheet__level" onClick={() => onLevel(2)}>
              2
            </button>
          </span>
        </th>
      ) : null}
      <td aria-hidden className="nova-worksheet__corner nova-worksheet__corner--rows" />
      {sheet.columns.map((column, c) => (
        <th
          key={column.key}
          scope="col"
          className={cn("nova-worksheet__col-head", c >= c1 && c <= c2 && "nova-worksheet__col-head--lit")}
          onClick={(event) =>
            onSelectRange({
              anchor: { r: first, c: event.shiftKey ? selection.anchor.c : c },
              focus: { r: last, c },
            })
          }
        >
          {columnLetter(c)}
        </th>
      ))}
      {FILLERS.map((f) => (
        <th key={`filler-${f}`} scope="col" aria-hidden className="nova-worksheet__col-head nova-worksheet__col-head--filler">
          {columnLetter(sheet.columns.length + f)}
        </th>
      ))}
    </tr>
  );
}

/** The grid: column letters, row numbers, the outline gutter and the cells. */
export function WorksheetGrid(props: WorksheetGridProps) {
  const { sheet, shown, selection, outline, labels, cellId, onKeyDown, classNames } = props;

  const widths = sheet.columns.map((column) => column.width ?? DEFAULT_WIDTH);

  const tableWidth =
    (outline ? GUTTER_WIDTH : 0) + ROW_HEADER_WIDTH + widths.reduce((sum, width) => sum + width, 0) + FILLERS.length * FILLER_WIDTH;

  return (
    // rules-allow: no-faux-button a focusable role="grid" is the ARIA pattern for an arrow-key grid; aria-activedescendant names the active cell
    <table
      role="grid"
      aria-label={labels.grid(sheet.name)}
      aria-multiselectable="true"
      aria-activedescendant={cellId(selection.focus.r, MERGED_KINDS.has(sheet.rows[selection.focus.r]?.kind ?? "line") ? 0 : selection.focus.c)}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn("nova-worksheet__table", outline && "nova-worksheet__table--outline", classNames?.table)}
      style={{ width: tableWidth }}
    >
      <colgroup>
        {outline ? <col style={{ width: GUTTER_WIDTH }} /> : null}
        <col style={{ width: ROW_HEADER_WIDTH }} />
        {widths.map((width, c) => (
          <col key={sheet.columns[c].key} style={{ width }} />
        ))}
        {FILLERS.map((f) => (
          <col key={`filler-${f}`} style={{ width: FILLER_WIDTH }} />
        ))}
      </colgroup>
      <thead className="nova-worksheet__head">
        <HeaderRow {...props} />
      </thead>
      <tbody>
        {shown.map(({ row, index }, position) => (
          <SheetRow key={row.id} {...props} row={row} index={index} band={position % 2 === 1} />
        ))}
      </tbody>
    </table>
  );
}
