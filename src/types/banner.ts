import type { HTMLAttributes, ReactNode } from "react";

export type BannerVariant = "info" | "success" | "warning" | "danger";

/**
 * - `"outlined"` (default): transparent surface, status-coloured border, soft shadow.
 * - `"filled"`: status-tinted surface with no border or shadow.
 */
export type BannerAppearance = "outlined" | "filled";

export interface BannerClassNames {
  root?: string;
  accent?: string;
  content?: string;
  heading?: string;
  subtext?: string;
  /** The "Read more" / "Show less" toggle on a long subtext. */
  more?: string;
  /** The row holding `actions` and the close button. */
  actions?: string;
  close?: string;
}

/**
 * A banner is one short message. `heading` and `subtext` are text only; the
 * buttons that act on the message go in `actions`, beside the dismiss.
 */
export interface BannerProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * Colour meaning. The border (or tint) and accent bar carry the same
   * status; colour is never the only signal.
   * Defaults to `"info"`.
   */
  variant?: BannerVariant;
  /** Surface treatment. Defaults to `"outlined"`. */
  appearance?: BannerAppearance;
  /**
   * Heading line (14px). Almost never needed: leave it out and put the
   * message in `subtext`, which then reads as the main line. Add a heading
   * only when the banner carries a distinct title above a longer
   * explanation.
   */
  heading?: string;
  /**
   * The message. Under a `heading` it is supporting text (12px); without
   * one it is the main line (14px). Capped at two lines (a max height, not
   * a fixed one: a short message stays short); when it runs longer, an
   * inline "Read more" toggle expands it in place.
   */
  subtext?: string;
  /** Label of the toggle that expands a long subtext. Defaults to "Read more". */
  expandLabel?: string;
  /** Label of the toggle that collapses it again. Defaults to "Show less". */
  collapseLabel?: string;
  /**
   * Dismiss handler. The ✕ close button renders only when this is
   * provided — it is its own button with its own action.
   */
  onClose?: () => void;
  /** Accessible label for the close button. Defaults to "Dismiss". */
  closeLabel?: string;
  /**
   * One or more buttons that act on the message ("Upload payment evidence",
   * "Pay now"), shown at the right of the banner and wrapped under the text
   * on a narrow screen. Pass library `Button`s; the primary action goes last.
   */
  actions?: ReactNode;
  classNames?: BannerClassNames;
  className?: string;
}
