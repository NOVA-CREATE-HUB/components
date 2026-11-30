import type { HTMLAttributes, ReactNode } from "react";

/**
 * The six chip colours, and the only ones a chip can have. There is no
 * colour prop and no default: every chip names its meaning.
 */
export type BadgeVariant = "neutral" | "brand" | "success" | "fail" | "info" | "amber";

/** @deprecated Every chip is one size (20px). Ignored. */
export type BadgeSize = "sm" | "md";

export interface BadgeClassNames {
  root?: string;
}

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "style" | "color"> {
  /** Required: neutral, brand, success, fail, info or amber. */
  variant: BadgeVariant;
  /** @deprecated Every chip is one size (20px). Ignored. */
  size?: BadgeSize;
  classNames?: BadgeClassNames;
  className?: string;
  children: ReactNode;
}
