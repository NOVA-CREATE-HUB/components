import type { BulkImportField, BulkImportValidationError } from "../../../types/bulk-import-modal";
import { prepareFieldValidator, validateFieldValue } from "./validateFieldValue";
import { checkCancelled, processRows } from "./processRows";

export interface ValidateRowsChunkedOptions {
  rows: Record<string, string>[];
  fields: BulkImportField[];
  signal?: AbortSignal;
  onProgress?: (pct: number) => void;
  getRow?: (row: Record<string, string>, rowIndex: number) => Record<string, string>;
  chunk_size?: number;
}

interface ValidationPassOptions extends ValidateRowsChunkedOptions {
  changedRows?: Iterable<number>;
  discardedRows?: ReadonlySet<number>;
  getRowIsPure?: boolean;
}

interface Overlay<K, V> {
  base: ReadonlyMap<K, V>;
  changes: Map<K, V | undefined>;
}

interface UniqueIndex {
  owners: Overlay<string, number>;
  groups: Overlay<string, ReadonlySet<number>>;
}

interface ValidationState {
  rows: Record<string, string>[];
  fields: BulkImportField[];
  getRow: ValidationPassOptions["getRow"];
  discarded: ReadonlySet<number>;
  unique: Map<string, UniqueIndex>;
  issues: Overlay<number, BulkImportValidationError[]>;
}

interface ValidationFieldSnapshot extends BulkImportField {
  patternSource?: string;
  patternFlags?: string;
}

interface ValidationFieldOwner {
  input: BulkImportField[];
  fields: BulkImportField[];
  snapshot: ValidationFieldSnapshot[];
  active: number;
  invalidated: boolean;
  replacement?: ValidationFieldOwner;
}

export class BulkImportValidationFailure extends Error {
  readonly issue: BulkImportValidationError;

  constructor(entry: BulkImportValidationError) {
    super(entry.message);
    this.name = "BulkImportValidationFailure";
    this.issue = entry;
  }
}

const initialStates = new WeakMap<Record<string, string>[], ValidationState>();

const fieldSchemas = new WeakMap<BulkImportField[], ValidationFieldOwner>();

const EMPTY_DISCARDED: ReadonlySet<number> = new Set();

function readOverlay<K, V>(overlay: Overlay<K, V>, key: K): V | undefined {
  return overlay.changes.has(key) ? overlay.changes.get(key) : overlay.base.get(key);
}

function forkOverlay<K, V>(overlay: Overlay<K, V>): Overlay<K, V> {
  return { base: overlay.base, changes: new Map(overlay.changes) };
}

export function sameValidationFields(previous: ValidationFieldSnapshot[], current: BulkImportField[]): boolean {
  return previous.length === current.length && previous.every((field, index) => {
    const next = current[index];

    return field.key === next.key && field.label === next.label &&
      field.required === next.required && field.type === next.type &&
      field.trim === next.trim && field.unique === next.unique &&
      Object.is(field.min, next.min) && Object.is(field.max, next.max) &&
      Object.is(field.minLength, next.minLength) && Object.is(field.maxLength, next.maxLength) &&
      field.patternMessage === next.patternMessage &&
      (field.pattern instanceof RegExp
        ? next.pattern instanceof RegExp && field.patternSource === next.pattern.source && field.patternFlags === next.pattern.flags
        : field.pattern === next.pattern) &&
      field.validate === next.validate && field.optionsIgnoreCase === next.optionsIgnoreCase &&
      field.optionsMessage === next.optionsMessage &&
      field.description === next.description && field.example === next.example &&
      field.accept === next.accept && field.maxFileSizeBytes === next.maxFileSizeBytes && field.multiple === next.multiple &&
      field.matchKeys?.length === next.matchKeys?.length &&
      (field.matchKeys?.every((value, matchIndex) => value === next.matchKeys?.[matchIndex]) ?? true) &&
      field.options?.length === next.options?.length &&
      (field.options?.every((value, optionIndex) => value === next.options?.[optionIndex]) ?? true);
  });
}

export function snapshotValidationFields(fields: BulkImportField[]): ValidationFieldSnapshot[] {
  return fields.map((field) => ({
    ...field, options: field.options?.slice(), matchKeys: field.matchKeys?.slice(),
    patternSource: field.pattern instanceof RegExp ? field.pattern.source : undefined,
    patternFlags: field.pattern instanceof RegExp ? field.pattern.flags : undefined,
  }));
}

export function createValidationFields(input: BulkImportField[], previous?: BulkImportField[]): BulkImportField[] {
  const fields = input.slice();
  const owner: ValidationFieldOwner = { input, fields, snapshot: snapshotValidationFields(input), active: 0, invalidated: false };
  fieldSchemas.set(fields, owner);
  const previousOwner = previous && fieldSchemas.get(previous);

  if (previousOwner) previousOwner.replacement = owner;

  return fields;
}

export function resolveValidationFields(fields: BulkImportField[], input?: BulkImportField[]): BulkImportField[] | null {
  let owner = fieldSchemas.get(fields);

  if (!owner) return null;

  while (owner.replacement) owner = owner.replacement;

  if (input && input !== owner.input && !sameValidationFields(owner.snapshot, input)) {
    return createValidationFields(input, owner.fields);
  }

  if (input) owner.input = input;

  if (owner.active === 0 && (owner.invalidated || !sameValidationFields(owner.snapshot, owner.input))) {
    return createValidationFields(owner.input, owner.fields);
  }

  return owner.fields;
}

export function beginValidationFieldScope(fields: BulkImportField[]): () => void {
  const owner = fieldSchemas.get(fields);

  if (!owner || owner.replacement) return () => {};

  if (owner.active === 0 && !sameValidationFields(owner.snapshot, owner.input)) owner.invalidated = true;
  owner.active++;
  let finished = false;

  return () => {
    if (finished) return;
    finished = true;
    owner.active--;

    if (owner.active !== 0 || owner.invalidated || owner.replacement || fieldSchemas.get(fields) !== owner) return;
    owner.snapshot = snapshotValidationFields(owner.input);

    if (fields.length !== owner.input.length || fields.some((field, index) => field !== owner.input[index])) {
      fields.splice(0, fields.length, ...owner.input);
    }
  };
}

function readRow(state: ValidationState, index: number): Record<string, string> {
  const row = state.rows[index];

  return state.getRow ? state.getRow(row, index) : row;
}

function issue(field: BulkImportField, rowIndex: number, message: string): BulkImportValidationError {
  return { row: rowIndex + 1, fieldKey: field.key, fieldLabel: field.label, message, severity: "error" };
}

function collectIssues(state: ValidationState): BulkImportValidationError[] {
  const rows: [number, BulkImportValidationError[]][] = [];

  for (const entry of state.issues.base) {
    if (!state.issues.changes.has(entry[0])) rows.push(entry);
  }

  for (const [index, issues] of state.issues.changes) {
    if (issues?.length) rows.push([index, issues]);
  }

  rows.sort((left, right) => left[0] - right[0]);
  const result: BulkImportValidationError[] = [];

  for (const [, issues] of rows) {
    for (const entry of issues) result.push(entry);
  }

  return result;
}

function snapshotState(state: ValidationState): ValidationState {
  return {
    ...state,
    fields: snapshotValidationFields(state.fields),
    discarded: new Set(state.discarded),
  };
}

class RowValidationSession {
  private state: ValidationState | null = null;
  private generation = 0;

  reset(): void {
    this.generation++;
    this.state = null;
  }

  async validate(options: ValidationPassOptions): Promise<BulkImportValidationError[]> {
    const generation = ++this.generation;
    const { rows, fields, signal } = options;
    checkCancelled(signal);
    const previous = this.state ?? (options.changedRows === undefined ? null : initialStates.get(rows) ?? null);
    const hasExternalRules = fields.some((field) => field.validate || field.pattern instanceof RegExp) || Boolean(options.getRow && !options.getRowIsPure);
    const duplicateKeys = new Set(fields.map((field) => field.key)).size !== fields.length;

    const incremental = previous && options.changedRows !== undefined &&
      previous.rows.length === rows.length && sameValidationFields(previous.fields, fields) &&
      !hasExternalRules && !duplicateKeys;

    const next = incremental ? await this.update(previous, options) : await this.full(options);
    checkCancelled(signal);

    if (generation !== this.generation) {
      throw new DOMException("The operation was aborted.", "AbortError");
    }

    const snapshot = snapshotState(next);
    this.state = snapshot;

    if (!options.getRow && snapshot.discarded.size === 0) initialStates.set(rows, snapshot);

    return collectIssues(snapshot);
  }

  private async full(options: ValidationPassOptions): Promise<ValidationState> {
    const { rows, fields, getRow, signal, onProgress } = options;
    const liveFields = fieldSchemas.get(fields)?.input ?? fields;
    const discarded = options.discardedRows ?? EMPTY_DISCARDED;
    const unique = new Map<string, UniqueIndex>();
    const owners = new Map<string, Map<string, number>>();
    const groups = new Map<string, Map<string, Set<number>>>();
    const rowIssues = new Map<number, BulkImportValidationError[]>();

    for (const field of liveFields) {
      if (!field.unique || unique.has(field.key)) continue;
      const fieldOwners = new Map<string, number>();
      const fieldGroups = new Map<string, Set<number>>();
      owners.set(field.key, fieldOwners);
      groups.set(field.key, fieldGroups);
      unique.set(field.key, {
        owners: { base: fieldOwners, changes: new Map() },
        groups: { base: fieldGroups, changes: new Map() },
      });
    }

    const preserveLiveRules = liveFields.some((field) => field.validate || field.pattern instanceof RegExp) || Boolean(getRow && !options.getRowIsPure);

    const validators = preserveLiveRules ? [] : liveFields.map(prepareFieldValidator);
    let finishFieldScope: (() => void) | undefined;

    await processRows(rows.length, (index) => {
      if (discarded.has(index + 1)) return;
      const row = getRow ? getRow(rows[index], index) : rows[index];
      const issues: BulkImportValidationError[] = [];

      for (let fieldIndex = 0; fieldIndex < liveFields.length; fieldIndex++) {
        const field = liveFields[fieldIndex];
        const value = row[field.key] ?? "";
        let message: string | null;

        try {
          message = preserveLiveRules ? validateFieldValue(field, value) : validators[fieldIndex](value);
        } catch (error) {
          throw new BulkImportValidationFailure(issue(field, index, error instanceof Error ? error.message || error.name : String(error) || "Error"));
        }

        if (message) issues.push(issue(field, index, message));

        if (!field.unique || !value) continue;
        const fieldOwners = owners.get(field.key)!;
        const first = fieldOwners.get(value);

        if (first === undefined) {
          fieldOwners.set(value, index);
        } else {
          const fieldGroups = groups.get(field.key)!;
          const group = fieldGroups.get(value) ?? new Set([first]);
          group.add(index);
          fieldGroups.set(value, group);
          issues.push(issue(field, index, `Duplicate ${field.label}: ${value}`));
        }
      }

      if (issues.length) rowIssues.set(index, issues);
    }, {
      signal, onProgress, maxRowsPerSlice: options.chunk_size,
      onSliceStart: preserveLiveRules ? () => { finishFieldScope = beginValidationFieldScope(fields); } : undefined,
      onSliceEnd: preserveLiveRules ? () => { finishFieldScope?.(); finishFieldScope = undefined; } : undefined,
    });

    return { rows, fields, getRow, discarded, unique, issues: { base: rowIssues, changes: new Map() } };
  }

  private async update(previous: ValidationState, options: ValidationPassOptions): Promise<ValidationState> {
    const { rows, fields, getRow, signal, onProgress } = options;
    const discarded = options.discardedRows ?? EMPTY_DISCARDED;
    const changed = new Set(options.changedRows);

    for (const row of previous.discarded) {
      if (!discarded.has(row)) changed.add(row - 1);
    }

    for (const row of discarded) {
      if (!previous.discarded.has(row)) changed.add(row - 1);
    }

    const unique = new Map<string, UniqueIndex>();
    const touched = new Map<string, Map<string, Set<number>>>();

    for (const [key, index] of previous.unique) {
      unique.set(key, { owners: forkOverlay(index.owners), groups: forkOverlay(index.groups) });
      touched.set(key, new Map());
    }

    const affected = new Set<number>();

    for (const index of changed) {
      if (!Number.isInteger(index) || index < 0 || index >= rows.length) continue;
      checkCancelled(signal);
      affected.add(index);
      const old = readRow(previous, index);
      const current = getRow ? getRow(rows[index], index) : rows[index];

      for (const [key, lookup] of unique) {
        const changedGroups = touched.get(key)!;
        const oldValue = old[key] ?? "";
        const newValue = current[key] ?? "";

        const groupFor = (value: string) => {
          let group = changedGroups.get(value);

          if (!group) {
            const owner = readOverlay(lookup.owners, value);
            group = new Set(readOverlay(lookup.groups, value) ?? (owner === undefined ? [] : [owner]));
            changedGroups.set(value, group);

            for (const member of group) affected.add(member);
          }

          return group;
        };

        if (oldValue && !previous.discarded.has(index + 1)) groupFor(oldValue).delete(index);

        if (newValue && !discarded.has(index + 1)) groupFor(newValue).add(index);
      }
    }

    for (const [key, changedGroups] of touched) {
      const lookup = unique.get(key)!;

      for (const [value, members] of changedGroups) {
        let first: number | undefined;

        for (const member of members) {
          affected.add(member);

          if (first === undefined || member < first) first = member;
        }

        lookup.owners.changes.set(value, first);
        lookup.groups.changes.set(value, members.size > 1 ? members : undefined);
      }
    }

    const next: ValidationState = { rows, fields, getRow, discarded, unique, issues: forkOverlay(previous.issues) };
    const validators = fields.map(prepareFieldValidator);
    const indices = Array.from(affected).sort((left, right) => left - right);
    await processRows(indices.length, (position) => {
      const index = indices[position];

      if (discarded.has(index + 1)) {
        next.issues.changes.set(index, undefined);

        return;
      }

      const row = getRow ? getRow(rows[index], index) : rows[index];
      const issues: BulkImportValidationError[] = [];

      for (let fieldIndex = 0; fieldIndex < fields.length; fieldIndex++) {
        const field = fields[fieldIndex];
        const value = row[field.key] ?? "";
        let message: string | null;

        try {
          message = validators[fieldIndex](value);
        } catch (error) {
          throw new BulkImportValidationFailure(issue(field, index, error instanceof Error ? error.message || error.name : String(error) || "Error"));
        }

        if (message) issues.push(issue(field, index, message));

        if (!field.unique || !value) continue;
        const first = readOverlay(unique.get(field.key)!.owners, value);

        if (first !== undefined && first !== index) issues.push(issue(field, index, `Duplicate ${field.label}: ${value}`));
      }

      next.issues.changes.set(index, issues.length ? issues : undefined);
    }, { signal, onProgress, maxRowsPerSlice: options.chunk_size });

    return next;
  }
}

export function createValidationSession(): RowValidationSession {
  return new RowValidationSession();
}

export function validateRowsChunked(options: ValidateRowsChunkedOptions): Promise<BulkImportValidationError[]> {
  return createValidationSession().validate(options);
}
