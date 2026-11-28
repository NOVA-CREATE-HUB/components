import type { ModalSize } from "./modal";

export type BulkImportFieldType =
  | "string"
  | "email"
  | "number"
  | "integer"
  | "date"
  | "boolean"
  | "url"
  | "phone"
  | "file";

export interface BulkImportField {
  key: string;
  label: string;
  required?: boolean;
  type?: BulkImportFieldType;
  pattern?: string | RegExp;
  patternMessage?: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  options?: string[];
  optionsIgnoreCase?: boolean;
  optionsMessage?: string;
  description?: string;
  example?: string;
  trim?: boolean;
  /** Mark this field as a unique key for duplicate row detection. */
  unique?: boolean;
  /** Alternate strings for optimistic column matching (case-insensitive) */
  matchKeys?: string[];
  validate?: (value: string) => string | null;
  /** file fields only: passed to UploadField `accept` */
  accept?: string;
  /** file fields only: passed to UploadField `maxSize` */
  maxFileSizeBytes?: number;
  /** file fields only: take several files per row. They are listed in `fileLists`. */
  multiple?: boolean;
}

export interface BulkImportValidationError {
  row: number;
  fieldKey: string;
  fieldLabel: string;
  message: string;
  severity: "error" | "warning";
}

export interface BulkImportResult {
  rows: Record<string, string>[];
  errors: BulkImportValidationError[];
  warnings: BulkImportValidationError[];
  /** Files attached to file-type fields. Keyed by index into `rows`, then by field key. */
  files: Record<number, Record<string, File>>;
  /** Every file of each file-type field, in the order attached. Keyed like `files`. */
  fileLists: Record<number, Record<string, File[]>>;
}

export interface BulkImportModalProps {
  /** Uses the shared max Modal frame by default. */
  size?: ModalSize;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fields: BulkImportField[];
  onComplete: (result: BulkImportResult) => void;
  title?: string;
  maxFileSizeBytes?: number;
  allowImportWithWarnings?: boolean;
  className?: string;
  /** Seed initial flow state for progress preservation across open/close cycles. */
  defaultState?: BulkImportFlowDefaultState;
  /** Leave the modal open after Confirm. The caller closes it through `onOpenChange`. */
  keepOpenOnComplete?: boolean;
  /** Run when Confirm is pressed. A returned message blocks `onComplete` and is shown beside Confirm. */
  validateResult?: (result: BulkImportResult) => string | null;
}

export interface SourceColumn {
  index: number;
  label: string;
}

export interface ParsedSpreadsheet {
  rows: string[][];
  fileName: string;
}

export enum BulkImportStep {
  UPLOAD = 1,
  SELECT_HEADER_ROW = 2,
  MATCH_COLUMNS = 3,
  VALIDATE_DATA = 4,
}

/** Maps source column index to target field key */
export type SourceColumnMapping = Record<number, string | null>;

/** @deprecated Use SourceColumnMapping — kept for backwards compatibility */
export type ColumnMapping = Record<string, number | null>;

/** Preservable subset of flow state for seeding initial values. */
export interface BulkImportFlowDefaultState {
  step?: BulkImportStep;
  parsed?: ParsedSpreadsheet | null;
  headerRowIndex?: number | null;
  sourceColumnMapping?: SourceColumnMapping;
  excludedColumns?: number[];
  discardedRows?: number[];
  editableRows?: Record<string, string>[];
}

export interface UseBulkImportFlowOptions {
  fields: BulkImportField[];
  maxFileSizeBytes?: number;
  open: boolean;
  /** Seed initial flow state for progress preservation across open/close cycles. */
  defaultState?: BulkImportFlowDefaultState;
}

export interface UseBulkImportFlowReturn {
  step: BulkImportStep;
  maxStep: BulkImportStep;
  parsed: ParsedSpreadsheet | null;
  parseError: string | null;
  headerRowIndex: number | null;
  sourceColumnMapping: SourceColumnMapping;
  excludedColumns: number[];
  sourceColumns: SourceColumn[];
  mappedRows: Record<string, string>[];
  editableRows: Record<string, string>[];
  validationErrors: BulkImportValidationError[];
  validationWarnings: BulkImportValidationError[];
  discardedRows: number[];
  canImport: boolean;
  isParsing: boolean;
  isProcessingLarge: boolean;
  processingProgress: number;
  processingTotal: number;
  uploadedFile: File | null;
  discardSelectedRows: (ids: number[]) => void;
  resetDiscardedRows: () => void;
  applyEdits: (dirtyCells: Record<string, string>) => void;
  handleFile: (file: File) => Promise<void>;
  goNext: (draft?: { headerRowIndex?: number | null; sourceColumnMapping?: SourceColumnMapping; excludedColumns?: number[] }) => void;
  goBack: () => void;
  goToStep: (step: BulkImportStep) => void;
  reset: () => void;
  buildResult: () => BulkImportResult;
  /** Files attached to file-type fields, keyed by index into `editableRows`, then by field key. */
  rowFiles: Record<number, Record<string, File>>;
  /** Every file per file-type field, keyed by index into `editableRows`, then field key. */
  rowFileLists: Record<number, Record<string, File[]>>;
  /** Attach (or, with `null`, remove) a file for one row's file-type field. */
  setRowFile: (rowIndex: number, fieldKey: string, file: File | null) => void;
  /** Replace one row's files for a file-type field. An empty array removes them. */
  setRowFiles: (rowIndex: number, fieldKey: string, files: File[]) => void;
  removeFile: () => void;
}
