import type { Icon } from "@phosphor-icons/react";

/** What a figure means: error for a breach, warning for pressure, success for healthy, info or neutral otherwise. */
export type StatIconTone = "neutral" | "info" | "success" | "warning" | "error";

export interface StatIconProps {
  icon: Icon;
  /** Colour by meaning (default `"neutral"`). */
  tone?: StatIconTone;
  /** Icon size in px (default 16). */
  size?: number;
  className?: string;
}
