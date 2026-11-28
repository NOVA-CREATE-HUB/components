import type { HTMLAttributes, ReactNode } from "react";

export interface NotificationDockProps extends HTMLAttributes<HTMLDivElement> {
  /** The dock's content, shown above the row once expanded. It scrolls inside the dock. */
  children?: ReactNode;
  /** Unread notifications. The badge shows only while this is above zero. */
  count?: number;
  /** Text in the collapsed row, after the bell and the count. */
  label?: ReactNode;
  /**
   * Called when the bell is pressed. The caller navigates; the dock knows no
   * routes and holds no history.
   */
  onActivate?: () => void;
  /** Expanded state when controlled. */
  expanded?: boolean;
  /** Initial expanded state when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** Called with the next expanded state. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Accessible name of the bell. Default "Open notifications". */
  activateLabel?: string;
  /** Accessible name of the chevron while collapsed. Default "Expand notifications". */
  expandLabel?: string;
  /** Accessible name of the chevron while expanded. Default "Collapse notifications". */
  collapseLabel?: string;
  /** Opens and closes without the height and fade motion. */
  noAnimate?: boolean;
  className?: string;
}
