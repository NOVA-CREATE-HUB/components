import type { WorksheetLabels } from "../../types/worksheet";

export const WORKSHEET = {
  readOnly: "Read only",
  ready: "Ready",
  average: "Average",
  count: "Count",
  sum: "Sum",
  showTotalsOnly: "Show totals only",
  showEveryLine: "Show every line",
  collapse: (section: string) => `Collapse ${section}`,
  expand: (section: string) => `Expand ${section}`,
  selectedCell: "Selected cell",
  cellContents: "Cell contents",
  sheets: "Sheets",
  grid: (sheet: string) => `${sheet} worksheet. Use the arrow keys to move between cells.`,
} satisfies WorksheetLabels;
