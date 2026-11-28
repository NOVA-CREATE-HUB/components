import { Fragment, forwardRef } from "react";
import type { DashboardPageProps } from "../../types/dashboard-page";
import { cn } from "../../utils/cn";
import { DashboardGrid } from "../dashboard-grid/DashboardGrid";
import { MetricCards } from "../metric-cards/MetricCards";
import { QuickActions } from "../quick-actions/QuickActions";
import { SectionActions, SectionDescription, SectionHeader, SectionTitle } from "../section-header/SectionHeader";
import "./styles/dashboard-page.css";

/** A dashboard from data: header, greeting, one notice, metrics, quick actions and card rows. */
export const DashboardPage = /* @__PURE__ */ forwardRef<HTMLDivElement, DashboardPageProps>(function DashboardPage(
  {
    title,
    description,
    actions,
    hero,
    notice,
    metrics,
    metricsLoading = false,
    quickActions,
    quickActionsTitle,
    onQuickAction,
    rows,
    className,
    ...props
  },
  ref,
) {
  return (
    <div ref={ref} className={cn("nova-dashboard-page", className)} {...props}>
      <SectionHeader>
        <div className="nova-dashboard-page__heading">
          <SectionTitle>{title}</SectionTitle>
          {description ? <SectionDescription>{description}</SectionDescription> : null}
        </div>
        {actions ? <SectionActions>{actions}</SectionActions> : null}
      </SectionHeader>

      {hero}

      {notice}

      {metrics || metricsLoading ? <MetricCards items={metrics ?? []} loading={metricsLoading} /> : null}

      {quickActions?.length ? <QuickActions actions={quickActions} title={quickActionsTitle} onAction={onQuickAction} /> : null}

      {rows?.map((row) => (
        <DashboardGrid key={row.key} layout={row.layout}>
          {/* Cards render straight into the grid, so a card that renders nothing leaves the row to its neighbours. */}
          {row.cards.map((card, index) => (
            <Fragment key={index}>{card}</Fragment>
          ))}
        </DashboardGrid>
      ))}
    </div>
  );
});
