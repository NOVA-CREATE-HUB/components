import type { HTMLAttributes, ReactNode } from "react";
import type { ApprovalStep } from "./approval-chain";
import type { SignatureGridProps, SignatureSlot } from "./signature";

export interface OfficialDocumentClassNames {
  root?: string;
  toolbar?: string;
  sheet?: string;
  letterhead?: string;
  logo?: string;
  issuer?: string;
  subtitle?: string;
  title?: string;
  body?: string;
  signatures?: string;
  approvals?: string;
  footer?: string;
}

export interface OfficialDocumentProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** The issuing body, in the letterhead, e.g. `"NOVA CREATE HUB"`. */
  issuer: ReactNode;
  /** The line under the issuer, e.g. `"NOVA CREATE HUB · Official record of minutes"`. */
  subtitle?: ReactNode;
  /** The crest, as an image URL. */
  logoSrc?: string;
  /** The crest as your own element, when an image URL will not do. Wins over `logoSrc`. */
  logo?: ReactNode;
  /** A faint mark behind the body, as an image URL. */
  watermark?: string;
  /** A heading above the body, e.g. `"Minutes of the 12th Council meeting"`. */
  title?: ReactNode;
  /** The document body. Headings, paragraphs and lists are styled as a printed record. */
  children: ReactNode;
  /** The signing lines at the foot. Omit for a document with no signatures. */
  signatures?: SignatureSlot[];
  /** Passed through to the signature grid: heading, columns, labels. */
  signatureGridProps?: Omit<SignatureGridProps, "signatures">;
  /**
   * The approval route, from `ApprovalChain`'s steps. Shown as a grid on the
   * last page: each approver's signature, or their initials when they approved
   * without signing, and the approvals still waiting.
   */
  approvals?: ApprovalStep[];
  /** Passed through to the approvals grid. The heading defaults to `"Approvals"`. */
  approvalGridProps?: Omit<SignatureGridProps, "signatures">;
  /** The line at the very bottom, e.g. the archive reference. */
  footer?: ReactNode;
  /** Shows a back link above the sheet. */
  onBack?: () => void;
  /** Default `"Back"`. */
  backLabel?: ReactNode;
  /** The print button above the sheet. Default `true`. */
  printable?: boolean;
  /** Default `"Print / Save as PDF"`. */
  printLabel?: ReactNode;
  /** More controls beside the print button. */
  toolbarActions?: ReactNode;
  classNames?: OfficialDocumentClassNames;
}
