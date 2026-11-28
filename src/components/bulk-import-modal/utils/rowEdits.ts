export type IndexedRowEdits = ReadonlyMap<number, Record<string, string>>;

export function indexRowEdits(
  dirtyCells: Record<string, string>,
): IndexedRowEdits {
  const indexed = new Map<number, Record<string, string>>();

  for (const [cellKey, value] of Object.entries(dirtyCells)) {
    const separator = cellKey.indexOf(":");
    const rowIndex = Number(cellKey.slice(0, separator)) - 1;

    if (separator < 1 || !Number.isInteger(rowIndex) || rowIndex < 0) continue;
    const fieldKey = cellKey.slice(separator + 1);
    const patch = indexed.get(rowIndex) ?? {};
    patch[fieldKey] = value;
    indexed.set(rowIndex, patch);
  }

  return indexed;
}

export function readEditedRow(
  row: Record<string, string>,
  rowIndex: number,
  edits: IndexedRowEdits,
): Record<string, string> {
  const patch = edits.get(rowIndex);

  return patch ? { ...row, ...patch } : row;
}

export function applyRowEdits(
  rows: Record<string, string>[],
  dirtyCells: Record<string, string>,
): Record<string, string>[] {
  let next = rows;

  for (const [index, patch] of indexRowEdits(dirtyCells)) {
    const row = rows[index];

    if (!row || Object.entries(patch).every(([key, value]) => row[key] === value)) continue;

    if (next === rows) next = rows.slice();
    next[index] = { ...row, ...patch };
  }

  return next;
}
