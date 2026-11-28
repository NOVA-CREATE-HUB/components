import type { RecordPreviewSheet } from "../../types/record-preview";
import type { Workbook, WorkbookCellValue } from "../../types/worksheet";
import type { CellValue } from "read-excel-file/browser";
import { MAX_PREVIEW_ROWS } from "./constants";

/** Converts the bounded preview rows without guessing headings or number types. */
export function previewWorkbook(fileName: string, sheets: readonly RecordPreviewSheet[]): Workbook {
  return {
    fileName,
    sheets: sheets.map((sheet) => {
      const rows = sheet.rows.slice(0, MAX_PREVIEW_ROWS);
      const columnCount = rows.reduce((count, row) => Math.max(count, row.length), 0);
      const columns = Array.from({ length: Math.max(1, columnCount) }, (_, index) => ({ key: `column-${index}` }));

      return {
        name: sheet.name,
        columns,
        rows: rows.map((row, index) => ({
          id: `row-${index}`,
          kind: "line",
          cells: Object.fromEntries(Array.from(row, (value, column) => [columns[column].key, value ?? ""])),
        })),
      };
    }),
  };
}

/** XLSX cell types are retained for the worksheet's selection and formula bar. */
export function previewCell(value: CellValue | null): WorkbookCellValue {
  if (value == null) return "";

  if (Number.isFinite(value)) return Number(value);

  return String(value);
}
