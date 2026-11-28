import type { StatIconProps } from "../../types/stat-icon";
import { cn } from "../../utils/cn";
import "./styles/stat-icon.css";

/** A decorative icon coloured by what a figure means, for a `MetricCard` `descriptionAdornment`. */
export function StatIcon({ icon: Icon, tone = "neutral", size = 16, className }: StatIconProps) {
  return (
    <Icon
      size={size}
      aria-hidden
      className={cn("nova-stat-icon", `nova-stat-icon--${tone} nova-stat-icon--${tone}`, className)}
    />
  );
}
