import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, MutableRefObject } from "react";
import { useVirtualRows } from "../hooks/useVirtualRows";
import { Checkbox } from "../../checkbox/Checkbox";
import { Button } from "../../button/Button";
import { UploadField } from "../../upload-field/UploadField";
import type {
  BulkImportField,
  BulkImportResult,
  BulkImportValidationError,
} from "../../../types/bulk-import-modal";
import { useScaledRowHeight } from "../../../hooks/useTextScale";
import { firstFileByRow, rekeyFileLists } from "../utils/firstFileByRow";
import { beginValidationFieldScope, BulkImportValidationFailure, createValidationSession } from "../utils/validateRowsChunked";
import { validateFieldValue } from "../utils/validateFieldValue";
import { useDebounce } from "../../../hooks/useDebounce";
import { applyRowEdits, indexRowEdits, readEditedRow } from "../utils/rowEdits";
import { useValidationFields } from "../hooks/useBulkImportFlow";

interface ColumnDef {
  key: string;
  label: string;
  isFile: boolean;
}

interface ValidateDataStepProps {
  fields: BulkImportField[];
  mappedRows: Record<string, string>[];
  errors: BulkImportValidationError[];
  discardedRows: number[];
  dirtyCellsRef: MutableRefObject<Record<string, string>>;
  stepResultRef: MutableRefObject<() => BulkImportResult>;
  onDiscardSelectedRows: (ids: number[]) => void;
  onResetDiscardedRows: () => void;
  onCanConfirmChange: (canConfirm: boolean) => void;
  isProcessing?: boolean;
  /** Files attached to file-type fields, keyed by index into `mappedRows`, then field key. */
  rowFiles?: Record<number, Record<string, File>>;
  /** Every file per file-type field, keyed by index into `mappedRows`, then field key. Wins over `rowFiles`. */
  rowFileLists?: Record<number, Record<string, File[]>>;
  /** Attach (or, with `null`, remove) one row's file for a file-type field. */
  onRowFileChange?: (rowIndex: number, fieldKey: string, file: File | null) => void;
  /** Replace one row's files for a file-type field. An empty array removes them. */
  onRowFilesChange?: (rowIndex: number, fieldKey: string, files: File[]) => void;
}

interface FileCellProps {
  rowIndex: number;
  field: BulkImportField;
  files: File[];
  errorMessage: string | undefined;
  onChangeFiles?: (files: File[]) => void;
}

/** What UploadField reports as its value: nothing, one file or a list. */
function pickedFiles(next: File | File[] | null): File[] {
  if (next === null) return [];

  return Array.isArray(next) ? next : [next];
}

/** A file-type field has no spreadsheet column: each row attaches its own file here. */
function FileCell({ rowIndex, field, files, errorMessage, onChangeFiles }: FileCellProps) {
  return (
    <span className="nova-bulk-import__cell-inner nova-bulk-import__file-cell">
      <UploadField
        variant="inline"
        subtitle=""
        accept={field.accept}
        maxSize={field.maxFileSizeBytes}
        multiple={field.multiple}
        value={field.multiple ? files : (files[0] ?? null)}
        invalid={Boolean(errorMessage)}
        disabled={!onChangeFiles}
        aria-label={`${field.label}, row ${rowIndex + 1}`}
        onChange={(next) => onChangeFiles?.(pickedFiles(next))}
      />
      {errorMessage && (
        <span className="nova-bulk-import__cell-error-tooltip" role="tooltip">
          {errorMessage}
        </span>
      )}
    </span>
  );
}

interface CellInputProps {
  rowId: number;
  fieldKey: string;
  baseValue: string;
  errorMessage: string | undefined;
  ariaLabel: string;
  field: BulkImportField;
  dirtyCellsRef: MutableRefObject<Record<string, string>>;
  onDirty: (cellKey: string, value: string, field: BulkImportField) => void;
  onEdit: (rowId: number) => void;
}

function buildErrorMap(errors: BulkImportValidationError[]) {
  const map = new Map<string, string>();

  for (const issue of errors) {
    map.set(`${issue.row}:${issue.fieldKey}`, issue.message);
  }

  return map;
}

function CellInput({
  rowId,
  fieldKey,
  baseValue,
  errorMessage,
  ariaLabel,
  field,
  dirtyCellsRef,
  onDirty,
  onEdit,
}: CellInputProps) {
  const cellKey = `${rowId}:${fieldKey}`;

  const [draft, setDraft] = useState(() => ({ value: dirtyCellsRef.current[cellKey] ?? baseValue, revision: 0 }));
  const value = draft.value;
  const debounced = useDebounce(draft, 500);
  const lastChecked = useRef(0);

  useEffect(() => {
    if (lastChecked.current === debounced.revision) return;
    lastChecked.current = debounced.revision;
    onDirty(cellKey, debounced.value, field);
  }, [debounced, cellKey, field, onDirty]);

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft((previous) => ({ value: next, revision: previous.revision + 1 }));
    dirtyCellsRef.current[cellKey] = next;
    onEdit(rowId);
  }, [dirtyCellsRef, cellKey, onEdit, rowId]);

  return (
    <span className="nova-bulk-import__cell-inner">
      <input
        type="text"
        className={[
          "nova-bulk-import__cell-input",
          errorMessage ? "nova-bulk-import__cell-input--error" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        value={value}
        aria-invalid={errorMessage ? true : undefined}
        aria-label={ariaLabel}
        onChange={handleChange}
      />
      {errorMessage && (
        <span className="nova-bulk-import__cell-error-tooltip" role="tooltip">
          {errorMessage}
        </span>
      )}
    </span>
  );
}

const ROW_HEIGHT = 44;

/** The inline UploadField is 62px tall; this leaves 7px above and below it. */
const FILE_ROW_HEIGHT = 76;

type SelectionState = "ALL" | Set<number>;

export function ValidateDataStep({
  fields: inputFields,
  mappedRows,
  errors,
  discardedRows,
  dirtyCellsRef,
  stepResultRef,
  onDiscardSelectedRows,
  onResetDiscardedRows,
  onCanConfirmChange,
  isProcessing = false,
  rowFiles,
  rowFileLists,
  onRowFileChange,
  onRowFilesChange,
}: ValidateDataStepProps) {
  const fields = useValidationFields(inputFields);
  const [selection, setSelection] = useState<SelectionState>(new Set());
  const [showOnlyErrors, setShowOnlyErrors] = useState(false);

  const [localValidation, setLocalValidation] = useState<BulkImportValidationError[] | null>(null);
  const [instantValidation, setInstantValidation] = useState<Map<string, BulkImportValidationError | null>>(new Map());
  const [validationPending, setValidationPending] = useState(false);
  const [validationFailed, setValidationFailed] = useState(false);
  const [session] = useState(createValidationSession);
  const discarded = useMemo(() => new Set(discardedRows), [discardedRows]);
  const bgAbortRef = useRef(new AbortController());
  const bgTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const versionRef = useRef(0);
  const completedVersionRef = useRef(0);
  const pendingRef = useRef(false);
  const failedRef = useRef(false);
  const changedRowsRef = useRef(new Set<number>());
  const needsValidationRef = useRef(false);
  const mappedRowsRef = useRef(mappedRows);
  const fieldsRef = useRef(fields);
  const discardedRef = useRef(discarded);
  const processingRef = useRef(isProcessing);
  const onCanConfirmRef = useRef(onCanConfirmChange);
  mappedRowsRef.current = mappedRows;
  fieldsRef.current = fields;
  discardedRef.current = discarded;
  processingRef.current = isProcessing;
  onCanConfirmRef.current = onCanConfirmChange;

  const startBackgroundValidation = useCallback(async () => {
    if (processingRef.current) return;
    bgAbortRef.current.abort();
    const controller = new AbortController();
    bgAbortRef.current = controller;
    const signal = controller.signal;
    const version = versionRef.current;
    const baseRows = mappedRowsRef.current;
    const currentFields = fieldsRef.current;
    const dirty = indexRowEdits(dirtyCellsRef.current);
    const changedRows = Array.from(changedRowsRef.current);

    try {
      const issues = await session.validate({
        rows: baseRows, fields: currentFields, signal, changedRows,
        discardedRows: discardedRef.current,
        getRow: (row, index) => readEditedRow(row, index, dirty), getRowIsPure: true,
      });

      if (signal.aborted || version !== versionRef.current) return;
      completedVersionRef.current = version;
      pendingRef.current = false;
      failedRef.current = false;
      needsValidationRef.current = false;
      changedRowsRef.current.clear();
      setLocalValidation(issues);
      setInstantValidation(new Map());
      setValidationPending(false);
      setValidationFailed(false);
    } catch (error) {
      if (signal.aborted || version !== versionRef.current) return;
      pendingRef.current = false;
      failedRef.current = true;
      setValidationPending(false);
      setValidationFailed(true);

      if (error instanceof BulkImportValidationFailure) {
        setLocalValidation([error.issue]);
        setInstantValidation(new Map());
      }
    }
  }, [dirtyCellsRef, session]);

  const markDirty = useCallback((rowId: number) => {
    versionRef.current++;
    changedRowsRef.current.add(rowId - 1);
    needsValidationRef.current = true;
    pendingRef.current = true;
    failedRef.current = false;
    bgAbortRef.current.abort();

    if (bgTimerRef.current) clearTimeout(bgTimerRef.current);
    setValidationPending(true);
    setValidationFailed(false);
    onCanConfirmRef.current(false);
    bgTimerRef.current = setTimeout(() => { void startBackgroundValidation(); }, 800);
  }, [startBackgroundValidation]);

  const handleDirty = useCallback((cellKey: string, value: string, field: BulkImportField) => {
    const separator = cellKey.indexOf(":");
    const rowId = Number(cellKey.slice(0, separator));
    let message: string | null;
    const finishFieldScope = beginValidationFieldScope(fieldsRef.current);

    try {
      message = validateFieldValue(field, value);
    } catch (error) {
      failedRef.current = true;
      pendingRef.current = false;
      const message = error instanceof Error ? error.message || error.name : String(error) || "Error";
      setInstantValidation((previous) => {
        const next = new Map(previous);
        next.set(cellKey, { row: rowId, fieldKey: field.key, fieldLabel: field.label, message, severity: "error" });

        return next;
      });
      setValidationFailed(true);
      setValidationPending(false);
      onCanConfirmRef.current(false);

      return;
    } finally {
      finishFieldScope();
    }

    setInstantValidation((previous) => {
      const next = new Map(previous);
      next.set(cellKey, message ? { row: rowId, fieldKey: field.key, fieldLabel: field.label, message, severity: "error" } : null);

      return next;
    });

    if (bgTimerRef.current) clearTimeout(bgTimerRef.current);
    bgTimerRef.current = setTimeout(() => { void startBackgroundValidation(); }, 300);
  }, [startBackgroundValidation]);

  const previousInputRef = useRef({ rows: mappedRows, fields, discarded, processing: isProcessing });
  useEffect(() => {
    const previous = previousInputRef.current;
    previousInputRef.current = { rows: mappedRows, fields, discarded, processing: isProcessing };
    const changed = previous.rows !== mappedRows || previous.fields !== fields || previous.discarded !== discarded;

    if (changed) {
      versionRef.current++;
      bgAbortRef.current.abort();

      if (bgTimerRef.current) clearTimeout(bgTimerRef.current);
      setLocalValidation(null);
      setInstantValidation(new Map());

      if (previous.rows !== mappedRows) {
        dirtyCellsRef.current = {};
        changedRowsRef.current.clear();
        session.reset();
      }

      needsValidationRef.current = !isProcessing || Object.keys(dirtyCellsRef.current).length > 0;
      pendingRef.current = needsValidationRef.current;
      setValidationPending(pendingRef.current);
    }

    if (!isProcessing && needsValidationRef.current && (changed || previous.processing)) {
      pendingRef.current = true;
      setValidationPending(true);
      bgTimerRef.current = setTimeout(() => { void startBackgroundValidation(); }, 300);
    } else if (!isProcessing && !needsValidationRef.current) {
      completedVersionRef.current = versionRef.current;
    }
  }, [mappedRows, fields, discarded, isProcessing, dirtyCellsRef, session, startBackgroundValidation]);

  const fileKeys = useMemo(() => new Set(fields.flatMap((field) => field.type === "file" ? [field.key] : [])), [fields]);

  const activeErrorList = useMemo(() => {
    const result: BulkImportValidationError[] = [];
    const source = localValidation ?? errors;

    for (const entry of source) {
      if (!fileKeys.has(entry.fieldKey) && !instantValidation.has(`${entry.row}:${entry.fieldKey}`) && !discarded.has(entry.row)) result.push(entry);
    }

    for (const entry of errors) {
      if (fileKeys.has(entry.fieldKey) && !discarded.has(entry.row)) result.push(entry);
    }

    for (const entry of instantValidation.values()) {
      if (entry && !discarded.has(entry.row)) result.push(entry);
    }

    return result;
  }, [localValidation, errors, fileKeys, instantValidation, discarded]);

  const mergedErrors = useMemo(() => buildErrorMap(activeErrorList), [activeErrorList]);
  const activeErrors = useMemo(() => activeErrorList.filter((entry) => entry.severity === "error"), [activeErrorList]);
  const rowsWithErrors = useMemo(() => new Set(activeErrors.map((entry) => entry.row)), [activeErrors]);

  const dataKeys = useMemo(() => {
    if (mappedRows.length === 0) return new Set<string>();

    return new Set(Object.keys(mappedRows[0]));
  }, [mappedRows]);

  // File fields never come from a column, so they are shown whether or not
  // they are required: the row is the only place to attach one.
  const visibleFields = useMemo(
    () =>
      fields.filter(
        (f) => dataKeys.has(f.key) || f.required || f.type === "file",
      ),
    [fields, dataKeys],
  );

  const columns: ColumnDef[] = useMemo(
    () =>
      visibleFields.map((f) => ({
        key: f.key,
        label: f.label.toUpperCase(),
        isFile: f.type === "file",
      })),
    [visibleFields],
  );

  const visibleRowIds = useMemo(() => {
    if (!showOnlyErrors && discarded.size === 0) return null;
    const ids: number[] = [];

    if (showOnlyErrors) {
      for (const id of rowsWithErrors) {
        if (id > 0 && id <= mappedRows.length && !discarded.has(id)) ids.push(id);
      }

      ids.sort((left, right) => left - right);
    } else {
      for (let index = 0; index < mappedRows.length; index++) {
        if (!discarded.has(index + 1)) ids.push(index + 1);
      }
    }

    return ids;
  }, [mappedRows, discarded, showOnlyErrors, rowsWithErrors]);

  const visibleRowCount = visibleRowIds?.length ?? mappedRows.length;

  const allSelected = useMemo(() => {
    if (selection === "ALL") return visibleRowCount > 0;

    if (visibleRowCount === 0 || selection.size < visibleRowCount) return false;

    if (visibleRowIds) return visibleRowIds.every((id) => selection.has(id));

    for (let id = 1; id <= visibleRowCount; id++) {
      if (!selection.has(id)) return false;
    }

    return true;
  }, [selection, visibleRowIds, visibleRowCount]);

  const someSelected = selection === "ALL" || selection.size > 0;
  const indeterminate = someSelected && !allSelected;
  const visibleRowsRef = useRef({ ids: visibleRowIds, count: visibleRowCount });
  visibleRowsRef.current = { ids: visibleRowIds, count: visibleRowCount };
  const readVisibleIds = useCallback(() => visibleRowsRef.current.ids ?? Array.from({ length: visibleRowsRef.current.count }, (_, index) => index + 1), []);

  const handleSelectAll = useCallback((checked: boolean) => {
    setSelection(checked ? "ALL" : new Set());
  }, []);

  const handleToggleRow = useCallback((rowId: number) => {
    setSelection((prev) => {
      if (prev === "ALL") {
        return new Set(readVisibleIds().filter((id) => id !== rowId));
      }

      const next = new Set(prev);

      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }

      if (next.size >= visibleRowsRef.current.count) return "ALL";

      return next;
    });
  }, [readVisibleIds]);

  const handleDiscard = useCallback(() => {
    const ids =
      selection === "ALL" ? readVisibleIds() : Array.from(selection);

    if (ids.length === 0) return;
    onDiscardSelectedRows(ids);
    setSelection(new Set());
  }, [selection, onDiscardSelectedRows, readVisibleIds]);

  // Every file per row and field. A step given only the single-file `rowFiles`
  // reads each attached file as a one-file list.
  const attachedFileLists = useMemo<Record<number, Record<string, File[]>>>(() => {
    if (rowFileLists) return rowFileLists;

    const lists: Record<number, Record<string, File[]>> = {};

    for (const [row, fieldFiles] of Object.entries(rowFiles ?? {})) {
      for (const [fieldKey, file] of Object.entries(fieldFiles)) {
        lists[Number(row)] = { ...lists[Number(row)], [fieldKey]: [file] };
      }
    }

    return lists;
  }, [rowFileLists, rowFiles]);

  const canAttachFiles = Boolean(onRowFilesChange || onRowFileChange);

  const attachFiles = (rowIndex: number, fieldKey: string, files: File[]) => {
    if (onRowFilesChange) onRowFilesChange(rowIndex, fieldKey, files);
    else onRowFileChange?.(rowIndex, fieldKey, files[0] ?? null);
  };

  useEffect(() => {
    stepResultRef.current = () => {
      if (pendingRef.current || failedRef.current || processingRef.current || completedVersionRef.current !== versionRef.current) {
        throw new Error("Wait for validation to finish.");
      }

      const patched = applyRowEdits(mappedRows, dirtyCellsRef.current);
      const rows = discarded.size === 0 ? patched : patched.filter((_, index) => !discarded.has(index + 1));
      const fileLists = rekeyFileLists(attachedFileLists, mappedRows.length, discarded);

      return {
        rows,
        errors: activeErrorList.filter((entry) => entry.severity === "error"),
        warnings: activeErrorList.filter((entry) => entry.severity === "warning"),
        files: firstFileByRow(fileLists), fileLists,
      };
    };

    onCanConfirmChange(!validationPending && !validationFailed && !isProcessing && activeErrors.length === 0);
  }, [stepResultRef, mappedRows, dirtyCellsRef, discarded, activeErrorList, onCanConfirmChange, attachedFileLists, validationPending, validationFailed, isProcessing, activeErrors.length]);

  // Clear dirty cells on unmount / data change.
  useEffect(() => {
    return () => {
      if (bgTimerRef.current) clearTimeout(bgTimerRef.current);
      bgAbortRef.current.abort();
      session.reset();
      dirtyCellsRef.current = {};
    };
  }, [dirtyCellsRef, session]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Each row is pinned to this height below, so estimate and reality agree.
  // A file field holds the stock inline UploadField, which needs a taller row.
  const rowHeight = useScaledRowHeight(
    visibleFields.some((field) => field.type === "file") ? FILE_ROW_HEIGHT : ROW_HEIGHT,
  );

  const { items, height: totalHeight, compressed } = useVirtualRows(scrollRef, visibleRowCount, rowHeight);

  const colCount = columns.length + 1;

  return (
    <div className="nova-bulk-import__step nova-bulk-import__step--validate">
      <div className="nova-bulk-import__step-header">
        <h3 className="nova-bulk-import__step-title">Validate data</h3>
        <div className="nova-bulk-import__validate-actions">
          <label className="nova-bulk-import__switch">
            <input
              type="checkbox"
              role="switch"
              className="nova-bulk-import__switch-input"
              checked={showOnlyErrors}
              onChange={(event) => setShowOnlyErrors(event.target.checked)}
            />
            <span className="nova-bulk-import__switch-track" aria-hidden="true">
              <span className="nova-bulk-import__switch-thumb" />
            </span>
            <span className="nova-bulk-import__switch-label">
              Show only rows with errors{" "}
              {rowsWithErrors.size > 0 && `(${rowsWithErrors.size})`}
            </span>
          </label>
          <Button
            variant="outline"
            size="sm"
            disabled={!someSelected}
            onClick={handleDiscard}
          >
            Discard selected rows
            {someSelected && selection !== "ALL" && ` (${selection.size})`}
          </Button>
        {discardedRows.length > 0 && (
          <Button variant="outline" size="sm" onClick={onResetDiscardedRows}>
            Reset discarded rows
          </Button>
        )}
        </div>
      </div>

      {visibleRowCount === 0 ? (
        <div className="nova-bulk-import__validate-empty-wrap">
          <p className="nova-bulk-import__validate-empty">
            {showOnlyErrors ? "No rows with errors." : "No rows to validate."}
          </p>
          {showOnlyErrors && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowOnlyErrors(false)}
            >
              Show all rows
            </Button>
          )}
        </div>
      ) : (
        <div className="nova-bulk-import__table-wrap--validate">
          {/* rules-allow: no-faux-button the labeled scroll region needs focus for Page/Home/End navigation and exposes no button activation */}
          <div ref={scrollRef} tabIndex={0} role="region" aria-label="Validate data" className="nova-bulk-import__validate-scroll">
            <table className="nova-bulk-import__validate-table">
              <thead>
                <tr>
                  <th className="nova-bulk-import__validate-th-checkbox">
                    <Checkbox
                      checked={
                        allSelected
                          ? true
                          : indeterminate
                            ? "indeterminate"
                            : false
                      }
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all rows"
                    />
                  </th>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={[
                        "nova-bulk-import__validate-th",
                        col.isFile ? "nova-bulk-import__validate-col--file" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr
                  className="nova-bulk-import__validate-spacer-row"
                  style={{ height: totalHeight }}
                >
                  <td
                    colSpan={colCount}
                    className="nova-bulk-import__validate-spacer-td"
                  >
                    <div className="nova-bulk-import__validate-window" data-compressed={compressed || undefined} style={{ height: totalHeight }}>
                    {items.map((item) => {
                      const rowId = visibleRowIds?.[item.index] ?? item.index + 1;
                      const row = mappedRows[rowId - 1];

                      const isSelected =
                        selection === "ALL" || selection.has(rowId);

                      return (
                        <div
                          key={rowId}
                          data-index={item.index}
                          className="nova-bulk-import__validate-row-container"
                          style={{
                            height: `${item.size}px`,
                            transform: `translateY(${item.start}px)`,
                          }}
                        >
                          <table className="nova-bulk-import__validate-row-table">
                            <tbody>
                              <tr
                                data-selected={isSelected || undefined}
                                className={[
                                  "nova-bulk-import__data-row",
                                  isSelected
                                    ? "nova-bulk-import__data-row--selected"
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join(" ")}
                                style={{ height: rowHeight }}
                              >
                                <td className="nova-bulk-import__validate-td-checkbox">
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() =>
                                      handleToggleRow(rowId)
                                    }
                                    aria-label="Select row"
                                  />
                                </td>
                                {visibleFields.map((field) => {
                                  const cellKey = `${rowId}:${field.key}`;

                                  const errorMessage =
                                    mergedErrors.get(cellKey);

                                  return (
                                    <td
                                      key={field.key}
                                      className={[
                                        "nova-bulk-import__validate-td",
                                        field.type === "file" ? "nova-bulk-import__validate-col--file" : "",
                                        errorMessage
                                          ? "nova-bulk-import__cell--error"
                                          : "",
                                      ]
                                        .filter(Boolean)
                                        .join(" ")}
                                    >
                                      {field.type === "file" ? (
                                        <FileCell
                                          rowIndex={rowId - 1}
                                          field={field}
                                          files={attachedFileLists[rowId - 1]?.[field.key] ?? []}
                                          errorMessage={errorMessage}
                                          onChangeFiles={
                                            canAttachFiles
                                              ? (files) => attachFiles(rowId - 1, field.key, files)
                                              : undefined
                                          }
                                        />
                                      ) : (
                                        <CellInput
                                          // The cell holds its text in state from mount, so a base value that
                                          // arrives after it (the mapping landing) remounts it. Edits survive
                                          // in dirtyCellsRef, which the cell reads first.
                                          key={`${rowId}:${field.key}:${String(row[field.key] ?? "")}`}
                                          rowId={rowId}
                                          fieldKey={field.key}
                                          field={field}
                                          baseValue={String(row[field.key] ?? "")}
                                          errorMessage={errorMessage}
                                          ariaLabel={`${field.label}, row ${rowId}`}
                                          dirtyCellsRef={dirtyCellsRef}
                                          onDirty={handleDirty}
                                          onEdit={markDirty}
                                        />
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
