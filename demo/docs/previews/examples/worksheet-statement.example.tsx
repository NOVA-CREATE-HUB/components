import { Worksheet, columnLetter, type Workbook, type WorkbookColumn, type WorkbookRow } from "@nova-create-hub/components";

interface Account {
  code: string;
  name: string;
  amount: number;
  comparative: number;
}

interface Line {
  label: string;
  accounts: Account[];
}

interface Group {
  heading: string;
  side: "assets" | "liabilities";
  lines: Line[];
}

/** A balance sheet as the finance backend might return it: groups of lines, each backed by ledger accounts. */
const POSITION: Group[] = [
  {
    heading: "Current assets",
    side: "assets",
    lines: [
      {
        label: "Cash and cash equivalents",
        accounts: [
          { code: "1010", name: "GCB operating account", amount: 4_812_340.55, comparative: 3_906_118.2 },
          { code: "1020", name: "Treasury bills (91-day)", amount: 2_500_000, comparative: 1_750_000 },
          { code: "1030", name: "Petty cash", amount: 12_450, comparative: 9_870.5 },
        ],
      },
      {
        label: "Receivables from exchange transactions",
        accounts: [
          { code: "1110", name: "Student fees receivable", amount: 1_284_600, comparative: 1_102_350 },
          { code: "1120", name: "Examination fees receivable", amount: 318_900, comparative: 287_400 },
        ],
      },
      {
        label: "Allowance for impairment of receivables",
        accounts: [{ code: "1190", name: "Expected credit loss allowance", amount: -96_345, comparative: -82_676.25 }],
      },
      {
        label: "Prepayments",
        accounts: [{ code: "1210", name: "Prepaid insurance and rent", amount: 145_220, comparative: 132_000 }],
      },
      {
        label: "Inventories",
        accounts: [{ code: "1310", name: "Stationery and examination materials", amount: 86_415.75, comparative: 74_980 }],
      },
    ],
  },
  {
    heading: "Non-current assets",
    side: "assets",
    lines: [
      {
        label: "Property, plant and equipment",
        accounts: [
          { code: "1510", name: "Land and buildings", amount: 18_450_000, comparative: 18_900_000 },
          { code: "1520", name: "Motor vehicles", amount: 1_236_800, comparative: 1_544_000 },
          { code: "1530", name: "Furniture and equipment", amount: 912_475.4, comparative: 1_008_220 },
        ],
      },
      {
        label: "Intangible assets",
        accounts: [{ code: "1610", name: "Examination management software", amount: 642_000, comparative: 802_500 }],
      },
      {
        label: "Long-term investments",
        accounts: [{ code: "1710", name: "Fixed deposits over one year", amount: 3_000_000, comparative: 2_000_000 }],
      },
    ],
  },
  {
    heading: "Current liabilities",
    side: "liabilities",
    lines: [
      {
        label: "Payables from exchange transactions",
        accounts: [
          { code: "2010", name: "Trade creditors", amount: 734_120.3, comparative: 812_440 },
          { code: "2020", name: "Withholding tax payable", amount: 48_210, comparative: 41_900 },
        ],
      },
      {
        label: "Fees received in advance",
        accounts: [{ code: "2110", name: "Tuition fees for the next academic year", amount: 2_118_000, comparative: 1_845_500 }],
      },
      {
        label: "Accrued expenses",
        accounts: [{ code: "2210", name: "Accrued utilities and audit fees", amount: 164_380, comparative: 151_220 }],
      },
    ],
  },
  {
    heading: "Non-current liabilities",
    side: "liabilities",
    lines: [
      {
        label: "Provision for staff end-of-service benefits",
        accounts: [{ code: "2510", name: "Gratuity provision", amount: 1_420_600, comparative: 1_268_900 }],
      },
    ],
  },
];

const AS_AT = "31 Dec 2025";

const PRIOR = "31 Dec 2024";

const STATEMENT_COLUMNS: WorkbookColumn[] = [
  { key: "label", width: 340 },
  { key: "current", width: 150, format: "accounting" },
  { key: "prior", width: 150, format: "accounting" },
];

const NOTE_COLUMNS: WorkbookColumn[] = [
  { key: "line", width: 260 },
  { key: "code", width: 80 },
  { key: "account", width: 280 },
  { key: "current", width: 140, format: "accounting" },
  { key: "prior", width: 140, format: "accounting" },
];

const total = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) * 100) / 100;

const lineAmount = (line: Line, key: "amount" | "comparative") => total(line.accounts.map((account) => account[key]));

/** `=SUM(B12:B16)` over one column, between two row numbers. */
function sum(column: number, first: number, last: number) {
  const letter = columnLetter(column);

  return `=SUM(${letter}${first}:${letter}${last})`;
}

/** The statement on one sheet, each subtotal carrying its SUM, and every line's accounts on a Notes sheet. */
function positionWorkbook(groups: Group[]): Workbook {
  const rows: WorkbookRow[] = [
    { id: "title", kind: "title", cells: { label: "NOVA CREATE HUB" } },
    { id: "subtitle", kind: "subtitle", cells: { label: "Statement of Financial Position" } },
    { id: "as-at", kind: "note", cells: { label: `As at ${AS_AT}. Amounts in Ghana cedis (GHS).` } },
    { id: "gap", kind: "spacer" },
    { id: "head", kind: "head", cells: { label: "In GHS", current: AS_AT, prior: PRIOR } },
  ];

  const subtotals: Record<Group["side"], { row: number; current: number; prior: number }[]> = { assets: [], liabilities: [] };

  groups.forEach((group, g) => {
    const section = `section-${g}`;
    rows.push({ id: section, kind: "section", cells: { label: group.heading } });
    const first = rows.length + 1;

    group.lines.forEach((line, l) => {
      rows.push({
        id: `${section}-line-${l}`,
        kind: "line",
        indent: 1,
        group: section,
        cells: { label: line.label, current: lineAmount(line, "amount"), prior: lineAmount(line, "comparative") },
      });
    });

    const last = rows.length;
    const current = total(group.lines.map((line) => lineAmount(line, "amount")));
    const prior = total(group.lines.map((line) => lineAmount(line, "comparative")));
    rows.push({
      id: `${section}-subtotal`,
      kind: "subtotal",
      group: section,
      cells: { label: `Total ${group.heading.toLowerCase()}`, current, prior },
      formulas: { current: sum(1, first, last), prior: sum(2, first, last) },
    });
    subtotals[group.side].push({ row: rows.length, current, prior });
  });

  const sideRow = (side: Group["side"], id: string, label: string) => {
    const parts = subtotals[side];
    rows.push({
      id,
      kind: "subtotal",
      cells: { label, current: total(parts.map((p) => p.current)), prior: total(parts.map((p) => p.prior)) },
      formulas: {
        current: `=${parts.map((p) => `B${p.row}`).join("+")}`,
        prior: `=${parts.map((p) => `C${p.row}`).join("+")}`,
      },
    });

    return rows.length;
  };

  rows.push({ id: "gap-2", kind: "spacer" });
  const assets = sideRow("assets", "total-assets", "Total assets");
  const liabilities = sideRow("liabilities", "total-liabilities", "Total liabilities");
  const net = (key: "current" | "prior") => total([Number(rows[assets - 1].cells?.[key]), -Number(rows[liabilities - 1].cells?.[key])]);
  rows.push({
    id: "net-assets",
    kind: "total",
    cells: { label: "Net assets", current: net("current"), prior: net("prior") },
    formulas: { current: `=B${assets}-B${liabilities}`, prior: `=C${assets}-C${liabilities}` },
  });

  const notes: WorkbookRow[] = [
    { id: "n-title", kind: "title", cells: { line: "Notes to the statement" } },
    { id: "n-as-at", kind: "note", cells: { line: `The ledger accounts behind each line, as at ${AS_AT}.` } },
    { id: "n-gap", kind: "spacer" },
    { id: "n-head", kind: "head", cells: { line: "Line", code: "Code", account: "Account", current: AS_AT, prior: PRIOR } },
  ];

  groups.forEach((group, g) =>
    group.lines.forEach((line, l) =>
      line.accounts.forEach((account, k) =>
        notes.push({
          id: `n-${g}-${l}-${k}`,
          kind: "detail",
          cells: {
            line: k === 0 ? line.label : "",
            code: account.code,
            account: account.name,
            current: account.amount,
            prior: account.comparative,
          },
        }),
      ),
    ),
  );

  return {
    fileName: "Statement of Financial Position 2025-12-31.xlsx",
    sheets: [
      { name: "Statement", columns: STATEMENT_COLUMNS, rows },
      { name: "Notes", columns: NOTE_COLUMNS, rows: notes },
    ],
  };
}

export const statementWorkbook = positionWorkbook(POSITION);

export function WorksheetStatementExample() {
  return <Worksheet workbook={statementWorkbook} />;
}
