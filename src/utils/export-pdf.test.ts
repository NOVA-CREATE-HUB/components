import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportToPdf } from "./export";

describe("exportToPdf", () => {
  let blob: Blob | undefined;
  let filename: string;

  beforeEach(() => {
    blob = undefined;
    filename = "";
    URL.createObjectURL = vi.fn((value: Blob) => {
      blob = value;

      return "blob:export";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(window, "open").mockReturnValue(null);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      filename = this.download;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each(["00:05", "13:00"])("writes an Accra 24-hour generated time at %s", async (clock) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`2026-11-04T${clock}:00Z`));
    await exportToPdf([{ value: 1 }], [{ header: "Count", accessor: (row) => row.value }], "clock", { title: "Clock proof" });
    const text = await extractPdfText(blob);
    expect(text).toContain(`4 Nov 2026, ${clock}`);
    expect(text).not.toMatch(/\b(?:AM|PM)\b/);
  });

  it("downloads a real PDF even when the browser blocks popups", async () => {
    await exportToPdf([{ value: 12 }], [{ header: "Count", accessor: (row) => row.value }], "snapshot", {
      title: "Stored snapshot",
      recordCount: 1,
      generatedAt: "03 Nov 2026",
    });

    expect(window.open).not.toHaveBeenCalled();
    expect(filename).toBe("snapshot.pdf");
    expect(blob?.type).toBe("application/pdf");
    const text = await readPdf(blob);
    expect(text).toMatch(/^%PDF-/);
    const content = await extractPdfText(blob);
    expect(content).toContain("Stored snapshot");
    expect(content).toContain("Count");
    expect(content).toContain("12");
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it("writes untrusted markup as literal text and keeps the existing extension", async () => {
    const value = "<script>alert(1)</script>";
    await exportToPdf([value], [{ header: "<b>Header</b>", accessor: (row) => row }], "snapshot.pdf", {
      title: "<img src=x>",
      filters: "A & B",
    });

    expect(filename).toBe("snapshot.pdf");
    expect(document.querySelector("script[src=x], img[src=x]")).toBeNull();
    const text = await extractPdfText(blob);
    expect(text).toContain("<img src=x>");
    expect(text).toContain("<b>Header</b>");
    expect(text).toContain("<script>alert");
  });

  it("keeps report metadata separate from horizontally paginated columns", async () => {
    const columns = Array.from({ length: 12 }, (_, index) => ({
      header: `Column ${index}`,
      accessor: () => `Long cell content for column ${index}`,
    }));

    await exportToPdf([{}], columns, "wide", { title: "Wide report metadata" });

    const text = await extractPdfText(blob);
    expect(text.match(/Wide report metadata/g)).toHaveLength(1);
    expect(text).toContain("Column 11");
  });

  it("paginates long snapshots instead of truncating the final row", async () => {
    await exportToPdf(Array.from({ length: 150 }, (_, i) => `Record ${i}`), [{ header: "Record", accessor: (row) => row }], "long", { title: "Long report" });

    const text = await readPdf(blob);
    expect(text.match(/\/Type \/Page\b/g)?.length).toBeGreaterThan(1);
    expect(await extractPdfText(blob)).toContain("Record 149");
  });

  it("preserves Ghanaian names and currency symbols in metadata, headers and cells", async () => {
    await exportToPdf([{ name: "Kwamɛ Ɔwusu / ɛ / ɔ", amount: "GH₵ 1,200.00 / €5" }], [
      { header: "Person ɛ / ɔ", accessor: (row) => row.name },
      { header: "Amount ₵", accessor: (row) => row.amount },
    ], "unicode", { title: "Ghana ₵ / Ɔ / ɛ / ɔ", filters: "Currency: ₵ / €" });

    const text = await extractPdfText(blob);

    for (const expected of ["Ghana ₵ / Ɔ / ɛ / ɔ", "Currency: ₵ / €", "Person ɛ / ɔ", "Amount ₵", "Kwamɛ Ɔwusu / ɛ / ɔ", "GH₵ 1,200.00 / €5"]) {
      expect(text).toContain(expected);
    }
  });
});

async function extractPdfText(blob: Blob | undefined): Promise<string> {
  if (!blob) throw new Error("Expected PDF download");

  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => reader.result instanceof ArrayBuffer ? resolve(reader.result) : reject(new Error("Expected PDF bytes"));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });

  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({ data: new Uint8Array(buffer), useSystemFonts: false });

  try {
    const document = await task.promise;
    const pages: string[] = [];

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
    }

    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}

function readPdf(blob: Blob | undefined): Promise<string> {
  if (!blob) throw new Error("Expected PDF download");

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}
