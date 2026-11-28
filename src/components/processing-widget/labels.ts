import type { ProcessingWidgetLabels } from "../../types/processing-widget";

export const PROCESSING_WIDGET = {
  title: "Processing",
  pending: "Queued",
  processing: "Processing...",
  succeeded: "Completed",
  failed: "Failed",
  failureFallback: "This item could not be processed. Open it to review the problem.",
  expand: "Expand processing panel",
  collapse: "Collapse processing panel",
  dismissFinished: "Dismiss finished items",
  retry: "Try again",
  details: (name: string) => `Show failure details for ${name}`,
  summary: (active: number, succeeded: number, failed: number) => {
    const parts = [];

    if (active) parts.push(`${active} processing`);

    if (succeeded) parts.push(`${succeeded} completed`);

    if (failed) parts.push(`${failed} failed`);

    return parts.join(" · ");
  },
  progress: (name: string) => `Processing progress for ${name}`,
  open: (name: string) => `Open ${name}`,
  dismiss: (name: string) => `Dismiss notification for ${name}`,
} satisfies ProcessingWidgetLabels;
