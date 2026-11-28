import { afterEach, describe, expect, it, vi } from "vitest";
import writeXlsxFile from "write-excel-file/browser";
import {
  BulkImportParseError,
  LEGACY_XLS_MESSAGE,
  isAcceptedSpreadsheetFile,
  normalizeRows,
  parseCsvText,
  parseSpreadsheetFile,
  parseSpreadsheetFileWithProgress,
} from "./parseSpreadsheetFile";
import { validateFieldValue } from "./validateFieldValue";
import type { SpreadsheetWorkerMessage } from "./normalizeRows";

class WorkerTransport {
  static current: WorkerTransport | undefined;
  onmessage: ((event: MessageEvent<SpreadsheetWorkerMessage>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  onmessageerror: (() => void) | null = null;
  terminated = false;
  file: File | null = null;

  constructor() {
    WorkerTransport.current = this;
  }

  postMessage(file: File) {
    this.file = file;
  }

  terminate() {
    this.terminated = true;
  }

  emit(message: SpreadsheetWorkerMessage) {
    this.onmessage?.(new MessageEvent("message", { data: message }));
  }
}

function pendingRead() {
  let resolveRead: ((buffer: ArrayBuffer) => void) | undefined;
  const promise = new Promise<ArrayBuffer>((resolve) => { resolveRead = resolve; });

  return { promise, finish(buffer: ArrayBuffer) {
    if (!resolveRead) throw new Error("The deferred read was not initialized.");
    resolveRead(buffer);
  } };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  WorkerTransport.current = undefined;
});

describe("normalizeRows", () => {
  it("writes a date cell as its UTC calendar date, whatever the local time zone", () => {
    // read-excel-file gives dates at 00:00 UTC; local getters would read this as
    // 14 January anywhere west of Greenwich.
    expect(normalizeRows([[new Date(Date.UTC(2024, 0, 15))]])).toEqual([["2024-01-15"]]);
  });

  it("keeps the time of a date-time cell", () => {
    expect(normalizeRows([[new Date(Date.UTC(2024, 0, 15, 14, 30))]])).toEqual([
      ["2024-01-15T14:30:00"],
    ]);
  });
});

describe("isAcceptedSpreadsheetFile", () => {
  it("accepts .xlsx and .csv", () => {
    expect(isAcceptedSpreadsheetFile("students.csv")).toBe(true);
    expect(isAcceptedSpreadsheetFile("students.xlsx")).toBe(true);
  });

  it("rejects legacy .xls and anything else", () => {
    expect(isAcceptedSpreadsheetFile("students.xls")).toBe(false);
    expect(isAcceptedSpreadsheetFile("students.pdf")).toBe(false);
  });
});

describe("parseCsvText", () => {
  it("parses single-column files without a delimiter", async () => {
    expect(await parseCsvText("Email\na@example.com\n")).toEqual([
      ["Email"],
      ["a@example.com"],
    ]);
  });

  it("handles quoted commas, escaped quotes, and multiline fields", async () => {
    expect(
      await parseCsvText(
        'Name,Note\n"Doe, Jane","She said ""hi"""\n"Multi","line one\nline two"\n',
      ),
    ).toEqual([
      ["Name", "Note"],
      ["Doe, Jane", 'She said "hi"'],
      ["Multi", "line one\nline two"],
    ]);
  });
});

describe("parseSpreadsheetFile", () => {
  it("allows a ready worker to finish after more than sixty seconds", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("Worker", WorkerTransport);
    const file = new File([new Uint8Array(300 * 1024)], "records.xlsx");
    const parsed = parseSpreadsheetFile(file);
    let settled = false;
    void parsed.then(() => { settled = true; }, () => { settled = true; });
    const worker = WorkerTransport.current;

    if (!worker) throw new Error("The parser did not create its worker.");
    worker.emit({ type: "ready" });
    await vi.advanceTimersByTimeAsync(61_000);
    expect(settled).toBe(false);
    worker.emit({ type: "rows", rows: [["Value"], ["one"]], completed: 2, total: 2 });
    worker.emit({ type: "complete" });

    await expect(parsed).resolves.toEqual({ fileName: "records.xlsx", rows: [["Value"], ["one"]] });
    expect(worker.terminated).toBe(true);
  });

  it("terminates a canceled ready worker and ignores its late messages", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("Worker", WorkerTransport);
    const controller = new AbortController();
    const onProgress = vi.fn();
    const parsed = parseSpreadsheetFileWithProgress(new File([new Uint8Array(300 * 1024)], "records.xlsx"), 1024 ** 3, controller.signal, onProgress);
    const worker = WorkerTransport.current;

    if (!worker) throw new Error("The parser did not create its worker.");
    worker.emit({ type: "ready" });
    const rejected = expect(parsed).rejects.toMatchObject({ name: "AbortError" });
    controller.abort();
    await rejected;
    worker.emit({ type: "rows", rows: [["late"]], completed: 1, total: 1 });
    worker.emit({ type: "complete" });
    expect(worker.terminated).toBe(true);
    expect(onProgress).not.toHaveBeenCalled();
  });

  it("preserves the legacy-format hint reported by a worker", async () => {
    vi.stubGlobal("Worker", WorkerTransport);
    const parsed = parseSpreadsheetFile(new File([new Uint8Array(300 * 1024)], "records.xlsx"));
    const worker = WorkerTransport.current;

    if (!worker) throw new Error("The parser did not create its worker.");
    const rejected = expect(parsed).rejects.toThrow(new BulkImportParseError(LEGACY_XLS_MESSAGE));
    worker.emit({ type: "ready" });
    worker.emit({ type: "error", message: "Failed to parse the uploaded file. The file must be a valid .xlsx file.", legacyXls: true });
    await rejected;
    expect(worker.terminated).toBe(true);
  });

  it("allows a browser read to finish after more than sixty seconds", async () => {
    const blob = await writeXlsxFile([["Value"], ["one"]]).toBlob();
    const file = new File([blob], "records.xlsx");
    const bytes = await file.arrayBuffer();
    const read = pendingRead();
    let started = false;
    Object.defineProperty(file, "arrayBuffer", { value: () => { started = true;

      return read.promise; } });
    vi.useFakeTimers();
    vi.stubGlobal("Worker", undefined);
    const parsed = parseSpreadsheetFile(file);
    let settled = false;
    void parsed.then(() => { settled = true; }, () => { settled = true; });
    await vi.waitFor(() => expect(started).toBe(true));
    await vi.advanceTimersByTimeAsync(61_000);
    expect(settled).toBe(false);
    read.finish(bytes);

    await expect(parsed).resolves.toEqual({ fileName: "records.xlsx", rows: [["Value"], ["one"]] });
  });

  it("cancels waiting for a browser read and ignores its later completion", async () => {
    const blob = await writeXlsxFile([["Value"], ["one"]]).toBlob();
    const file = new File([blob], "records.xlsx");
    const bytes = await file.arrayBuffer();
    const read = pendingRead();
    let started = false;
    Object.defineProperty(file, "arrayBuffer", { value: () => { started = true;

      return read.promise; } });
    vi.useFakeTimers();
    vi.stubGlobal("Worker", undefined);
    const controller = new AbortController();
    const onProgress = vi.fn();
    const parsed = parseSpreadsheetFileWithProgress(file, 1024 ** 3, controller.signal, onProgress);
    await vi.waitFor(() => expect(started).toBe(true));
    const rejected = expect(parsed).rejects.toMatchObject({ name: "AbortError" });
    controller.abort();
    await rejected;
    read.finish(bytes);
    await vi.advanceTimersByTimeAsync(100);
    expect(onProgress).not.toHaveBeenCalled();
  });

  it("parses csv content into rows", async () => {
    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    await expect(parseSpreadsheetFile(file)).resolves.toEqual({
      fileName: "students.csv",
      rows: [
        ["Email", "Full name"],
        ["a@example.com", "Ada Lovelace"],
      ],
    });
  });

  it("parses an .xlsx file into rows", async () => {
    const blob = await writeXlsxFile([
      ["Email", "Full name"],
      ["a@example.com", "Ada Lovelace"],
    ]).toBlob();

    const file = new File([blob], "students.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    await expect(parseSpreadsheetFile(file)).resolves.toEqual({
      fileName: "students.xlsx",
      rows: [
        ["Email", "Full name"],
        ["a@example.com", "Ada Lovelace"],
      ],
    });
  });

  it("reads .xlsx date cells as YYYY-MM-DD, the format a date field accepts", async () => {
    const blob = await writeXlsxFile([
      ["Full name", "Date of birth"],
      ["Ada Lovelace", { value: new Date(Date.UTC(2001, 3, 12)), format: "dd/mm/yyyy" }],
      ["Grace Hopper", { value: new Date(Date.UTC(1999, 0, 5)), format: "mm/dd/yyyy" }],
    ]).toBlob();

    const file = new File([blob], "students.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const { rows } = await parseSpreadsheetFile(file);

    // However the cell is displayed in Excel, the value is the date itself.
    expect(rows.slice(1).map((row) => row[1])).toEqual(["2001-04-12", "1999-01-05"]);

    const dateField = { key: "dob", label: "Date of birth", type: "date" } as const;
    expect(rows.slice(1).map((row) => validateFieldValue(dateField, row[1]))).toEqual([null, null]);
  });

  it("rejects legacy .xls with a re-save hint", async () => {
    const file = new File(["..."], "students.xls", {
      type: "application/vnd.ms-excel",
    });

    await expect(parseSpreadsheetFile(file)).rejects.toThrow(
      new BulkImportParseError(LEGACY_XLS_MESSAGE),
    );
  });

  it("keeps the re-save hint for legacy binary content named .xlsx", async () => {
    const bytes = new Uint8Array(16);
    bytes.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

    const file = new File([bytes], "students.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    await expect(parseSpreadsheetFile(file)).rejects.toThrow(
      new BulkImportParseError(LEGACY_XLS_MESSAGE),
    );
  });

  it("rejects unsupported file types", async () => {
    const file = new File(["{}"], "students.json", { type: "application/json" });

    await expect(parseSpreadsheetFile(file)).rejects.toThrow(BulkImportParseError);
  });

  it("rejects empty files", async () => {
    const file = new File(["\n\n"], "students.csv", { type: "text/csv" });

    await expect(parseSpreadsheetFile(file)).rejects.toThrow(
      new BulkImportParseError("The uploaded file is empty."),
    );
  });
});
