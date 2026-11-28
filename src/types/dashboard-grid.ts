import type { HTMLAttributes, ReactNode } from "react";

/**
 * - `"wide-narrow"`: two columns at two thirds and one third.
 * - `"halves"`: two equal columns.
 * - `"full"`: one column.
 */
export type DashboardGridLayout = "wide-narrow" | "halves" | "full";

export interface DashboardGridProps extends HTMLAttributes<HTMLDivElement> {
  /** Column split on wide screens (default `"halves"`). Below 1024px every layout is one column. */
  layout?: DashboardGridLayout;
  className?: string;
  children?: ReactNode;
}
