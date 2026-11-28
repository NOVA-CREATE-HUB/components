import type { HTMLAttributes } from "react";

export interface RevealIdClassNames {
  root?: string;
  value?: string;
}

export interface RevealIdProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "onCopy"> {
  /** The identifier: a record id, an event id, a hash. Shown only once revealed. */
  value: string;
  /** What the identifier is, as it reads in a sentence: "event ID", "chain hash". */
  label: string;
  /**
   * The record the value belongs to. A new key starts hidden and not copied, and a controlled parent is told through
   * `onRevealedChange(false)`. Defaults to `value`; pass a stable key when the value itself changes on Show, as a
   * masked value replaced by the real one does.
   */
  recordKey?: string;
  /** Starts revealed, on the first render only: another record starts hidden. Uncontrolled. */
  defaultRevealed?: boolean;
  /** Controlled revealed state. */
  revealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /** Called after the value is copied. */
  onCopied?: (value: string) => void;
  classNames?: RevealIdClassNames;
  className?: string;
}
