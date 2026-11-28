import type { HTMLAttributes, ReactNode } from "react";
import type { CardVariant } from "./card";

/** One view of a chart card, such as Matrix or By band. */
export interface ChartCardView {
  value: string;
  /** Accessible name, and the visible text unless `icon` is set. */
  label: string;
  /** Renders an icon-only tab; `label` stays its accessible name and tooltip. */
  icon?: ReactNode;
}

export interface ChartCardClassNames {
  root?: string;
  header?: string;
  title?: string;
  description?: string;
  actions?: string;
}

export interface ChartCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** The card's one title. Views never carry a heading of their own. */
  title: string;
  description?: string;
  /** Card surface (default `"default"`). */
  variant?: CardVariant;
  /** Two or more views render a tab switcher in the header; one view renders none. */
  views?: readonly ChartCardView[];
  /** The open view. */
  view?: string;
  onViewChange?: (value: string) => void;
  /** Controls placed before the view tabs, such as a basis `Dropdown` or a View all link. */
  actions?: ReactNode;
  classNames?: ChartCardClassNames;
  className?: string;
  children?: ReactNode;
}
