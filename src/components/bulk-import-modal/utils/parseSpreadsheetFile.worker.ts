import { readSheet } from "read-excel-file/web-worker";
import { normalizeRows, filterEmptyRows, isLegacyXlsError, spreadsheetErrorSchema } from "./normalizeRows";
import type { ReadSpreadsheetRows, SpreadsheetWorkerMessage } from "./normalizeRows";
import { checkCancelled, processRows } from "./processRows";

export const readSpreadsheetRows: ReadSpreadsheetRows = async (file, onRows, signal) => {
  checkCancelled(signal);
  const rows = await readSheet(file);
  checkCancelled(signal);
  const total = rows.length;
  const batchSize = 4096;

  await processRows(Math.ceil(total / batchSize), (batch) => {
    const start = batch * batchSize;
    onRows(filterEmptyRows(normalizeRows(rows.slice(start, start + batchSize))), Math.min(total, start + batchSize), total);
  }, { signal, maxRowsPerSlice: 1 });
};

if (typeof self !== "undefined" && typeof document === "undefined" && new URL(self.location.href).searchParams.get("bulkImportWorker") === "1") {
  const send = (message: SpreadsheetWorkerMessage) => self.postMessage(message);

  self.onmessage = async (event: MessageEvent<File>) => {
    send({ type: "ready" });

    try {
      await readSpreadsheetRows(event.data, (rows, completed, total) => send({ type: "rows", rows, completed, total }));
      send({ type: "complete" });
    } catch (error) {
      const parsed = spreadsheetErrorSchema.safeParse(error);
      const legacyXls = (error instanceof Error && isLegacyXlsError(error)) || (parsed.success && isLegacyXlsError(parsed.data));
      send({ type: "error", message: "Failed to parse the uploaded file. The file must be a valid .xlsx file.", legacyXls });
    }
  };
}
