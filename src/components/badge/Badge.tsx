import { forwardRef } from "react";
import type { BadgeProps } from "../../types/badge";
import { cn } from "../../utils/cn";
import "./styles/badge.css";

/**
 * A chip: a short label in one of six fixed colours, named by meaning.
 * `variant` is required and there is no colour prop, so every chip in every
 * product draws from the same palette.
 */
export const Badge = /* @__PURE__ */ forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { variant, size: _size, className, classNames, children, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn("nova-badge", `nova-badge--${variant}`, classNames?.root, className)}
      {...props}
    >
      {children}
    </span>
  );
});
