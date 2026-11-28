import type { HTMLAttributes, MouseEvent, ReactNode } from "react";

export interface ListItemClassNames {
  root?: string;
  icon?: string;
  content?: string;
  heading?: string;
  title?: string;
  meta?: string;
  description?: string;
  body?: string;
  trailing?: string;
  action?: string;
}

export interface ListItemProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "onClick"> {
  /**
   * Makes the whole row clickable. The row gets a hover fill, a pointer cursor
   * and a keyboard-focusable hit area (a real button covering the row), and
   * interactive nodes in `trailing` keep working on top of it.
   */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Main line. */
  title: ReactNode;
  /**
   * Sits inline beside the title and wraps under it when there is no room: a
   * badge, a counter such as `· 56% used`, any node.
   */
  meta?: ReactNode;
  /** Second line under the title, e.g. `Judge · 24 Aug 2026`. */
  description?: ReactNode;
  /** Free content under the description, the full width of the text column. */
  children?: ReactNode;
  /** Icon shown in a round chip on the left. */
  icon?: ReactNode;
  /** Right side: plain text, a badge, a progress bar, a button, any component. */
  trailing?: ReactNode;
  /**
   * Where the trailing slot sits against the text. `"center"` (default) lines
   * it up with the middle of the row; `"start"` pins it to the top line, like a
   * status; `"end"` to the bottom.
   */
  trailingAlign?: "start" | "center" | "end";
  classNames?: ListItemClassNames;
  className?: string;
}
