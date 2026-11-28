import readXlsxFile from "read-excel-file/browser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportToXlsx } from "./export";

describe("exportToXlsx", () => {
  let captured: Blob | undefined;
  let filename: string;

  beforeEach(() => {
    captured = undefined;
    filename = "";
    URL.createObjectURL = vi.fn((blob: Blob) => {
      captured = blob;

      return "blob:workbook";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      filename = this.download;
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it("round-trips numbers as numbers and numeric identifiers as text", async () => {
    const rows = [0, -12, 3.75, "00123", "=1+1", null, undefined, "last"];

    await exportToXlsx(rows, [{ header: "Value", accessor: (value) => value }], "report");

    if (!captured) throw new Error("Expected workbook download");

    const values = await readXlsxFile(captured);
    expect(values[0]?.data).toEqual([["Value"], [0], [-12], [3.75], ["00123"], ["=1+1"], [null], [null], ["last"]]);
    expect(filename).toBe("report.xlsx");
  });

  it("leaves non-finite numeric values blank instead of corrupting the workbook", async () => {
    const rows = [NaN, Infinity, -Infinity, 0];

    await exportToXlsx(rows, [
      { header: "Value", accessor: (value) => value },
      { header: "Record", accessor: () => "kept" },
    ], "non-finite");

    if (!captured) throw new Error("Expected workbook download");

    const values = await readXlsxFile(captured);
    expect(values[0]?.data).toEqual([["Value", "Record"], [null, "kept"], [null, "kept"], [null, "kept"], [0, "kept"]]);
  });

  it("keeps the extension for an empty workbook", async () => {
    await exportToXlsx([], [{ header: "Value", accessor: () => "" }], "report.xlsx");
    expect(filename).toBe("report.xlsx");
  });
});
