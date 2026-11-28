import { FileXlsIcon } from "@phosphor-icons/react/ssr";
import { useRef, type KeyboardEvent } from "react";
import type { WorkbookSheet, WorksheetClassNames, WorksheetLabels } from "../../types/worksheet";
import { cn } from "../../utils/cn";
import { Badge } from "../badge/Badge";
import { catalogValue } from "../../utils/catalogValue";
import { displayCell } from "./utils/sheetFormat";

interface TitleBarProps {
  fileName: string;
  labels: WorksheetLabels;
  className?: string;
}

/** Excel's title bar: the workbook's name, read only. */
export function WorksheetTitleBar({ fileName, labels, className }: TitleBarProps) {
  return (
    <div className={cn("nova-worksheet__title-bar", className)}>
      <FileXlsIcon size={18} aria-hidden className="nova-worksheet__title-icon" />
      <span className="nova-worksheet__file-name">{fileName}</span>
      <Badge variant="neutral">{labels.readOnly}</Badge>
    </div>
  );
}

interface FormulaBarProps {
  reference: string;
  content: string;
  labels: WorksheetLabels;
  className?: string;
}

/** The name box and the formula bar, for the active cell. The grid announces the cell, so these stay quiet. */
export function WorksheetFormulaBar({ reference, content, labels, className }: FormulaBarProps) {
  return (
    <div className={cn("nova-worksheet__formula-bar", className)}>
      <output aria-label={labels.selectedCell} aria-live="off" className="nova-worksheet__name-box">
        {reference}
      </output>
      <span aria-hidden className="nova-worksheet__fx">
        fx
      </span>
      <output aria-label={labels.cellContents} aria-live="off" className="nova-worksheet__formula">
        {content}
      </output>
    </div>
  );
}

interface StatusProps {
  numbers: readonly number[];
  labels: WorksheetLabels;
  locale: string;
}

/** Sum, average and count of the numbers selected, as Excel's status bar shows them. */
function SelectionStatus({ numbers, labels, locale }: StatusProps) {
  if (numbers.length < 2) return <span>{labels.ready}</span>;

  const sum = numbers.reduce((total, value) => total + value, 0);

  return (
    <>
      <span>
        {labels.average}: {displayCell(sum / numbers.length, "accounting", locale)}
        <span className="nova-worksheet__sr-only">, </span>
      </span>
      <span>
        {labels.count}: {numbers.length}
        <span className="nova-worksheet__sr-only">, </span>
      </span>
      <span>
        {labels.sum}: {displayCell(sum, "accounting", locale)}
      </span>
    </>
  );
}

interface FooterProps {
  sheets: readonly WorkbookSheet[];
  active: number;
  onSelect: (index: number) => void;
  panelId: string;
  tabId: (index: number) => string;
  numbers: readonly number[];
  labels: WorksheetLabels;
  locale: string;
  classNames?: WorksheetClassNames;
}

/** Sheet tabs on the left, the status bar on the right. Arrow keys, Home and End move between tabs. */
export function WorksheetFooter({ sheets, active, onSelect, panelId, tabId, numbers, labels, locale, classNames }: FooterProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = sheets.length - 1;

    const moves = {
      ArrowLeft: active <= 0 ? last : active - 1,
      ArrowRight: active >= last ? 0 : active + 1,
      Home: 0,
      End: last,
    };

    const next = catalogValue(moves, event.key);

    if (next === undefined) return;

    event.preventDefault();
    onSelect(next);
    listRef.current?.querySelectorAll<HTMLButtonElement>("[role='tab']")[next]?.focus();
  }

  return (
    <div className={cn("nova-worksheet__footer", classNames?.footer)}>
      <div ref={listRef} role="tablist" aria-label={labels.sheets} className="nova-worksheet__tabs" onKeyDown={handleKeyDown}>
        {sheets.map((sheet, index) => (
          <button
            key={`${index}-${sheet.name}`}
            id={tabId(index)}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-controls={panelId}
            tabIndex={index === active ? 0 : -1}
            onClick={() => onSelect(index)}
            className={cn("nova-worksheet__tab", index === active && "nova-worksheet__tab--active", classNames?.tab)}
          >
            {sheet.name}
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true" className={cn("nova-worksheet__status", classNames?.status)}>
        <SelectionStatus numbers={numbers} labels={labels} locale={locale} />
      </div>
    </div>
  );
}
