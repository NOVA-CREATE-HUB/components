import { describe, expect, it } from "vitest";
import { previewCell, previewWorkbook } from "./worksheet";

describe("record worksheet adapter", () => {
  it("preserves sheet order, sparse columns and text without guessing a heading", () => {
    const workbook = previewWorkbook("data.csv", [{ name: "Data", rows: [["001", ""], ["A", "12", "extra"]], totalRows: 2 }]);
    expect(workbook.fileName).toBe("data.csv");
    expect(workbook.sheets[0].columns).toHaveLength(3);
    expect(workbook.sheets[0].rows[0]).toMatchObject({ kind: "line", cells: { "column-0": "001", "column-1": "" } });
    expect(workbook.sheets[0].rows[1].cells?.["column-2"]).toBe("extra");
  });

  it("retains the existing 500-row preview bound", () => {
    const workbook = previewWorkbook("data.csv", [{ name: "Data", rows: Array.from({ length: 700 }, (_, index) => [String(index)]), totalRows: 700 }]);
    expect(workbook.sheets[0].rows).toHaveLength(500);
  });

  it("fills a sparse row's missing cell without shifting its later column", () => {
    const sparse: string[] = [];
    sparse[2] = "third";
    const workbook = previewWorkbook("data.csv", [{ name: "Data", rows: [sparse], totalRows: 1 }]);
    expect(workbook.sheets[0].rows[0].cells).toEqual({ "column-0": "", "column-1": "", "column-2": "third" });
  });

  it("retains native finite numbers while rendering other cells as text", () => {
    expect(previewCell(12.5)).toBe(12.5);
    expect(previewCell("001")).toBe("001");
    expect(previewCell(null)).toBe("");
    expect(previewCell(false)).toBe("false");
    expect(previewCell(Number.NaN)).toBe("NaN");
    expect(previewCell(Number.POSITIVE_INFINITY)).toBe("Infinity");
  });
});
