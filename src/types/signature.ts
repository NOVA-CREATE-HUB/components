import type { HTMLAttributes, ReactNode } from "react";

/** One sampled point of a stroke, `[x, y]` in the capture box's CSS pixels. */
export type SignaturePoint = readonly [x: number, y: number];

/** One continuous pen-down to pen-up line. */
export type SignatureStroke = readonly SignaturePoint[];

/**
 * A drawn signature as plain JSON, small enough to store in a record's
 * metadata and redrawn exactly by `Signature` wherever the record is shown.
 */
export interface SignatureData {
  /** Format version, so a stored signature still reads after the format changes. */
  version: 1;
  /** Width of the box it was drawn in, in CSS pixels. The points live in this space. */
  width: number;
  /** Height of the box it was drawn in, in CSS pixels. */
  height: number;
  strokes: SignatureStroke[];
  /** When it was drawn, ISO 8601. */
  capturedAt: string;
}

/** Everything `SignaturePad` produces for one drawing. */
export interface SignatureCapture {
  /** The JSON to store. */
  data: SignatureData;
  /** The same drawing as standalone SVG markup. */
  svg: string;
  /** A PNG data URL, or `null` when the browser could not encode the canvas. */
  png: string | null;
}

/**
 * A signature as stored or shown: the JSON from `SignaturePad`, or an image
 * URL (a PNG data URL from an older capture, or a hosted file).
 */
export type SignatureSource = SignatureData | string;

/**
 * What the signature attests. A sign-off on a document (`signature`,
 * `countersignature`, `stamp`) is a different act from granting a request
 * (`approval`), and each is labelled differently under the line.
 */
export type SignatureKind = "signature" | "countersignature" | "approval" | "stamp";

/**
 * One signature on a record, as kept in the record's metadata under
 * `SIGNATURES_METADATA_KEY`. Names and roles are plain strings: the record
 * keeps what was true when it was signed.
 */
export interface SignatureRecord {
  /** Stable id for the entry, when the backend gives one. */
  id?: string;
  /** The signer's full name. */
  name: string;
  /** The signer's role, e.g. `"Director General"`. */
  role: string;
  /** The system the signature was collected in, e.g. `"Governance portal"`. */
  system?: string;
  /** Defaults to `"signature"`. */
  kind?: SignatureKind;
  /** When it was signed, ISO 8601. */
  signedAt?: string;
  signature: SignatureSource;
}

/** A slot on the page: a record, or the same fields with no signature yet. */
export interface SignatureSlot extends Omit<SignatureRecord, "signature"> {
  signature?: SignatureSource;
  /** Approved without a signature: shows the approver's initials as the mark. */
  initialled?: boolean;
  /** The initials to show. Defaults to the first letters of the first and last names. */
  initials?: string;
}

export interface SignaturePadClassNames {
  root?: string;
  surface?: string;
  canvas?: string;
  placeholder?: string;
  baseline?: string;
  footer?: string;
}

export interface SignaturePadProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Called when a stroke ends with the whole drawing, and with `null` when cleared. */
  onChange: (capture: SignatureCapture | null) => void;
  /** Drawing area height in px. Default 180. */
  height?: number;
  /** Ink colour. Default `currentColor`, resolved from the theme's text colour. */
  penColor?: string;
  /** Stroke width in px. Default 3.5. */
  penWidth?: number;
  /** Shown on the empty pad. Default `"Draw the signature here"`. */
  placeholder?: ReactNode;
  /** The clear button's label. Default `"Clear"`. */
  clearLabel?: ReactNode;
  /** Names the drawing surface for assistive tech. Default `"Signature pad"`. */
  "aria-label"?: string;
  disabled?: boolean;
  classNames?: SignaturePadClassNames;
}

/** What `SignaturePopup` hands back when the signer confirms. */
export type SignatureResult =
  | ({ source: "drawn" } & SignatureCapture)
  | { source: "saved"; signature: SignatureSource };

export interface SignaturePopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Called when the signer confirms. The popup stays open so a failed save can
   * be retried: close it from `onOpenChange` or by setting `open` once saved.
   */
  onSign: (result: SignatureResult) => void;
  /** Default `"Sign document"`. */
  title?: ReactNode;
  /** What signing does, e.g. what happens to the record next. */
  description?: ReactNode;
  /** A signature on file. When set it is offered first, with a way to draw a new one. */
  savedSignature?: SignatureSource;
  /** Shown under the pad, e.g. a declaration. */
  children?: ReactNode;
  /** Default `"Sign"`. */
  confirmLabel?: ReactNode;
  /** Default `"Cancel"`. */
  cancelLabel?: ReactNode;
  /** Default `"Draw a new signature"`. */
  redrawLabel?: ReactNode;
  /** Default `"Signature"`. */
  signatureLabel?: ReactNode;
  /** Spinner on the confirm button while the signature is saved. */
  loading?: boolean;
  padHeight?: number;
}

export interface SignatureClassNames {
  root?: string;
}

export interface SignatureProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  value: SignatureSource;
  /** Required: says whose signature it is, e.g. `"Signature of Jane Doe"`. */
  alt: string;
  /** Rendered height in px. Default 64. */
  height?: number;
  /** Ink colour for JSON signatures. Default `currentColor`. */
  color?: string;
  /** Stroke width for JSON signatures, in the capture's px. Default 3.5. */
  strokeWidth?: number;
  classNames?: SignatureClassNames;
}

export interface SignatureBlockClassNames {
  root?: string;
  mark?: string;
  pending?: string;
  initials?: string;
  line?: string;
  name?: string;
  role?: string;
  date?: string;
}

export interface SignatureBlockProps extends HTMLAttributes<HTMLDivElement> {
  /** Who signs, and their signature once they have. */
  entry: SignatureSlot;
  /** Words before the date, per kind. Merged over the English defaults. */
  kindLabels?: Partial<Record<SignatureKind, string>>;
  /** Shown above the line until it is signed. Default `"Awaiting approval"` for an approval, else `"Not yet signed"`. */
  pendingLabel?: ReactNode;
  /** Locale for the date. Default `"en-GB"`. */
  locale?: string;
  classNames?: SignatureBlockClassNames;
}

export interface SignatureGridClassNames {
  root?: string;
  title?: string;
  grid?: string;
  block?: SignatureBlockClassNames;
}

export interface SignatureGridProps extends HTMLAttributes<HTMLElement> {
  signatures: SignatureSlot[];
  /** The heading above the grid. Default `"Signatures"`; pass `null` for none. */
  heading?: ReactNode;
  /** Columns from 640px up. Default 2. One column below that. */
  columns?: 1 | 2 | 3;
  kindLabels?: Partial<Record<SignatureKind, string>>;
  pendingLabel?: ReactNode;
  locale?: string;
  /** Shown when `signatures` is empty. Default `"No signatures yet"`. */
  emptyLabel?: ReactNode;
  classNames?: SignatureGridClassNames;
}
