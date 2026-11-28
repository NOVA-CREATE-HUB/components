import type { HTMLAttributes } from "react";

export type DotsLoaderSize = "sm" | "md" | "lg";

export interface DotsLoaderClassNames {
  root?: string;
  dot?: string;
}

export interface DotsLoaderProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
  /** Dot colour. Any CSS colour; defaults to the surrounding text colour. */
  color?: string;
  /** Dot size: 6px, 8px or 12px. */
  size?: DotsLoaderSize;
  /** Text announced to screen readers while it is on screen. */
  label?: string;
  classNames?: DotsLoaderClassNames;
  className?: string;
}
