import type { HTMLAttributes, ReactElement, ReactNode } from "react";

export type MetricTrend = "up" | "down" | "neutral";

export type MetricCardVariant = "default" | "outline" | "bordered" | "soft";

export interface MetricCardClassNames {
  root?: string;
  icon?: string;
  label?: string;
  value?: string;
  description?: string;
  descriptionAdornment?: string;
  trend?: string;
  mark?: string;
}

export interface MetricCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Metric label shown above the value */
  label: string;
  /** The primary metric value */
  value: string | number;
  /** Optional icon displayed alongside the label */
  icon?: ReactNode;
  /** Subtitle or description below the value */
  description?: string;
  /**
   * Arbitrary node (icon, JSX, anything) rendered to the left of the
   * description text, e.g. a trend arrow. Only renders with `description`.
   */
  descriptionAdornment?: ReactNode;
  /**
   * Visual variant.
   * "outline" renders a no-fill, bordered card with chevron trend icons and no +/- prefix.
   * "bordered" renders the same layout as "default" with a 1px border added.
   * "soft" renders a borderless card on a shadow, with the `Card` corner radius
   * and room for an optional watermark (`mark`) bleeding off the bottom-right corner.
   */
  variant?: MetricCardVariant;
  /**
   * `variant="soft"` only: your own watermark element (for example an `<img>`),
   * drawn bleeding off the bottom-right corner. No watermark is bundled, so
   * omitting it (or passing `false`) draws none.
   */
  mark?: ReactElement | false;
  /** Direction of the trend indicator */
  trend?: MetricTrend;
  /** Formatted trend text (e.g. "+12.5%") */
  trendValue?: string;
  /** Enable count-up animation from 0 to the target value on mount and value change */
  animate?: boolean;
  /** Duration of the count-up animation in ms (default: 1500) */
  animationDuration?: number;
  /** Show shimmering skeleton placeholders instead of the label/value/description content */
  loading?: boolean;
  /** Accessible label announced while loading (default: "Loading metric") */
  loadingLabel?: string;
  /**
   * In-app route the card opens. The card renders inside the router adapter's
   * `Link`, so it navigates without a page reload and keeps its full height
   * inside `MetricCards`. Ignored while `loading`.
   */
  href?: string;
  classNames?: MetricCardClassNames;
  className?: string;
}
