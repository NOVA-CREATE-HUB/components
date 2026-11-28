import type {
  RecordPreviewContent,
  RecordPreviewItem,
} from "../../types/record-preview";
import { recordPreviewKind } from "./utils";
import { MAX_DOCUMENT_BYTES, MAX_PREVIEW_ROWS } from "./constants";
import { previewCell, previewWorkbook } from "./worksheet";

export { MAX_PREVIEW_ROWS } from "./constants";

async function wordText(file: Blob, signal: AbortSignal): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const decoder = new TextDecoder();

  for (let offset = 0; offset + 46 <= bytes.length; offset++) {
    if (offset % 65536 === 0) {
      signal.throwIfAborted();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }

    if (view.getUint32(offset, true) !== 0x02014b50) continue;
    const nameLength = view.getUint16(offset + 28, true);

    const name = decoder.decode(
      bytes.subarray(offset + 46, offset + 46 + nameLength),
    );

    if (name !== "word/document.xml") continue;
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const size = view.getUint32(offset + 20, true);
    const expanded = view.getUint32(offset + 24, true);
    const local = view.getUint32(offset + 42, true);

    if (flags & 1 || expanded > MAX_DOCUMENT_BYTES || local + 30 > bytes.length)
      throw new Error("Unreadable document");

    if (view.getUint32(local, true) !== 0x04034b50)
      throw new Error("Invalid document archive");

    const start =
      local +
      30 +
      view.getUint16(local + 26, true) +
      view.getUint16(local + 28, true);

    if (start + size > bytes.length)
      throw new Error("Invalid document archive");
    const packed = new Blob([bytes.slice(start, start + size)]);
    let xml: string;

    if (method === 0) xml = await packed.text();
    else if (method === 8) {
      const reader = packed
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"))
        .getReader();

      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let length = 0;

      try {
        for (;;) {
          signal.throwIfAborted();
          const result = await reader.read();

          if (result.done) break;
          length += result.value.length;

          if (length > MAX_DOCUMENT_BYTES)
            throw new Error("Document expands beyond preview limit");
          chunks.push(new Uint8Array(result.value));
        }

        xml = await new Blob(chunks).text();
      } finally {
        await reader.cancel();
      }
    } else throw new Error("Unsupported document compression");

    if (xml.length > MAX_DOCUMENT_BYTES)
      throw new Error("Document text exceeds preview limit");
    const document = new DOMParser().parseFromString(xml, "application/xml");

    if (document.querySelector("parsererror"))
      throw new Error("Invalid document text");
    const paragraphs = Array.from(document.getElementsByTagNameNS("*", "p"));

    return paragraphs
      .map((paragraph) =>
        Array.from(paragraph.getElementsByTagNameNS("*", "t"))
          .map((text) => text.textContent ?? "")
          .join(""),
      )
      .join("\n\n");
  }

  throw new Error("Document text missing");
}

export async function decodeRecordFile(
  file: Blob,
  item: RecordPreviewItem,
  signal: AbortSignal,
): Promise<RecordPreviewContent> {
  if (file.size > MAX_DOCUMENT_BYTES)
    throw new Error("Document exceeds local preview limit");
  signal.throwIfAborted();
  const kind = recordPreviewKind(item);

  if (kind === "word") return { text: await wordText(file, signal) };

  if (kind === "text") return { text: await file.text() };
  const extension = item.name.split(".").pop()?.toLowerCase();

  if (
    extension === "csv" ||
    extension === "tsv" ||
    item.mimeType === "text/csv" ||
    item.mimeType === "text/tab-separated-values"
  ) {
    const { default: Papa } = await import("papaparse");

    const parsed = Papa.parse<string[]>(await file.text(), {
      delimiter:
        extension === "tsv" || item.mimeType === "text/tab-separated-values"
          ? "\t"
          : ",",
      skipEmptyLines: true,
    });

    if (parsed.errors.length) throw new Error("Invalid delimited text");

    return {
      sheets: [
        {
          name: item.name,
          rows: parsed.data.slice(0, MAX_PREVIEW_ROWS),
          totalRows: parsed.data.length,
        },
      ],
    };
  }

  const { default: readWorkbook } = await import("read-excel-file/browser");
  const workbook = await readWorkbook(file);
  const sheets = [];

  const displayWorkbook = previewWorkbook(item.name, []);

  for (const sheet of workbook) {
    signal.throwIfAborted();
    sheets.push({
      name: sheet.sheet,
      totalRows: sheet.data.length,
      rows: sheet.data
        .slice(0, MAX_PREVIEW_ROWS)
        .map((row) => row.map((cell) => (cell == null ? "" : String(cell)))),
    });
    const displaySheet = previewWorkbook(item.name, [sheets[sheets.length - 1]]).sheets[0];
    const sourceRows = sheet.data.slice(0, MAX_PREVIEW_ROWS);
    displaySheet.rows = displaySheet.rows.map((row, index) => ({
      ...row,
      cells: Object.fromEntries(Array.from(sourceRows[index], (cell, column) => [displaySheet.columns[column].key, previewCell(cell)])),
    }));
    displayWorkbook.sheets.push(displaySheet);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  return { sheets, workbook: displayWorkbook };
}
