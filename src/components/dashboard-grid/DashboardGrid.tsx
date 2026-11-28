import { forwardRef } from "react";
import type { DashboardGridProps } from "../../types/dashboard-grid";
import { cn } from "../../utils/cn";
import "./styles/dashboard-grid.css";

/** A dashboard row of cards: equal heights, a lone card fills the row, and a row whose cards all render nothing takes no space. */
export const DashboardGrid = /* @__PURE__ */ forwardRef<HTMLDivElement, DashboardGridProps>(function DashboardGrid(
  { layout = "halves", className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn("nova-dashboard-grid", `nova-dashboard-grid--${layout} nova-dashboard-grid--${layout}`, className)}
      {...props}
    >
      {children}
    </div>
  );
});
