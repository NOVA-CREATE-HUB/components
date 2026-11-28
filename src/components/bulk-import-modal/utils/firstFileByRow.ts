/** The first file of each list, for callers that take one file per field. */
export function firstFileByRow(lists: Record<number, Record<string, File[]>>) {
  const firsts: Record<number, Record<string, File>> = {};

  for (const [row, fieldLists] of Object.entries(lists)) {
    for (const [fieldKey, list] of Object.entries(fieldLists)) {
      if (list.length === 0) continue;

      firsts[Number(row)] = { ...firsts[Number(row)], [fieldKey]: list[0] };
    }
  }

  return firsts;
}

export function rekeyFileLists(
  fileLists: Record<number, Record<string, File[]>>,
  rowCount: number,
  discarded: ReadonlySet<number>,
) {
  const sorted = Array.from(discarded).filter((row) => Number.isInteger(row) && row > 0 && row <= rowCount).sort((left, right) => left - right);
  const result: Record<number, Record<string, File[]>> = {};

  for (const [key, attached] of Object.entries(fileLists)) {
    const index = Number(key);

    if (index < 0 || index >= rowCount || discarded.has(index + 1) || Object.keys(attached).length === 0) continue;
    let lower = 0;
    let upper = sorted.length;

    while (lower < upper) {
      const middle = Math.floor((lower + upper) / 2);

      if (sorted[middle] <= index) lower = middle + 1;
      else upper = middle;
    }

    result[index - lower] = attached;
  }

  return result;
}
