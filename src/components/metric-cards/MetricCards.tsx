import { Children, forwardRef, useMemo } from "react";
import type { ReactNode } from "react";
import type { MetricCardsProps } from "../../types/metric-cards";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { Card } from "../card/Card";
import { MetricCard } from "../metric-card/MetricCard";
import "./styles/metric-cards.css";

export const MetricCards = /* @__PURE__ */ forwardRef<HTMLDivElement, MetricCardsProps>(
  function MetricCards(
    {
      variant = "default",
      columns = 4,
      items,
      cardVariant = "soft",
      loading = false,
      placeholderCount = 4,
      loadingLabel = "Loading metric",
      unavailableLabel = "Unavailable",
      animateValues = true,
      classNames,
      className,
      style,
      noAnimate,
      children,
      ...props
    },
    ref,
  ) {
    // Loading draws a fixed number of skeletons so the row never collapses and
    // re-flows when the figures arrive; `items` replaces hand-composed children.
    const content = useMemo<ReactNode>(() => {
      if (loading) {
        return Array.from({ length: Math.max(1, Math.floor(placeholderCount)) }, (_, index) => (
          <MetricCard
            key={`placeholder-${index}`}
            variant={cardVariant}
            label={loadingLabel}
            value=""
            loading
            loadingLabel={loadingLabel}
          />
        ));
      }

      if (!items) return children;

      return items.map((item) => {
        const unavailable = item.unavailable || item.value == null;

        return (
          <MetricCard
            key={item.key}
            variant={cardVariant}
            label={item.label}
            value={unavailable ? unavailableLabel : (item.value ?? "")}
            href={item.href}
            icon={item.icon}
            description={item.description}
            descriptionAdornment={item.descriptionAdornment}
            trend={item.trend}
            trendValue={item.trendValue}
            animate={animateValues && !unavailable}
          />
        );
      });
    }, [loading, placeholderCount, cardVariant, loadingLabel, items, children, unavailableLabel, animateValues]);

    // With fewer cards than `columns` they share the row; with more, every row
    // keeps the same column width and the last one is left short.
    const count = Children.toArray(content).length;
    const ceiling = Number.isFinite(columns) ? Math.floor(columns) : 4;
    const used = Math.max(1, Math.min(ceiling, count || 1));

    const rootProps = {
      ref,
      className: cn(
        "nova-metric-cards",
        `nova-metric-cards--${variant}`,
        classNames?.root,
        className,
      ),
      style: {
        "--nova-metric-cards-columns": used,
        ...style,
      },
      "aria-busy": loading || undefined,
      ...noAnimateProps(noAnimate),
      ...props,
    };

    // The default variant is a panel Card; this component only adds the grid
    // that arranges the items inside it.
    return variant === "default" ? (
      <Card variant="panel" {...rootProps}>
        {content}
      </Card>
    ) : (
      <div {...rootProps}>{content}</div>
    );
  },
);
