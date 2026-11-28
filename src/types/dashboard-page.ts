import type { HTMLAttributes, ReactNode } from "react";
import type { DashboardGridLayout } from "./dashboard-grid";
import type { MetricCardsItem } from "./metric-cards";
import type { QuickActionItem } from "./quick-actions";

/** One row of dashboard cards, laid out by `DashboardGrid`. */
export interface DashboardPageRow {
  /** Stable React key. */
  key: string;
  /** Column split on wide screens (default `"halves"`). */
  layout?: DashboardGridLayout;
  /** The row's cards, usually `ChartCard`s and worklists. A card that renders nothing leaves the row. */
  cards: readonly ReactNode[];
}

export interface DashboardPageProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  description?: string;
  /** Header actions, at most two visible; group the rest behind one overflow control. */
  actions?: ReactNode;
  /** A greeting banner under the header, such as `HeroBanner`. */
  hero?: ReactNode;
  /** The page's one notice, under the header and before the metrics. Several states pick the first unmet one; never a notice at the bottom. */
  notice?: ReactNode;
  /** Three or four counts for the reader's role, drawn by `MetricCards`. */
  metrics?: readonly MetricCardsItem[];
  /** Holds the metric strip at placeholder cards while its figures load. */
  metricsLoading?: boolean;
  /** Shortcuts the reader is permitted to use, drawn by `QuickActions`. */
  quickActions?: QuickActionItem[];
  /** Quick actions heading (default "Quick actions"). */
  quickActionsTitle?: string;
  onQuickAction?: (id: string) => void;
  /** Card rows: charts, worklists and panels. */
  rows?: readonly DashboardPageRow[];
  className?: string;
}
