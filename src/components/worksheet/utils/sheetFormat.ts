import type { WorkbookCellValue, WorkbookColumnFormat } from "../../../types/worksheet";

const formatters = new Map<string, Intl.NumberFormat>();

function figures(locale: string): Intl.NumberFormat {
  let formatter = formatters.get(locale);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(locale, formatter);
  }

  return formatter;
}

/** A figure the grid can format and sum: a finite number, never a numeric string. */
export function isFigure(value: WorkbookCellValue): value is number {
  return Number.isFinite(value);
}

/** Excel's column letters: 0 is A, 25 is Z, 26 is AA, 701 is ZZ, 702 is AAA. */
export function columnLetter(index: number): string {
  let n = index + 1;
  let letters = "";

  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }

  return letters;
}

/** A cell as the grid shows it. Accounting format puts a negative in brackets, as Excel does. */
export function displayCell(
  value: WorkbookCellValue,
  format: WorkbookColumnFormat = "text",
  locale = "en-GH",
): string {
  if (value == null || value === "") return "";

  if (!isFigure(value) || format === "text") return String(value);

  if (format === "accounting") {
    const text = figures(locale).format(Math.abs(value));

    return value < 0 ? `(${text})` : text;
  }

  return figures(locale).format(value);
}

/** A cell as the formula bar shows it: the raw number, with no grouping. */
export function rawCell(value: WorkbookCellValue): string {
  return value == null ? "" : String(value);
}
