import type { ProcessingStatus } from "../../types/processing-widget";

interface StatusIconProps {
  status: ProcessingStatus;
  progress?: number;
  label?: string;
}

export function StatusIcon({ status, progress, label }: StatusIconProps) {
  const active = status === "pending" || status === "processing";
  // Byte transfer can reach 100 before filing succeeds; keep that wait indeterminate.
  const value = active && progress !== undefined && progress < 100 ? progress : undefined;

  return (
    <svg className={`nova-processing-widget__status nova-processing-widget__status--${status}`} viewBox="0 0 24 24"
      role={label ? "progressbar" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      aria-valuemin={label ? 0 : undefined} aria-valuemax={label ? 100 : undefined} aria-valuenow={label ? value : undefined}
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle className="nova-processing-widget__status-circle" cx="12" cy="12" r="9" />
      {status === "succeeded" ? (
        <path className="nova-processing-widget__status-mark" pathLength="1" d="m7.5 12 3 3 6-6" />
      ) : status === "failed" ? (
        <g className="nova-processing-widget__status-mark">
          <path d="M12 7v6" /><circle cx="12" cy="16.5" r=".6" fill="currentColor" stroke="none" />
        </g>
      ) : value !== undefined ? (
        <circle className="nova-processing-widget__status-progress" cx="12" cy="12" r="9" pathLength="100"
          strokeDasharray="100" strokeDashoffset={100 - value} transform="rotate(-90 12 12)" />
      ) : (
        <path className="nova-processing-widget__status-spinner" d="M12 3a9 9 0 0 1 9 9" />
      )}
    </svg>
  );
}
