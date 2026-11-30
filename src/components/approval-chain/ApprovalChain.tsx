import { forwardRef } from "react";
import type {
  ApprovalChainProps,
  ApprovalStatus,
} from "../../types/approval-chain";
import type { BadgeVariant } from "../../types/badge";
import type { TimelineItemMode } from "../../types/timeline";
import { cn } from "../../utils/cn";
import { Badge } from "../badge/Badge";
import { Signature } from "../signature/Signature";
import { Timeline, TimelineData, TimelineItem, TimelineTitle } from "../timeline/Timeline";
import "./styles/approval-chain.css";

const DEFAULT_STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  returned: "Returned",
  skipped: "Skipped",
};

const STATUS_MODE: Record<ApprovalStatus, TimelineItemMode> = {
  pending: "muted",
  approved: "success",
  rejected: "error",
  returned: "warning",
  skipped: "muted",
};

const STATUS_BADGE: Record<ApprovalStatus, BadgeVariant> = {
  pending: "neutral",
  approved: "success",
  rejected: "fail",
  returned: "amber",
  skipped: "neutral",
};

function formatDecidedAt(iso: string, locale: string, timeZone: string, hourCycle: Intl.DateTimeFormatOptions["hourCycle"]): string | null {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
    hourCycle,
  });
}

/**
 * Who has to approve a request, in order, and where each of them stands. The
 * first pending step is marked as the one waiting now. Sign-off steps show
 * the signature they were made with.
 */
export const ApprovalChain = /* @__PURE__ */ forwardRef<HTMLOListElement, ApprovalChainProps>(
  function ApprovalChain(
    {
      steps,
      statusLabels,
      currentLabel = "Awaiting decision",
      locale = "en-GB",
      timeZone = "Africa/Accra",
      hourCycle = "h23",
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const labels = { ...DEFAULT_STATUS_LABELS, ...statusLabels };
    // Nothing waits behind a rejection: the route stopped there.
    const stopped = steps.some((step) => step.status === "rejected");
    const currentIndex = stopped ? -1 : steps.findIndex((step) => step.status === "pending");

    return (
      <Timeline
        ref={ref}
        className={cn("nova-approval-chain", classNames?.root, className)}
        {...props}
      >
        {steps.map((step, index) => {
          const current = index === currentIndex;
          const decided = step.decidedAt ? formatDecidedAt(step.decidedAt, locale, timeZone, hourCycle) : null;

          return (
            <TimelineItem
              key={step.id ?? `${step.role}-${index}`}
              mode={current ? "primary" : STATUS_MODE[step.status]}
              aria-current={current ? "step" : undefined}
              className={cn(
                "nova-approval-chain__step",
                `nova-approval-chain__step--${step.status}`,
                current && "nova-approval-chain__step--current",
                classNames?.step,
              )}
            >
              <div className="nova-approval-chain__head">
                <TimelineTitle as="h4" className={cn("nova-approval-chain__title", classNames?.title)}>
                  {step.name}
                  <span className="nova-approval-chain__role">{step.role}</span>
                </TimelineTitle>
                <Badge
                  size="sm"
                  variant={current ? "brand" : STATUS_BADGE[step.status]}
                  className={classNames?.status}
                >
                  {current ? currentLabel : labels[step.status]}
                </Badge>
              </div>
              {decided ? (
                <TimelineData className={cn("nova-approval-chain__meta", classNames?.meta)}>
                  <time dateTime={step.decidedAt}>{decided}</time>
                </TimelineData>
              ) : null}
              {step.note ? (
                <div className={cn("nova-approval-chain__note", classNames?.note)}>{step.note}</div>
              ) : null}
              {step.signature !== undefined && step.status === "approved" ? (
                <Signature
                  value={step.signature}
                  alt={`Signature of ${step.name}`}
                  height={40}
                  className={cn("nova-approval-chain__signature", classNames?.signature)}
                />
              ) : null}
            </TimelineItem>
          );
        })}
      </Timeline>
    );
  },
);
