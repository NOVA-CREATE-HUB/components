import type { ReactNode } from "react";
import type { ModalSize } from "./modal";
import type { Workbook } from "./worksheet";

export type RecordPreviewKind =
  | "pdf"
  | "image"
  | "video"
  | "audio"
  | "sheet"
  | "word"
  | "text"
  | "unsupported";

export interface RecordTranscriptLine {
  id: string;
  /** Seconds from the start of the original recording. */
  start: number;
  /** Exclusive end, in seconds. No line is active during gaps. */
  end: number;
  text: string;
  speaker?: string;
}

export type RecordTranscriptStatus =
  "ready" | "loading" | "processing" | "failed" | "unavailable";

export interface RecordPreviewSheet {
  name: string;
  rows: string[][];
  totalRows: number;
}

export interface RecordPreviewContent {
  text?: string;
  sheets?: RecordPreviewSheet[];
  /** Optional typed workbook; legacy sheet rows remain supported. */
  workbook?: Workbook;
}

export interface RecordPreviewItem {
  id: string;
  /** Denied attachments are never loaded or included in downloads. */
  access?: "allowed" | "denied";
  name: string;
  src?: string;
  file?: Blob;
  mimeType?: string;
  kind?: RecordPreviewKind | "auto";
  transcript?: readonly RecordTranscriptLine[];
  transcriptStatus?: RecordTranscriptStatus;
  /** Words with no timings. Shown as plain text when there are no timed lines. */
  transcriptText?: string;
  /** Replaces the built-in message for the transcript's status, and heads `transcriptText`. */
  transcriptMessage?: string;
  /** @deprecated Static peaks do not drive the current sound-level visualizer. */
  peaks?: readonly number[];
  /** Decoded office content, for legacy formats or application-owned decoders. */
  content?: RecordPreviewContent;
  captionsSrc?: string;
}

export interface RecordPreviewClassNames {
  root?: string;
  header?: string;
  body?: string;
  media?: string;
  transcript?: string;
  controls?: string;
}

export interface RecordPreviewProps {
  /** Defaults to the shared viewport-bounded max Modal frame. */
  size?: ModalSize;
  recordName: string;
  recordId: string;
  items: readonly RecordPreviewItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  loading?: boolean;
  /** Ingestion is still running. Hides file views and download controls. */
  processing?: boolean;
  processingLabel?: string;
  error?: boolean;
  onRetry?: () => void;
  download?: boolean;
  /** Replaces the built-in download menu; hidden for denied or processing items. */
  downloadAction?: ReactNode;
  /** Runs only for an open, allowed, non-processing item; undefined keeps the default preview. */
  renderPreview?: (context: {
    item: RecordPreviewItem;
    src?: string;
    loading?: boolean;
    error?: boolean;
  }) => ReactNode;
  /** The library owns the reason form. Resolve after the application submits it. */
  onRequestAccess?: (request: {
    recordId: string;
    item: RecordPreviewItem;
    reason: string;
  }) => Promise<void>;
  /** Optional decoder for XLS, XLSB, ODS, or other application formats. */
  decode?: (
    file: Blob,
    item: RecordPreviewItem,
    signal: AbortSignal,
  ) => Promise<RecordPreviewContent>;
  onTimeChange?: (seconds: number, item: RecordPreviewItem) => void;
  /** Extra controls for the transcript panel's header, such as a version picker. Audio and video only. */
  renderTranscriptHeader?: (item: RecordPreviewItem) => ReactNode;
  className?: string;
  classNames?: RecordPreviewClassNames;
}
