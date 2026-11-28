import type { OlHTMLAttributes, ReactNode } from "react";
import type { SignatureSource } from "./signature";

/**
 * Where one approver stands. `returned` sends the request back for changes;
 * `skipped` is a step the route did not need.
 */
export type ApprovalStatus = "pending" | "approved" | "rejected" | "returned" | "skipped";

export interface ApprovalStep {
  /** Stable id, when the backend gives one. */
  id?: string;
  /** The approver's name, or who the step waits for while it is pending. */
  name: string;
  /** Their role, e.g. `"Registrar"`. */
  role: string;
  status: ApprovalStatus;
  /** When they decided, ISO 8601. */
  decidedAt?: string;
  /** Their note: a reason to reject or return, or a condition on approval. */
  note?: ReactNode;
  /** Set on steps that are a sign-off. The mark is drawn beside the decision. */
  signature?: SignatureSource;
}

export interface ApprovalChainClassNames {
  root?: string;
  step?: string;
  title?: string;
  status?: string;
  meta?: string;
  note?: string;
  signature?: string;
}

export interface ApprovalChainProps extends Omit<OlHTMLAttributes<HTMLOListElement>, "children"> {
  /** The route, in order. The first pending step is the one waiting now. */
  steps: ApprovalStep[];
  /** Badge words per status. Merged over the English defaults. */
  statusLabels?: Partial<Record<ApprovalStatus, string>>;
  /** The badge on the step waiting now. Default `"Awaiting decision"`. */
  currentLabel?: string;
  /** Locale for dates. Default `"en-GB"`. */
  locale?: string;
  /** Decision timestamp zone. Default Africa/Accra. */
  timeZone?: string;
  /** Clock convention. Default h23 (00:00 to 23:59). */
  hourCycle?: Intl.DateTimeFormatOptions["hourCycle"];
  classNames?: ApprovalChainClassNames;
}
