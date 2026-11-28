import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BulkImportStep } from "../../../types/bulk-import-modal";
import type {
  BulkImportResult,
  BulkImportField,
  BulkImportValidationError,
  SourceColumnMapping,
  UseBulkImportFlowOptions,
  UseBulkImportFlowReturn,
} from "../../../types/bulk-import-modal";
import { autoMatchSourceColumns, buildAllSourceColumns, buildSourceColumns, mapRowsToRecordsChunked } from "../utils/mapRowsToRecords";
import { BulkImportParseError, parseSpreadsheetFileWithProgress } from "../utils/parseSpreadsheetFile";
import { BulkImportValidationFailure, createValidationFields, createValidationSession, resolveValidationFields } from "../utils/validateRowsChunked";
import { validateRowFiles } from "../utils/validateMappedRows";
import { firstFileByRow, rekeyFileLists } from "../utils/firstFileByRow";
import { applyRowEdits, indexRowEdits } from "../utils/rowEdits";
import { checkCancelled, yieldToMain } from "../utils/processRows";
import { DEFAULT_MAX_FILE_SIZE } from "../constants";

interface FlowState {
  step: BulkImportStep;
  maxStep: BulkImportStep;
  parsed: UseBulkImportFlowReturn["parsed"];
  parseError: string | null;
  headerRowIndex: number | null;
  sourceColumnMapping: SourceColumnMapping;
  excludedColumns: number[];
  discardedRows: number[];
  editableRows: Record<string, string>[];
  rowFileLists: Record<number, Record<string, File[]>>;
  isParsing: boolean;
  uploadedFile: File | null;
}

interface MappingState {
  parsed: FlowState["parsed"];
  header: number | null;
  key: string;
}

interface ValidationState {
  rows: Record<string, string>[] | null;
  fields: BulkImportField[] | null;
  discarded: ReadonlySet<number> | null;
  issues: BulkImportValidationError[];
  failed: boolean;
}

interface ValidationSchema {
  input: BulkImportField[];
  fields: BulkImportField[];
}

const SEED: FlowState = {
  step: BulkImportStep.UPLOAD, maxStep: BulkImportStep.UPLOAD,
  parsed: null, parseError: null, headerRowIndex: null,
  sourceColumnMapping: {}, excludedColumns: [], discardedRows: [],
  editableRows: [], rowFileLists: {}, isParsing: false, uploadedFile: null,
};

const EMPTY_VALIDATION: ValidationState = { rows: null, fields: null, discarded: null, issues: [], failed: false };

export function useValidationFields(fields: BulkImportField[]): BulkImportField[] {
  const schemaRef = useRef<ValidationSchema | null>(null);
  const managed = resolveValidationFields(fields);

  if (managed) return managed;
  const previous = schemaRef.current?.fields;

  const current = previous ? resolveValidationFields(previous, fields) : null;

  schemaRef.current = { input: fields, fields: current ?? createValidationFields(fields, previous) };

  return schemaRef.current.fields;
}

export function useBulkImportFlow(options: UseBulkImportFlowOptions): UseBulkImportFlowReturn {
  const { fields, maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE, open, defaultState } = options;
  const validationFields = useValidationFields(fields);
  const [seed] = useState<FlowState>(() => ({ ...SEED, ...defaultState }));
  const [flow, setFlow] = useState<FlowState>(seed);
  const [mappingBusy, setMappingBusy] = useState(false);
  const [validationBusy, setValidationBusy] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingTotal, setProcessingTotal] = useState(0);
  const [validation, setValidation] = useState<ValidationState>(EMPTY_VALIDATION);
  const parseAbortRef = useRef(new AbortController());
  const mappingAbortRef = useRef(new AbortController());
  const validationAbortRef = useRef(new AbortController());

  const [seedMapping] = useState<MappingState | null>(() =>
    seed.parsed && seed.headerRowIndex !== null && defaultState?.editableRows !== undefined
      ? { parsed: seed.parsed, header: seed.headerRowIndex, key: JSON.stringify([seed.sourceColumnMapping, seed.excludedColumns]) }
      : null,
  );

  const mappingRef = useRef(seedMapping);

  const [session] = useState(createValidationSession);
  const changedRowsRef = useRef<Set<number> | null>(null);
  const generationRef = useRef(0);

  const cancelWork = useCallback(() => {
    generationRef.current++;
    parseAbortRef.current.abort();
    mappingAbortRef.current.abort();
    validationAbortRef.current.abort();
    session.reset();
  }, [session]);

  const reset = useCallback(() => {
    cancelWork();
    mappingRef.current = seedMapping;
    changedRowsRef.current = null;
    setFlow(seed);
    setMappingBusy(false);
    setValidationBusy(false);
    setProcessingProgress(0);
    setProcessingTotal(0);
    setValidation(EMPTY_VALIDATION);
  }, [cancelWork, seed, seedMapping]);

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);
  useEffect(() => cancelWork, [cancelWork]);

  const { step, parsed, headerRowIndex, sourceColumnMapping, excludedColumns, discardedRows, editableRows, rowFileLists } = flow;
  const mappingKey = useMemo(() => JSON.stringify([sourceColumnMapping, excludedColumns]), [sourceColumnMapping, excludedColumns]);

  const mappingReady = mappingRef.current?.parsed === parsed &&
    mappingRef.current?.header === headerRowIndex && mappingRef.current?.key === mappingKey;

  const discarded = useMemo(() => new Set(discardedRows), [discardedRows]);
  const rowFiles = useMemo(() => firstFileByRow(rowFileLists), [rowFileLists]);

  const sourceColumns = useMemo(() => {
    if (!parsed || headerRowIndex === null) return [];
    const excluded = new Set(excludedColumns);

    return buildSourceColumns(parsed.rows, headerRowIndex).filter((column) => !excluded.has(column.index));
  }, [parsed, headerRowIndex, excludedColumns]);

  useEffect(() => {
    if (!parsed || headerRowIndex === null || mappingReady || !open) return;
    const controller = new AbortController();
    mappingAbortRef.current.abort();
    mappingAbortRef.current = controller;
    validationAbortRef.current.abort();
    setMappingBusy(true);
    setProcessingProgress(0);
    setProcessingTotal(Math.max(0, parsed.rows.length - headerRowIndex - 1));
    const signal = controller.signal;

    void (async () => {
      try {
        await yieldToMain();
        const rows = await mapRowsToRecordsChunked(parsed.rows, headerRowIndex, sourceColumnMapping, excludedColumns, signal, setProcessingProgress);
        checkCancelled(signal);
        mappingRef.current = { parsed, header: headerRowIndex, key: mappingKey };
        changedRowsRef.current = null;
        setValidation(EMPTY_VALIDATION);
        setFlow((previous) => ({ ...previous, editableRows: rows, rowFileLists: {}, discardedRows: [] }));
      } catch (error) {
        if (!signal.aborted) setFlow((previous) => ({ ...previous, parseError: error instanceof BulkImportParseError ? error.message : "Failed to parse the uploaded file." }));
      } finally {
        if (!signal.aborted) setMappingBusy(false);
      }
    })();

    return () => controller.abort();
  }, [parsed, headerRowIndex, sourceColumnMapping, excludedColumns, mappingKey, mappingReady, open]);

  useEffect(() => {
    if (step !== BulkImportStep.VALIDATE_DATA || !mappingReady || !open) {
      validationAbortRef.current.abort();
      setValidationBusy(false);

      return;
    }

    const controller = new AbortController();
    validationAbortRef.current.abort();
    validationAbortRef.current = controller;
    const signal = controller.signal;
    const changedRows = changedRowsRef.current ? Array.from(changedRowsRef.current) : undefined;
    setValidationBusy(true);
    setProcessingProgress(0);
    setProcessingTotal(editableRows.length);

    void (async () => {
      try {
        await yieldToMain();
        const issues = await session.validate({ rows: editableRows, fields: validationFields, discardedRows: discarded, changedRows, signal, onProgress: setProcessingProgress });
        checkCancelled(signal);
        changedRowsRef.current = new Set();
        setValidation({ rows: editableRows, fields: validationFields, discarded, issues, failed: false });
        setFlow((previous) => previous.parseError ? { ...previous, parseError: null } : previous);
      } catch (error) {
        if (!signal.aborted) {
          setValidation({ rows: editableRows, fields: validationFields, discarded, issues: error instanceof BulkImportValidationFailure ? [error.issue] : [], failed: true });

          if (!(error instanceof BulkImportValidationFailure)) {
            setFlow((previous) => ({ ...previous, parseError: error instanceof BulkImportParseError ? error.message : "Failed to parse the uploaded file." }));
          }
        }
      } finally {
        if (!signal.aborted) setValidationBusy(false);
      }
    })();

    return () => controller.abort();
  }, [step, mappingReady, editableRows, validationFields, discarded, open, session]);

  const requiredFiles = useMemo(() => validationFields.filter((field) => field.type === "file" && field.required), [validationFields]);

  const fileErrors = useMemo(() => {
    if (step !== BulkImportStep.VALIDATE_DATA || requiredFiles.length === 0) return [];
    const result: BulkImportValidationError[] = [];

    for (let index = 0; index < editableRows.length; index++) {
      for (const entry of validateRowFiles(index, requiredFiles, rowFileLists)) result.push(entry);
    }

    return result;
  }, [step, requiredFiles, editableRows, rowFileLists]);

  const validationErrors = useMemo(() => [...validation.issues.filter((entry) => entry.severity === "error"), ...fileErrors], [validation.issues, fileErrors]);
  const validationWarnings = useMemo(() => validation.issues.filter((entry) => entry.severity === "warning"), [validation.issues]);
  const activeErrors = useMemo(() => validationErrors.filter((entry) => !discarded.has(entry.row)), [validationErrors, discarded]);
  const activeWarnings = useMemo(() => validationWarnings.filter((entry) => !discarded.has(entry.row)), [validationWarnings, discarded]);
  const activeRows = useMemo(() => discarded.size === 0 ? editableRows : editableRows.filter((_, index) => !discarded.has(index + 1)), [editableRows, discarded]);
  const validationCurrent = validation.rows === editableRows && validation.fields === validationFields && validation.discarded === discarded;
  const validationReady = validationCurrent && !validation.failed;

  const isProcessingLarge = open && (flow.isParsing || mappingBusy || validationBusy || (
    step === BulkImportStep.VALIDATE_DATA && parsed !== null && !validationCurrent && !flow.parseError
  ));

  const canImport = activeErrors.length === 0 && (step !== BulkImportStep.VALIDATE_DATA || validationReady);

  const handleFile = useCallback(async (file: File) => {
    cancelWork();
    const generation = generationRef.current;
    const controller = new AbortController();
    parseAbortRef.current = controller;
    const signal = controller.signal;
    mappingRef.current = null;
    changedRowsRef.current = null;
    setValidation(EMPTY_VALIDATION);
    setMappingBusy(false);
    setValidationBusy(false);
    setFlow({ ...SEED, uploadedFile: file, isParsing: true });
    setProcessingProgress(0);
    setProcessingTotal(0);

    try {
      await yieldToMain();
      checkCancelled(signal);
      const spreadsheet = await parseSpreadsheetFileWithProgress(file, maxFileSizeBytes, signal, setProcessingProgress);
      checkCancelled(signal);
      const mapping = autoMatchSourceColumns(fields, buildAllSourceColumns(spreadsheet.rows, 0));
      setProcessingTotal(Math.max(0, spreadsheet.rows.length - 1));
      const rows = await mapRowsToRecordsChunked(spreadsheet.rows, 0, mapping, [], signal, setProcessingProgress);
      checkCancelled(signal);

      if (generation !== generationRef.current) return;
      mappingRef.current = { parsed: spreadsheet, header: 0, key: JSON.stringify([mapping, []]) };
      setFlow({ ...SEED, uploadedFile: file, parsed: spreadsheet, headerRowIndex: 0, sourceColumnMapping: mapping, editableRows: rows, step: BulkImportStep.SELECT_HEADER_ROW, maxStep: BulkImportStep.SELECT_HEADER_ROW });
    } catch (error) {
      if (!signal.aborted && generation === generationRef.current) {
        setFlow((previous) => ({ ...previous, parsed: null, isParsing: false, parseError: error instanceof BulkImportParseError ? error.message : "Failed to parse the uploaded file." }));
      }
    }
  }, [cancelWork, fields, maxFileSizeBytes]);

  const removeFile = useCallback(() => {
    cancelWork();
    mappingRef.current = null;
    changedRowsRef.current = null;
    setFlow(SEED);
    setMappingBusy(false);
    setValidationBusy(false);
    setValidation(EMPTY_VALIDATION);
  }, [cancelWork]);

  const goNext = useCallback((draft?: { headerRowIndex?: number | null; sourceColumnMapping?: SourceColumnMapping; excludedColumns?: number[] }) => {
    setFlow((previous) => {
      const target = Math.min(BulkImportStep.VALIDATE_DATA, previous.step + 1);

      return { ...previous, ...draft, step: target, maxStep: Math.max(previous.maxStep, target) };
    });
  }, []);

  const goBack = useCallback(() => setFlow((previous) => ({ ...previous, step: Math.max(BulkImportStep.UPLOAD, previous.step - 1) })), []);
  const goToStep = useCallback((target: BulkImportStep) => setFlow((previous) => target <= previous.maxStep ? { ...previous, step: target } : previous), []);

  const discardSelectedRows = useCallback((ids: number[]) => {
    validationAbortRef.current.abort();
    setFlow((previous) => ({ ...previous, discardedRows: Array.from(new Set([...previous.discardedRows, ...ids])) }));
  }, []);

  const resetDiscardedRows = useCallback(() => {
    validationAbortRef.current.abort();
    setFlow((previous) => ({ ...previous, discardedRows: [] }));
  }, []);

  const applyEdits = useCallback((dirtyCells: Record<string, string>) => {
    const edits = indexRowEdits(dirtyCells);

    if (edits.size === 0) return;
    setFlow((previous) => {
      const rows = applyRowEdits(previous.editableRows, dirtyCells);

      if (rows === previous.editableRows) return previous;
      validationAbortRef.current.abort();

      for (const index of edits.keys()) {
        if (rows[index] !== previous.editableRows[index]) changedRowsRef.current?.add(index);
      }

      return { ...previous, editableRows: rows };
    });
  }, []);

  const setRowFiles = useCallback((rowIndex: number, fieldKey: string, files: File[]) => {
    setFlow((previous) => {
      const entry = { ...previous.rowFileLists[rowIndex] };

      if (files.length) entry[fieldKey] = files.slice();
      else delete entry[fieldKey];

      return { ...previous, rowFileLists: { ...previous.rowFileLists, [rowIndex]: entry } };
    });
  }, []);

  const setRowFile = useCallback((rowIndex: number, fieldKey: string, file: File | null) => setRowFiles(rowIndex, fieldKey, file ? [file] : []), [setRowFiles]);
  const buildResultRef = useRef<UseBulkImportFlowReturn["buildResult"]>(() => ({ rows: [], errors: [], warnings: [], files: {}, fileLists: {} }));
  buildResultRef.current = () => {
    const fileLists = rekeyFileLists(rowFileLists, editableRows.length, discarded);

    return { rows: activeRows, errors: activeErrors, warnings: activeWarnings, files: firstFileByRow(fileLists), fileLists };
  };

  const buildResult = useCallback((): BulkImportResult => buildResultRef.current(), []);

  return {
    step, maxStep: flow.maxStep, parsed, parseError: flow.parseError,
    headerRowIndex, sourceColumnMapping, excludedColumns, sourceColumns,
    mappedRows: step === BulkImportStep.VALIDATE_DATA ? [] : editableRows,
    editableRows, validationErrors, validationWarnings, discardedRows,
    canImport, isParsing: flow.isParsing, isProcessingLarge, processingProgress, processingTotal,
    uploadedFile: flow.uploadedFile, discardSelectedRows, resetDiscardedRows,
    applyEdits, handleFile, goNext, goBack, goToStep, reset, buildResult,
    rowFiles, rowFileLists, setRowFile, setRowFiles, removeFile,
  };
}
