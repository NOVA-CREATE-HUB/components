import { forwardRef, useCallback, useId } from "react";
import type { ChartCardProps } from "../../types/chart-card";
import { cn } from "../../utils/cn";
import { Card, CardActions, CardHeader, CardTitle } from "../card/Card";
import { Tabs, TabsList, TabsTrigger } from "../tabs";
import "./styles/chart-card.css";

/** A dashboard chart's card: one title, every control and the view tabs in the header, the chart straight in the body. */
export const ChartCard = /* @__PURE__ */ forwardRef<HTMLDivElement, ChartCardProps>(function ChartCard(
  { title, description, variant, views, view, onViewChange, actions, classNames, className, children, ...props },
  ref,
) {
  const changeView = useCallback((next: string) => onViewChange?.(next), [onViewChange]);
  const switcher = views && views.length > 1;
  const bodyId = useId();

  return (
    <Card ref={ref} variant={variant} className={cn("nova-chart-card", classNames?.root, className)} {...props}>
      <CardHeader spacing="compact" className={cn("nova-chart-card__header", classNames?.header)}>
        <div className="nova-chart-card__heading">
          <CardTitle className={cn("nova-chart-card__title", classNames?.title)}>{title}</CardTitle>
          {description ? (
            <p className={cn("nova-chart-card__description", classNames?.description)}>
              {description}
            </p>
          ) : null}
        </div>
        {actions || switcher ? (
          <CardActions className={cn("nova-chart-card__actions", classNames?.actions)}>
            {actions}
            {switcher ? (
              <Tabs className="nova-chart-card__views" value={view} onValueChange={changeView}>
                <TabsList className="nova-chart-card__views-list">
                  {views.map((entry) => (
                    <TabsTrigger
                      key={entry.value}
                      value={entry.value}
                      aria-controls={bodyId}
                      aria-label={entry.icon ? entry.label : undefined}
                      title={entry.icon ? entry.label : undefined}
                    >
                      {entry.icon ?? entry.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            ) : null}
          </CardActions>
        ) : null}
      </CardHeader>
      {/* The view tabs control this body; it adds no padding of its own. */}
      <div id={bodyId} className="nova-chart-card__body">
        {children}
      </div>
    </Card>
  );
});
