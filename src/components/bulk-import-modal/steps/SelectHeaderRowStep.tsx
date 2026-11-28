import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import * as RadioGroup from "@radix-ui/react-radio-group";
import { useScaledRowHeight } from "../../../hooks/useTextScale";

interface SelectHeaderRowStepProps {
  rows: string[][];
  headerRowIndex: number | null;
  onSelectHeaderRow: (index: number) => void;
}

const ROW_HEIGHT = 44;

const PREVIEW_MAX = 20;

export function SelectHeaderRowStep({
  rows,
  headerRowIndex,
  onSelectHeaderRow,
}: SelectHeaderRowStepProps) {
  const previewRows = rows.slice(0, PREVIEW_MAX);
  const columnCount = Math.max(...previewRows.map((row) => row.length), 1);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Each row is pinned to this height below, so estimate and reality agree.
  const rowHeight = useScaledRowHeight(ROW_HEIGHT);

  const virtualizer = useVirtualizer({
    count: previewRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 5,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const hasVirtualRows = virtualRows.length > 0;

  const items = hasVirtualRows
    ? virtualRows
    : previewRows.map((_, i) => ({
        key: i,
        index: i,
        start: i * rowHeight,
        size: rowHeight,
      }));

  const totalHeight = hasVirtualRows
    ? virtualizer.getTotalSize()
    : previewRows.length * rowHeight;

  return (
    <div className="nova-bulk-import__step nova-bulk-import__step--header">
      <h3 className="nova-bulk-import__step-title">Select header row</h3>
      <p className="nova-bulk-import__step-note">
        Select the row that holds the column headers. The first {PREVIEW_MAX} rows are shown.
      </p>

      <div className="nova-bulk-import__table-wrap nova-bulk-import__table-wrap--header">
        <div
          ref={scrollRef}
          className="nova-bulk-import__virtual-scroll"
        >
          <div
            className="nova-bulk-import__validate-spacer-row"
            style={{ height: totalHeight }}
          >
            <RadioGroup.Root
              // "" rather than undefined: the group stays controlled before a row is chosen.
              value={headerRowIndex !== null ? String(headerRowIndex) : ""}
              onValueChange={(value) => onSelectHeaderRow(Number(value))}
            >
              {items.map((item) => {
                const rowIndex = item.index;
                const isSelected = headerRowIndex === rowIndex;
                const inputId = `nova-bulk-import-header-row-${rowIndex}`;

                return (
                  <div
                    key={item.key}
                    className={[
                      "nova-bulk-import__virtual-row",
                      isSelected
                        ? "nova-bulk-import__table-row--selected"
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{
                      transform: `translateY(${item.start}px)`,
                      height: `${item.size}px`,
                    }}
                    aria-selected={isSelected}
                    onClick={() => onSelectHeaderRow(rowIndex)}
                  >
                    <div className="nova-bulk-import__radio-cell">
                      <RadioGroup.Item
                        id={inputId}
                        value={String(rowIndex)}
                        className="nova-bulk-import__radio"
                        aria-label={`Select row ${rowIndex + 1} as header`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <RadioGroup.Indicator className="nova-bulk-import__radio-indicator" />
                      </RadioGroup.Item>
                    </div>
                    {Array.from({ length: columnCount }).map((_, columnIndex) => (
                      <div key={columnIndex} className="nova-bulk-import__virtual-cell">
                        {previewRows[rowIndex]?.[columnIndex] ?? ""}
                      </div>
                    ))}
                  </div>
                );
              })}
            </RadioGroup.Root>
          </div>
        </div>
      </div>
    </div>
  );
}
