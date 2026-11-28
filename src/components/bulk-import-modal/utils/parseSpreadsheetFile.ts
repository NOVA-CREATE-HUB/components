// Spreadsheet parsing peers, picked by the consuming app:
// - papaparse for .csv (no runtime dependencies, RFC 4180 compliant)
// - read-excel-file for .xlsx (browser entry point, actively published)
// Both load on demand, so an app that never parses a file never bundles them.
import { z } from "zod";
import type { ParsedSpreadsheet } from "../../../types/bulk-import-modal";
import { ACCEPTED_EXTENSIONS } from "../constants";
import { isLegacyXlsError, normalizeRowsChunked, spreadsheetErrorSchema } from "./normalizeRows";
import type { ReadSpreadsheetRows, SpreadsheetWorkerMessage } from "./normalizeRows";
import { checkCancelled } from "./processRows";
import spreadsheetWorkerUrl from "./parseSpreadsheetFile.worker.ts?worker&url&no-inline";

export { filterEmptyRows, normalizeRows } from "./normalizeRows";

export class BulkImportParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BulkImportParseError";
  }
}

export const UNSUPPORTED_FILE_TYPE_MESSAGE =
  "Unsupported file type. Upload a .xlsx or .csv file.";

export const LEGACY_XLS_MESSAGE =
  "Legacy .xls files are not supported. Re-save the file as .xlsx and upload it again.";

function getExtension(fileName: string) {
  const dotIndex = fileName.lastIndexOf(".");

  return dotIndex === -1 ? "" : fileName.slice(dotIndex).toLowerCase();
}

function isCsvFile(fileName: string) {
  return getExtension(fileName) === ".csv";
}

function isLegacyXlsFile(fileName: string) {
  return getExtension(fileName) === ".xls";
}

export function isAcceptedSpreadsheetFile(fileName: string) {
  const extension = getExtension(fileName);

  return ACCEPTED_EXTENSIONS.some((accepted) => accepted === extension);
}

export function isCsv(fileName: string) {
  return isCsvFile(fileName);
}

export async function parseCsvText(text: string): Promise<string[][]> {
  if (text.trim().length === 0) {
    return [];
  }

  const { default: Papa } = await import("papaparse");

  const result = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
  });

  // "UndetectableDelimiter" is Papa guessing "," on delimiter-free input
  // (single-column files, blank files). It is not a parse failure.
  const fatal = result.errors.filter(
    (error) => error.code !== "UndetectableDelimiter",
  );

  if (fatal.length > 0) {
    throw new BulkImportParseError(fatal[0].message);
  }

  return result.data;
}

export async function parseSpreadsheetFile(
  file: File,
  maxFileSizeBytes = 5 * 1024 * 1024,
): Promise<ParsedSpreadsheet> {
  return parseSpreadsheetFileWithProgress(file, maxFileSizeBytes);
}

class WorkerUnavailableError extends Error {}

const parserModuleSchema = z.object({
  readSpreadsheetRows: z.custom<ReadSpreadsheetRows>((value) => z.function().safeParse(value).success),
});

function waitForRead<T>(read: Promise<T>, signal?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const finish = () => {
      settled = true;
      signal?.removeEventListener("abort", abort);
    };

    const abort = () => {
      if (settled) return;
      finish();
      reject(signal?.reason ?? new DOMException("The operation was aborted.", "AbortError"));
    };

    signal?.addEventListener("abort", abort, { once: true });

    if (signal?.aborted) abort();

    read.then((value) => {
      if (settled) return;
      finish();
      resolve(value);
    }, (error) => {
      if (settled) return;
      finish();
      reject(error);
    });
  });
}

function readInWorker(file: File, signal?: AbortSignal, onProgress?: (percentage: number) => void): Promise<string[][]> {
  return new Promise((resolve, reject) => {
    let worker: Worker;

    try {
      const separator = spreadsheetWorkerUrl.includes("?") ? "&" : "?";
      worker = new Worker(`${spreadsheetWorkerUrl}${separator}bulkImportWorker=1`, { type: "module" });
    } catch {
      reject(new WorkerUnavailableError());

      return;
    }

    const rows: string[][] = [];
    let settled = false;
    let lastProgress = -1;

    const finish = () => {
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
    };

    const abort = () => {
      if (settled) return;
      finish();
      reject(signal?.reason ?? new DOMException("The operation was aborted.", "AbortError"));
    };

    worker.onmessage = (event: MessageEvent<SpreadsheetWorkerMessage>) => {
      if (settled) return;
      const message = event.data;

      if (message.type === "ready") {
        clearTimeout(timer);
      } else if (message.type === "error") {
        finish();
        reject(new BulkImportParseError(message.legacyXls ? LEGACY_XLS_MESSAGE : message.message));
      } else if (message.type === "complete") {
        finish();
        resolve(rows);
      } else {
        for (const row of message.rows) rows.push(row);
        const percentage = Math.round(message.completed / message.total * 100);

        if (percentage !== lastProgress) {
          lastProgress = percentage;
          onProgress?.(percentage);
        }
      }
    };

    worker.onerror = (event) => {
      event.preventDefault();

      if (settled) return;
      finish();
      reject(new WorkerUnavailableError());
    };

    worker.onmessageerror = () => {
      if (settled) return;
      finish();
      reject(new WorkerUnavailableError());
    };

    signal?.addEventListener("abort", abort, { once: true });

    const timer = setTimeout(() => {
      if (settled) return;
      finish();
      reject(new WorkerUnavailableError());
    }, 15_000);

    if (signal?.aborted) {
      abort();

      return;
    }

    try {
      worker.postMessage(file);
    } catch {
      finish();
      reject(new WorkerUnavailableError());
    }
  });
}

async function readWithBundledParser(file: File, signal?: AbortSignal, onProgress?: (percentage: number) => void): Promise<string[][]> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const startup = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new WorkerUnavailableError()), 15_000);
  });

  let parser: z.infer<typeof parserModuleSchema>;

  try {
    const module = await waitForRead(Promise.race([
      import(/* webpackIgnore: true */ /* @vite-ignore */ spreadsheetWorkerUrl), startup,
    ]), signal);

    parser = parserModuleSchema.parse(module);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }

  checkCancelled(signal);
  const rows: string[][] = [];
  let lastProgress = -1;

  await waitForRead(parser.readSpreadsheetRows(file, (batch, completed, total) => {
    checkCancelled(signal);

    for (const row of batch) rows.push(row);
    const percentage = Math.round(completed / total * 100);

    if (percentage !== lastProgress) {
      lastProgress = percentage;
      onProgress?.(percentage);
    }
  }, signal), signal);

  return rows;
}

export async function parseSpreadsheetFileWithProgress(
  file: File,
  maxFileSizeBytes: number,
  signal?: AbortSignal,
  onProgress?: (percentage: number) => void,
): Promise<ParsedSpreadsheet> {
  checkCancelled(signal);

  if (isLegacyXlsFile(file.name)) {
    throw new BulkImportParseError(LEGACY_XLS_MESSAGE);
  }

  if (!isAcceptedSpreadsheetFile(file.name)) {
    throw new BulkImportParseError(UNSUPPORTED_FILE_TYPE_MESSAGE);
  }

  if (file.size > maxFileSizeBytes) {
    throw new BulkImportParseError(
      `File is too large. Maximum size is ${Math.round(maxFileSizeBytes / (1024 * 1024))} MB.`,
    );
  }

  if (isCsvFile(file.name)) {
    const text = await file.text();
    checkCancelled(signal);
    const rawRows = await parseCsvText(text);
    checkCancelled(signal);
    const rows = await normalizeRowsChunked(rawRows, signal, onProgress);

    if (rows.length === 0) {
      throw new BulkImportParseError("The uploaded file is empty.");
    }

    return {
      rows,
      fileName: file.name,
    };
  }

  let useBundledParser = file.size >= 256 * 1024;

  if (typeof Worker !== "undefined") {
    try {
      const rows = await readInWorker(file, signal, onProgress);
      checkCancelled(signal);

      if (rows.length === 0) throw new BulkImportParseError("The uploaded file is empty.");

      return { rows, fileName: file.name };
    } catch (error) {
      checkCancelled(signal);

      if (!(error instanceof WorkerUnavailableError)) throw error;
      useBundledParser = true;
    }
  }

  const legacyParser = useBundledParser ? null : await import("read-excel-file/browser");
  let rows: string[][];

  try {
    if (legacyParser) {
      const rawRows = await waitForRead(legacyParser.readSheet(file), signal);

      if (rawRows.length === 0) throw new BulkImportParseError("The uploaded file is empty.");
      rows = await normalizeRowsChunked(rawRows, signal, onProgress);
    } else {
      rows = await readWithBundledParser(file, signal, onProgress);
    }
  } catch (error) {
    checkCancelled(signal);

    if (error instanceof BulkImportParseError) {
      throw error;
    }

    const parsedError = spreadsheetErrorSchema.safeParse(error);

    if ((error instanceof Error && isLegacyXlsError(error)) || (parsedError.success && isLegacyXlsError(parsedError.data))) {
      throw new BulkImportParseError(LEGACY_XLS_MESSAGE);
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      throw new BulkImportParseError(UNSUPPORTED_FILE_TYPE_MESSAGE);
    }

    throw new BulkImportParseError(
      "Failed to parse the uploaded file. The file must be a valid .xlsx file.",
    );
  }

  checkCancelled(signal);

  if (rows.length === 0) {
    throw new BulkImportParseError("The uploaded file is empty.");
  }

  return {
    rows,
    fileName: file.name,
  };
}
