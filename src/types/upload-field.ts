import type { HTMLAttributes, ReactNode } from "react";
import type { AccessibleName } from "./accessible-name";

export type UploadFieldFileStatusKind = "uploading" | "completed" | "failed";

/** Why a file name was rejected before the file was ever accepted. */
export type UnsafeFileNameReason =
  | "empty"
  | "control-character"
  | "path-separator"
  | "bidi-override";

export interface UploadFieldFileStatus {
  status: UploadFieldFileStatusKind;
  /** 0 to 100, read when `status` is `"uploading"`. */
  progress?: number;
  /** Shown when `status` is `"failed"`; falls back to "Failed" when omitted. */
  error?: string;
  /**
   * Whether sending the same file again can succeed: a network failure or a
   * 5xx. Leave it off for a refusal of the file itself (its type, its size),
   * where the card shows `error` and the person removes or replaces the file.
   * "Try again" renders only when this is true and `onRetry` is set.
   */
  retryable?: boolean;
}

/**
 * A file status on a field that offers "Try again". Every failure states
 * whether it is retryable, so a field with `onRetry` cannot lose the button by
 * leaving `retryable` off: that is a type error, not a silent change.
 */
export type UploadFieldRetryableFileStatus =
  | (UploadFieldFileStatus & { status: "uploading" | "completed" })
  | (UploadFieldFileStatus & { status: "failed"; retryable: boolean });

/**
 * `onRetry` and `fileStatuses` are typed together. Without `onRetry` a status
 * may leave `retryable` off; with it, every failed status must say whether it
 * is retryable.
 */
export type UploadFieldRetryProps =
  | {
      /**
       * Optional per-file status overlay, index-aligned with `value` (a single
       * `File` value is treated as index 0). Omit entirely for the default
       * plain attach and remove look with no uploading, completed or failed
       * affordances.
       */
      fileStatuses?: UploadFieldFileStatus[];
      onRetry?: undefined;
    }
  | {
      /** Every failed status carries `retryable`, true for a network failure or a 5xx. */
      fileStatuses?: UploadFieldRetryableFileStatus[];
      /** Called when "Try again" is clicked on a failed file whose status is `retryable`. */
      onRetry: (file: File, index: number) => void;
    };

export interface UploadFieldClassNames {
  root?: string;
  icon?: string;
  title?: string;
  subtitle?: string;
  text?: string;
  files?: string;
  fileCard?: string;
  fileName?: string;
  fileSize?: string;
  fileProgress?: string;
  fileStatusText?: string;
  retryButton?: string;
  cancelButton?: string;
  completedIcon?: string;
  removeButton?: string;
  actionButton?: string;
  replaceButton?: string;
  previewButton?: string;
  fileActions?: string;
}

/** Optional copy and formatters, with English defaults. */
export interface UploadFieldLabels {
  uploadPrompt: string;
  uploadFile: string;
  replaceFile: string;
  addAnotherFile: string;
  previewFile: (name: string) => string;
  replaceNamedFile: (name: string) => string;
  removeFile: (name: string) => string;
  cancelUpload: (name: string) => string;
  uploadingFile: (name: string) => string;
  completed: string;
  failed: string;
  tryAgain: string;
  cancel: string;
  close: string;
  chooseAnotherFile: string;
  refusalTitle: (count: number) => string;
  unsafeFileName: (reason: UnsafeFileNameReason) => string;
  typeRefusal: (count: number, supported: string) => string;
  sizeRefusal: (count: number, limit: string) => string;
  refusalNames: (names: string[]) => string;
  formatAcceptedTypes: (accept?: string) => string;
  formatSizeLimit: (bytes?: number) => string;
  formatFileSize: (bytes: number) => string;
  hint: (supported: string, limit: string) => string;
}

interface UploadFieldBaseProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onChange" | "value" | "defaultValue" | "aria-label" | "aria-labelledby"
  > {
  invalid?: boolean;
  disabled?: boolean;
  classNames?: UploadFieldClassNames;
  /**
   * Visual style. `"default"` is the large centered dropzone; `"inline"` is a
   * compact horizontal row (icon, text, browse action) for tight placements
   * such as form rows and modal bodies. All behaviour is identical.
   */
  variant?: "default" | "inline";
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  /**
   * Overrides the hint under the title. By default it is derived from `accept`
   * and `maxSize` (e.g. "Only PDF and JPG files are supported. Maximum filesize
   * 5MB."). Pass "" to drop the line entirely.
   */
  subtitle?: ReactNode;
  /** Translates built-in copy and formatting; subtitle and per-file errors still take precedence. */
  labels?: Partial<UploadFieldLabels>;
  value?: File | File[] | null;
  onChange?: (file: File | File[] | null) => void;
  name?: string;
  /** Called when the cancel (×) control is clicked on a file with status `"uploading"`. */
  onCancel?: (file: File, index: number) => void;
}

/**
 * The name goes on the file input, which is the control a keyboard user
 * actually reaches. An unnamed file input announces only "Choose file", so the
 * name is required rather than defaulted: a generic default would satisfy the
 * type and still tell the user nothing.
 */
export type UploadFieldProps = UploadFieldBaseProps & AccessibleName & UploadFieldRetryProps;
