import { downloadBlob } from "./downloadBlob";
import { z } from "zod";
// Spreadsheet peers are optional and picked by the consuming app:
// - papaparse parses .csv on import, read-excel-file reads .xlsx
// - write-excel-file below writes .xlsx (all actively published to npm)
// Each loads on demand, so an app that never exports never bundles them.

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number | null | undefined;
}

export interface ExportMeta {
  title: string;
  recordCount?: number;
  filters?: string;
  generatedAt?: string;
}

function formatTimestamp(date: Date): string {
  return date.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Accra",
    hourCycle: "h23",
  });
}

export function formatFilenameTimestamp(date: Date): string {
  const parts = new Map(new Intl.DateTimeFormat("en-GB", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    timeZone: "Africa/Accra", hourCycle: "h23",
  }).formatToParts(date).map(({ type, value }) => [type, value]));

  return `${parts.get("year")}-${parts.get("month")}-${parts.get("day")}_${parts.get("hour")}${parts.get("minute")}`;
}

// A CSV cell starting with one of these is evaluated as a formula on open.
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

function neutralizeFormula(value: string): string {
  return FORMULA_TRIGGER.test(value) ? `'${value}` : value;
}

function escapeCsv(val: string): string {
  if (
    val.includes(",") ||
    val.includes('"') ||
    val.includes("\n") ||
    val.includes("\r")
  ) {
    return `"${val.replace(/"/g, '""')}"`;
  }

  return val;
}

function csvCell(val: string | number | null | undefined): string {
  if (val == null) return "";

  const text = z.string().safeParse(val);

  return escapeCsv(text.success ? neutralizeFormula(text.data) : String(val));
}

export function exportToCsv<T>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string,
) {
  const headerRow = columns.map((c) => csvCell(c.header)).join(",");

  const dataRows = data.map((row) =>
    columns.map((c) => csvCell(c.accessor(row))).join(","),
  );

  const csv = [headerRow, ...dataRows].join("\r\n");

  const blob = new Blob(["﻿" + csv], {
    type: "text/csv;charset=utf-8;bom",
  });

  downloadBlob(filename.endsWith(".csv") ? filename : `${filename}.csv`, blob);
}

// Spreadsheet numeric cells must be finite; non-finite results are blank.
const XLSX_VALUE = z.union([z.string(), z.number()]).nullish().catch("");

export async function exportToXlsx<T>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string,
) {
  const headerRow = columns.map((c) => c.header);

  const dataRows = data.map((row) =>
    columns.map((c) => XLSX_VALUE.parse(c.accessor(row)) ?? ""),
  );

  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: "Sheet1",
    columns: columns.map((c) => ({
      width: Math.max(c.header.length, 12),
    })),
  }).toFile(filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

export async function exportToPdf<T>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string,
  meta: ExportMeta,
) {
  const [{ jsPDF }, { autoTable }, { PDF_FONT_NORMAL, PDF_FONT_BOLD }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    import("./pdf-fonts"),
  ]);

  const pdf = new jsPDF({ orientation: columns.length > 5 ? "landscape" : "portrait", putOnlyUsedFonts: true });
  pdf.addFileToVFS("NotoSans-Regular.ttf", PDF_FONT_NORMAL);
  pdf.addFileToVFS("NotoSans-Bold.ttf", PDF_FONT_BOLD);
  pdf.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  pdf.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  pdf.setFont("NotoSans");
  const generatedAt = meta.generatedAt ?? formatTimestamp(new Date());
  const metadata = [meta.title];

  if (meta.recordCount != null) metadata.push(`Records: ${meta.recordCount}`);

  if (meta.filters) metadata.push(`Filters: ${meta.filters}`);
  metadata.push(`Generated: ${generatedAt}`);

  let tableStart = 12;
  autoTable(pdf, {
    body: metadata.map((line) => [line]),
    theme: "plain",
    styles: { font: "NotoSans", fontSize: 10, overflow: "linebreak", cellPadding: 2 },
    margin: 12,
    didDrawPage: ({ cursor }) => {
      tableStart = (cursor?.y ?? 12) + 4;
    },
  });

  // Keep metadata separate so horizontal table pagination cannot widen its heading.
  autoTable(pdf, {
    startY: tableStart,
    head: [columns.map((column) => column.header)],
    body: data.map((row) => columns.map((column) => {
      const value = column.accessor(row);

      return value == null ? "" : String(value);
    })),
    styles: { font: "NotoSans", fontSize: 9, overflow: "linebreak", cellPadding: 3 },
    margin: 12,
    horizontalPageBreak: true,
    horizontalPageBreakRepeat: 0,
  });

  downloadBlob(filename.endsWith(".pdf") ? filename : `${filename}.pdf`, pdf.output("blob"));
}
