import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { WorksheetProps } from "../../types/worksheet";
import { cn } from "../../utils/cn";
import { WORKSHEET } from "./labels";
import {
  MERGED_KINDS,
  START,
  columnPeaks,
  keepVisible,
  nextCell,
  sectionIds,
  selectedNumbers,
  visibleRows,
  type Selection,
} from "./utils/outline";
import { columnLetter, rawCell } from "./utils/sheetFormat";
import { WorksheetFooter, WorksheetFormulaBar, WorksheetTitleBar } from "./WorksheetChrome";
import { WorksheetGrid } from "./WorksheetGrid";
import "./styles/worksheet.css";

const EMPTY: ReadonlySet<string> = new Set();

/** Scrolls the grid, and only the grid, so the active cell clears the frozen header and row numbers. */
function revealActiveCell(scroller: HTMLElement) {
  const cell = scroller.querySelector<HTMLElement>(".nova-worksheet__cell--active");

  if (!cell) return;

  const box = scroller.getBoundingClientRect();
  const rect = cell.getBoundingClientRect();
  const headHeight = scroller.querySelector("thead")?.getBoundingClientRect().height ?? 0;
  const rowHead = cell.parentElement?.querySelector(".nova-worksheet__row-head")?.getBoundingClientRect();
  const frozenLeft = rowHead ? rowHead.right - box.left : 0;

  if (rect.top < box.top + headHeight) scroller.scrollTop -= box.top + headHeight - rect.top;
  else if (rect.bottom > box.bottom) scroller.scrollTop += rect.bottom - box.bottom;

  if (rect.left < box.left + frozenLeft) scroller.scrollLeft -= box.left + frozenLeft - rect.left;
  else if (rect.right > box.right) scroller.scrollLeft += rect.right - box.right;
}

function clampSheet(index: number, count: number) {
  return Math.min(Math.max(0, index), Math.max(0, count - 1));
}

/**
 * A read-only workbook drawn as an Excel worksheet: title bar, name box and formula bar,
 * column letters and row numbers, outline grouping with level buttons and fold toggles,
 * accounting figures with data bars, range selection with a status bar, and sheet tabs.
 * It renders a workbook; it never writes a file.
 */
export const Worksheet = /* @__PURE__ */ forwardRef<HTMLDivElement, WorksheetProps>(function Worksheet(
  {
    workbook,
    defaultSheet = 0,
    onSheetChange,
    showTitleBar = true,
    locale = "en-GH",
    labels,
    classNames,
    className,
    ...props
  },
  ref,
) {
  const copy = useMemo(() => ({ ...WORKSHEET, ...labels }), [labels]);
  const baseId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(() => clampSheet(defaultSheet, workbook.sheets.length));
  const [selection, setSelection] = useState<Selection>(START);
  const [folded, setFolded] = useState<ReadonlySet<string>>(EMPTY);
  const sheetIndex = clampSheet(active, workbook.sheets.length);
  const sheet = workbook.sheets[sheetIndex];
  const shown = useMemo(() => (sheet ? visibleRows(sheet.rows, folded) : []), [sheet, folded]);
  const peaks = useMemo(() => (sheet ? columnPeaks(sheet) : new Map<string, number>()), [sheet]);
  const groups = useMemo(() => (sheet ? sectionIds(sheet.rows) : []), [sheet]);
  const cellId = (r: number, c: number) => `${baseId}-cell-${r}-${c}`;
  const panelId = `${baseId}-panel`;
  const tabId = (index: number) => `${baseId}-tab-${index}`;

  const movedByKey = useRef(false);

  useEffect(() => {
    if (!movedByKey.current || !scrollRef.current) return;
    movedByKey.current = false;
    revealActiveCell(scrollRef.current);
  }, [selection.focus.r, selection.focus.c]);

  if (!sheet) return null;

  const focusRow = sheet.rows[selection.focus.r];
  const merged = Boolean(focusRow && MERGED_KINDS.has(focusRow.kind));
  const focusKey = merged ? sheet.columns[0]?.key : sheet.columns[selection.focus.c]?.key;
  const reference = `${columnLetter(merged ? 0 : selection.focus.c)}${selection.focus.r + 1}`;
  const formula = focusKey ? focusRow?.formulas?.[focusKey] : undefined;
  const content = formula ?? rawCell(focusKey ? focusRow?.cells?.[focusKey] : undefined);
  const numbers = selectedNumbers(sheet, shown, selection);
  const outline = groups.length > 0 && sheet.rows.some((row) => row.group);

  function choose(r: number, c: number, extend: boolean) {
    setSelection((current) => ({ anchor: extend ? current.anchor : { r, c }, focus: { r, c } }));
  }

  function fold(next: ReadonlySet<string>) {
    setFolded(next);
    setSelection((current) => keepVisible(current, sheet.rows, next));
  }

  function toggle(group: string) {
    const next = new Set(folded);

    if (next.has(group)) next.delete(group);
    else next.add(group);
    fold(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    if (event.altKey) return;

    if ((event.key === "Enter" || event.key === " ") && focusRow?.kind === "section" && outline) {
      event.preventDefault();
      toggle(focusRow.id);

      return;
    }

    const target = nextCell(event, selection.focus, shown, sheet.columns.length);

    if (!target) return;

    event.preventDefault();
    movedByKey.current = true;
    choose(target.r, target.c, event.shiftKey);
  }

  function selectSheet(index: number) {
    if (index === sheetIndex) return;
    setActive(index);
    setSelection(START);
    setFolded(EMPTY);
    onSheetChange?.(index);
  }

  return (
    <div ref={ref} className={cn("nova-worksheet", classNames?.root, className)} {...props}>
      {showTitleBar ? <WorksheetTitleBar fileName={workbook.fileName} labels={copy} className={classNames?.titleBar} /> : null}
      <WorksheetFormulaBar reference={reference} content={content} labels={copy} className={classNames?.formulaBar} />
      <div
        ref={scrollRef}
        id={panelId}
        role="tabpanel"
        aria-labelledby={tabId(sheetIndex)}
        className={cn("nova-worksheet__scroll", classNames?.grid)}
      >
        <WorksheetGrid
          sheet={sheet}
          shown={shown}
          selection={selection}
          folded={folded}
          outline={outline}
          peaks={peaks}
          locale={locale}
          labels={copy}
          cellId={cellId}
          onChoose={choose}
          onSelectRange={setSelection}
          onToggle={toggle}
          onLevel={(level) => fold(level === 1 ? new Set(groups) : EMPTY)}
          onKeyDown={handleKeyDown}
          classNames={classNames}
        />
      </div>
      <WorksheetFooter
        sheets={workbook.sheets}
        active={sheetIndex}
        onSelect={selectSheet}
        panelId={panelId}
        tabId={tabId}
        numbers={numbers}
        labels={copy}
        locale={locale}
        classNames={classNames}
      />
    </div>
  );
});
