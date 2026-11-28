import type { FileDescriptor } from "./item-browser";

export type ProcessingStatus = "pending" | "processing" | "succeeded" | "failed";

export interface ProcessingFailureDetail {
  field?: string;
  file?: string;
  message: string;
}

export interface ProcessingItem {
  /** Stable attempt ID. Use a submission ID when the record does not exist yet. */
  id: string;
  name: string;
  reference?: string;
  status: ProcessingStatus;
  /** Reported percentage, from 0 to 100. Omit when unknown. */
  progress?: number | null;
  /** Accessible stage description. No stage subtext is shown in the row. */
  stage?: string;
  file?: FileDescriptor;
  imageSrc?: string;
  /** Plain-language failure information, never raw diagnostics. */
  failureReason?: string;
  failureDetails?: readonly ProcessingFailureDetail[];
  retryable?: boolean;
  retryBlockReason?: string;
}

export interface ProcessingWidgetLabels {
  title: string;
  pending: string;
  processing: string;
  succeeded: string;
  failed: string;
  failureFallback: string;
  expand: string;
  collapse: string;
  dismissFinished: string;
  retry: string;
  details: (name: string) => string;
  summary: (active: number, succeeded: number, failed: number) => string;
  progress: (name: string) => string;
  open: (name: string) => string;
  dismiss: (name: string) => string;
}

export interface ProcessingWidgetProps {
  items: readonly ProcessingItem[];
  onItemClick?: (item: ProcessingItem) => void;
  /** Notification dismissal only. Never cancels a running job. */
  onDismiss?: (item: ProcessingItem) => void;
  /** Whether a finished item may be dismissed, manually or automatically. Every finished item may be by default. */
  canDismiss?: (item: ProcessingItem) => boolean;
  onRetry?: (item: ProcessingItem) => void;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Successful items dismiss after this delay. 0 keeps them until dismissed. */
  autoDismissDelay?: number;
  labels?: Partial<ProcessingWidgetLabels>;
  className?: string;
}
