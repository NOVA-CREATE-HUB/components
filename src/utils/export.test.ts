import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportToCsv, type ExportColumn } from "./export";

interface Row {
  name: string | number | null;
}

const columns: ExportColumn<Row>[] = [
  { header: "Name", accessor: (r) => r.name },
];

const BOM = String.fromCharCode(0xfeff);

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

describe("exportToCsv", () => {
  let captured: Blob | undefined;

  beforeEach(() => {
    captured = undefined;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      captured = blob;

      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("keeps the download URL alive while the browser reads the file", () => {
    vi.useFakeTimers();
    exportToCsv([{ name: "Stored record" }], columns, "records");
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(59_999);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:test");
  });

  async function csvLines(rows: Row[], cols = columns): Promise<string[]> {
    exportToCsv(rows, cols, "out");
    const text = await readBlob(requiredBlob(captured));
    const body = text.startsWith(BOM) ? text.slice(BOM.length) : text;

    return body.split("\r\n");
  }

  it.each([
    ["=1+1", "'=1+1"],
    ["+233201234567", "'+233201234567"],
    ["-2+3", "'-2+3"],
    ["@SUM(A1)", "'@SUM(A1)"],
    ["\tcmd", "'\tcmd"],
  ])("prefixes a quote when a cell starts a formula: %j", async (input, expected) => {
    const [, line] = await csvLines([{ name: input }]);
    expect(line).toBe(expected);
  });

  it("neutralizes a formula and still quotes commas and double quotes", async () => {
    const [, line] = await csvLines([{ name: '=HYPERLINK("http://x","c")' }]);
    expect(line).toBe(`"'=HYPERLINK(""http://x"",""c"")"`);
  });

  it("neutralizes a header that starts a formula", async () => {
    const lines = await csvLines([{ name: "ok" }], [
      { header: "=evil()", accessor: (r) => r.name },
    ]);

    expect(lines[0]).toBe("'=evil()");
  });

  it("leaves numeric cells untouched, including negatives", async () => {
    const [, line] = await csvLines([{ name: -5 }]);
    expect(line).toBe("-5");
  });

  it("leaves ordinary text and mid-string symbols untouched", async () => {
    const lines = await csvLines([{ name: "Alice" }, { name: "a=b" }, { name: null }]);
    expect(lines.slice(1)).toEqual(["Alice", "a=b", ""]);
  });

  it("quotes a cell containing a carriage return", async () => {
    exportToCsv([{ name: "line1\rline2" }], columns, "out");
    const text = await readBlob(requiredBlob(captured));
    expect(text).toContain('"line1\rline2"');
  });
});

function requiredBlob(value: Blob | MediaSource | undefined): Blob {
  if (!(value instanceof Blob)) throw new Error("Expected an exported Blob.");

  return value;
}
