import type { HTMLAttributes, ReactNode } from "react";
import type { MetricCardVariant, MetricTrend } from "./metric-card";

/**
 * - `"default"`: the cards sit on a `Card variant="panel"`, a tinted panel on the lightest shadow.
 * - `"transparent"`: no panel, the cards sit straight on the page.
 */
export type MetricCardsVariant = "default" | "transparent";

export interface MetricCardsClassNames {
  root?: string;
}

/** One card drawn from `MetricCards`' `items`. */
export interface MetricCardsItem {
  /** Stable React key. */
  key: string;
  label: string;
  /** Ignored when `unavailable` is set. */
  value?: string | number | null;
  /** In-app route the card opens. */
  href?: string;
  icon?: ReactNode;
  description?: string;
  descriptionAdornment?: ReactNode;
  trend?: MetricTrend;
  trendValue?: string;
  /**
   * The count could not be read. The card shows `unavailableLabel` and does
   * not count up, so a failed figure never reads as zero.
   */
  unavailable?: boolean;
}

export interface MetricCardsProps extends HTMLAttributes<HTMLDivElement> {
  /** Panel treatment. Defaults to `"default"`. */
  variant?: MetricCardsVariant;
  /**
   * The most cards on one row (default 4). With fewer cards than this they
   * share the full width (one card fills the row). With more, every row keeps
   * the same column width and the last row is left short rather than
   * stretched. Phones and tablets drop to 1 and 2 columns regardless.
   */
  columns?: number;
  /**
   * Cards to draw. When set, `MetricCards` renders every card itself and
   * `children` is ignored. Omit it to compose `MetricCard` children by hand.
   */
  items?: readonly MetricCardsItem[];
  /** Variant of every card drawn from `items` or as a placeholder (default `"soft"`). */
  cardVariant?: MetricCardVariant;
  /** Draws `placeholderCount` skeleton cards in place of `items` and `children`. */
  loading?: boolean;
  /** Skeleton cards drawn while `loading` (default 4). */
  placeholderCount?: number;
  /** Accessible label of each skeleton card (default "Loading metric"). */
  loadingLabel?: string;
  /** Value shown on an `unavailable` item (default "Unavailable"). */
  unavailableLabel?: string;
  /** Counts each available item value up from zero (default true). */
  animateValues?: boolean;
  classNames?: MetricCardsClassNames;
  className?: string;
  /** Shows the cards at once, without the staggered fade-up. */
  noAnimate?: boolean;
}
