import { z } from "zod";
import { checkCancelled, processRows } from "./processRows";

// Excel date cells use UTC midnight. Local formatting can move them a day earlier.
function formatDateCell(value: Date): string {
  const iso = value.toISOString();

  return iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : iso.slice(0, 19);
}

function normalizeCellValue(value: string | number | boolean | Date | null | undefined): string {
  if (value === null || value === undefined) return "";

  if (value instanceof Date) return formatDateCell(value);

  return String(value).trim();
}

const spreadsheetRowsSchema = z.array(z.array(z.union([z.string(), z.number(), z.boolean(), z.date(), z.null(), z.undefined()])));

export const spreadsheetErrorSchema = z.object({ code: z.string().optional(), name: z.string().optional() });

export function isLegacyXlsError(error: Error | z.infer<typeof spreadsheetErrorSchema>): boolean {
  const parsed = spreadsheetErrorSchema.safeParse(error);
  const code = parsed.success ? parsed.data.code : undefined;
  const name = parsed.success ? parsed.data.name : undefined;
  const message = error instanceof Error ? error.message : "";

  return code === "XLS_FILE_NOT_SUPPORTED" || name === "XLS_FILE_NOT_SUPPORTED" || message.includes("XLS_FILE_NOT_SUPPORTED");
}

export function normalizeRows(rows: unknown[][]): string[][] {
  return spreadsheetRowsSchema.parse(rows).map((row) => row.map(normalizeCellValue));
}

export function filterEmptyRows(rows: string[][]): string[][] {
  return rows.filter((row) => row.some((cell) => cell.length > 0));
}

export async function normalizeRowsChunked(
  rows: unknown[][],
  signal?: AbortSignal,
  onProgress?: (percentage: number) => void,
): Promise<string[][]> {
  const normalized: string[][] = [];
  const batchSize = 4096;
  await processRows(Math.ceil(rows.length / batchSize), (batchIndex) => {
    const batch = filterEmptyRows(normalizeRows(rows.slice(batchIndex * batchSize, (batchIndex + 1) * batchSize)));

    for (const row of batch) normalized.push(row);
  }, { signal, onProgress, maxRowsPerSlice: 1 });
  checkCancelled(signal);

  return normalized;
}

export type SpreadsheetWorkerMessage =
  | { type: "ready" }
  | { type: "rows"; rows: string[][]; completed: number; total: number }
  | { type: "complete" }
  | { type: "error"; message: string; legacyXls?: boolean };

export type ReadSpreadsheetRows = (
  file: File,
  onRows: (rows: string[][], completed: number, total: number) => void,
  signal?: AbortSignal,
) => Promise<void>;
