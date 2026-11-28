import type {
  BulkImportField,
  SourceColumn,
  SourceColumnMapping,
} from "../../../types/bulk-import-modal";
import { processRows } from "./processRows";

export function buildSourceColumns(
  rows: string[][],
  headerRowIndex: number,
): SourceColumn[] {
  return buildAllSourceColumns(rows, headerRowIndex).filter(
    (column) => (rows[headerRowIndex]?.[column.index] ?? "").trim().length > 0,
  );
}

export function buildAllSourceColumns(
  rows: string[][],
  headerRowIndex: number,
): SourceColumn[] {
  const headerRow = rows[headerRowIndex] ?? [];

  return headerRow.map((label, index) => ({
    index,
    label: label.trim() || `Column ${index + 1}`,
  }));
}

export function createEmptySourceMapping(
  sourceColumns: SourceColumn[],
): SourceColumnMapping {
  return Object.fromEntries(
    sourceColumns.map((column) => [column.index, null]),
  );
}

export function autoMatchSourceColumns(
  fields: BulkImportField[],
  sourceColumns: SourceColumn[],
): SourceColumnMapping {
  const mapping = createEmptySourceMapping(sourceColumns);
  const usedFields = new Set<string>();

  for (const column of sourceColumns) {
    const normalizedLabel = column.label.trim().toLowerCase();

    const match = fields.find((field) => {
      // File fields are filled per row in the Validate step, never from a column.
      if (field.type === "file" || usedFields.has(field.key)) {
        return false;
      }

      const candidates = [
        field.label.trim().toLowerCase(),
        field.key.trim().toLowerCase(),
        ...(field.matchKeys ?? []).map((k) => k.trim().toLowerCase()),
      ];

      return candidates.includes(normalizedLabel);
    });

    if (match) {
      mapping[column.index] = match.key;
      usedFields.add(match.key);
    }
  }

  return mapping;
}

export function isRequiredMappingComplete(
  fields: BulkImportField[],
  sourceColumnMapping: SourceColumnMapping,
  excludedColumns: number[],
) {
  const excluded = new Set(excludedColumns);

  const mappedFields = new Set(
    Object.entries(sourceColumnMapping)
      .flatMap(([index, fieldKey]) => fieldKey && !excluded.has(Number(index)) ? [fieldKey] : []),
  );

  return fields
    .filter((field) => field.required && field.type !== "file")
    .every((field) => mappedFields.has(field.key));
}

export function mapRowsToRecords(
  rows: string[][],
  headerRowIndex: number,
  sourceColumnMapping: SourceColumnMapping,
  excludedColumns: number[],
): Record<string, string>[] {
  return mapRange(rows, headerRowIndex + 1, sourceColumnMapping, excludedColumns);
}

export function mapDataRows(
  dataRows: string[][],
  sourceColumnMapping: SourceColumnMapping,
  excludedColumns: number[],
): Record<string, string>[] {
  return mapRange(dataRows, 0, sourceColumnMapping, excludedColumns);
}

function mappingPlan(mapping: SourceColumnMapping, excludedColumns: number[]): [string, number][] {
  const excluded = new Set(excludedColumns);
  const columns = new Map<string, number>();

  for (const [sourceIndex, key] of Object.entries(mapping)) {
    if (key && !excluded.has(Number(sourceIndex))) columns.set(key, Number(sourceIndex));
  }

  return Array.from(columns);
}

function mapRow(row: string[], plan: [string, number][]): Record<string, string> | null {
  const record: Record<string, string> = {};
  let populated = false;

  for (const [key, index] of plan) {
    const value = (row[index] ?? "").trim();
    record[key] = value;

    if (value.length > 0) populated = true;
  }

  return populated ? record : null;
}

function sliceStart(length: number, offset: number): number {
  const integer = Number.isNaN(offset) ? 0 : Math.trunc(offset);

  return integer < 0 ? Math.max(length + integer, 0) : Math.min(integer, length);
}

function mapRange(
  rows: string[][],
  start: number,
  mapping: SourceColumnMapping,
  excludedColumns: number[],
): Record<string, string>[] {
  const plan = mappingPlan(mapping, excludedColumns);
  const result: Record<string, string>[] = [];

  for (let index = sliceStart(rows.length, start); index < rows.length; index++) {
    if (!(index in rows)) continue;
    const record = mapRow(rows[index], plan);

    if (record) result.push(record);
  }

  return result;
}

export async function mapRowsToRecordsChunked(
  rows: string[][],
  headerRowIndex: number,
  mapping: SourceColumnMapping,
  excludedColumns: number[],
  signal?: AbortSignal,
  onProgress?: (percentage: number) => void,
): Promise<Record<string, string>[]> {
  const start = sliceStart(rows.length, headerRowIndex + 1);
  const plan = mappingPlan(mapping, excludedColumns);
  const result: Record<string, string>[] = [];
  await processRows(Math.max(0, rows.length - start), (offset) => {
    const index = start + offset;

    if (!(index in rows)) return;
    const record = mapRow(rows[index], plan);

    if (record) result.push(record);
  }, { signal, onProgress });

  return result;
}

export function getMappedFieldKeys(
  sourceColumnMapping: SourceColumnMapping,
  excludedColumns: number[],
) {
  const excluded = new Set(excludedColumns);

  return Object.entries(sourceColumnMapping)
    .flatMap(([index, fieldKey]) => fieldKey && !excluded.has(Number(index)) ? [fieldKey] : []);
}
