import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from "@phosphor-icons/react/ssr";
import { z } from "zod";
import { catalogValue } from "../../utils/catalogValue";
import { forwardRef, isValidElement, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { MetricCardProps, MetricTrend } from "../../types/metric-card";
import { getRouterAdapter } from "../../adapters/registry";
import { cn } from "../../utils/cn";
import { MARKS, pickMark } from "./marks";
import "./styles/metric-card.css";

const trendIcons: Record<MetricTrend, typeof ArrowUpIcon> = {
  up: ArrowUpIcon,
  down: ArrowDownIcon,
  neutral: MinusIcon,
};

// Outline variant uses literal triangle/dash glyphs instead of icon components.
const outlineTrendGlyphs: Record<MetricTrend, string> = {
  up: "▲",
  down: "▼",
  neutral: "-",
};

interface ParsedValue {
  num: number;
  prefix: string;
  suffix: string;
  decimals: number;
  localeFormat: boolean;
}

function parseValueForAnimation(value: string | number): ParsedValue | null {
  const numeric = z.number().safeParse(value);

  if (numeric.success) {
    return {
      num: numeric.data,
      prefix: "",
      suffix: "",
      decimals: 0,
      localeFormat: false,
    };
  }

  const text = z.string().parse(value);
  const cleaned = text.replace(/,/g, "");
  const hadCommas = text !== cleaned;
  const match = cleaned.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);

  if (!match) return null;

  return {
    num: parseFloat(match[2]),
    prefix: match[1],
    suffix: match[3],
    decimals: match[2].split(".")[1]?.length ?? 0,
    localeFormat: hadCommas,
  };
}

/** Wraps a card in the router's Link. Only mounted with an `href`, so a card without one needs no router. */
function MetricCardLink({ to, children }: { to: string; children: ReactNode }) {
  const { Link } = getRouterAdapter();

  return (
    <Link to={to} className="nova-metric-card-link">
      {children}
    </Link>
  );
}

export const MetricCard = /* @__PURE__ */ forwardRef<HTMLDivElement, MetricCardProps>(
  function MetricCard(
    {
      label,
      value,
      icon,
      description,
      descriptionAdornment,
      variant = "default",
      mark,
      trend,
      trendValue,
      animate = false,
      animationDuration = 1500,
      loading = false,
      loadingLabel = "Loading metric",
      href,
      className,
      classNames,
      ...props
    },
    ref,
  ) {
    const isOutline = variant === "outline";

    const markNode = useMemo(() => {
      if (variant !== "soft" || mark === false) return null;

      if (isValidElement(mark)) return mark;

      const markName = z.string().safeParse(mark);
      const image = markName.success ? catalogValue(MARKS, markName.data) : undefined;

      return <img src={image ?? MARKS[pickMark(label)]} alt="" aria-hidden />;
    }, [variant, mark, label]);

    const TrendIcon = trend && !isOutline ? trendIcons[trend] : null;
    const trendGlyph = trend && isOutline ? outlineTrendGlyphs[trend] : null;

    // Outline variant drops the leading +/- from the trend value.

    const displayTrendValue =
      isOutline && trendValue ? trendValue.replace(/^[+-]/, "") : trendValue;

    const parsed = useMemo(
      () => (animate ? parseValueForAnimation(value) : null),
      [animate, value],
    );

    const [animatedNum, setAnimatedNum] = useState(0);

    useEffect(() => {
      if (!parsed) {
        setAnimatedNum(0);

        return;
      }

      const from = 0;
      const to = parsed.num;

      if (from === to) {
        setAnimatedNum(to);

        return;
      }

      const startTime = performance.now();
      let rafId: number;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / animationDuration, 1);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - progress, 3);
        setAnimatedNum(from + (to - from) * eased);

        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };

      rafId = requestAnimationFrame(step);

      return () => cancelAnimationFrame(rafId);
    }, [parsed, animationDuration]);

    let displayValue: string | number = value;

    if (parsed) {
      const formatted = parsed.localeFormat
        ? animatedNum.toLocaleString("en-US", {
            minimumFractionDigits: parsed.decimals,
            maximumFractionDigits: parsed.decimals,
          })
        : animatedNum.toFixed(parsed.decimals);

      displayValue = `${parsed.prefix}${formatted}${parsed.suffix}`;
    }

    const card = (
      <div
        ref={ref}
        className={cn(
          "nova-metric-card",
          `nova-metric-card--${variant} nova-metric-card--${variant}`,
          loading && "nova-metric-card--loading",
          classNames?.root,
          className,
        )}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <span className="nova-metric-card__sr-only" role="status">
            {loadingLabel}
          </span>
        ) : null}

        <div className="nova-metric-card__header" aria-hidden={loading || undefined}>
          {icon ? (
            loading ? (
              <span className="nova-skeleton nova-metric-card__skeleton-icon" />
            ) : (
              <span className={cn("nova-metric-card__icon", classNames?.icon)}>
                {icon}
              </span>
            )
          ) : null}
          {loading ? (
            <span className="nova-skeleton nova-metric-card__skeleton-label" />
          ) : (
            <span className={cn("nova-metric-card__label", classNames?.label)}>
              {label}
            </span>
          )}
        </div>

        <div
          className="nova-metric-card__value-row"
          aria-hidden={loading || undefined}
        >
          {loading ? (
            <span className="nova-skeleton nova-metric-card__skeleton-value" />
          ) : (
            <span className={cn("nova-metric-card__value", classNames?.value)}>
              {displayValue}
            </span>
          )}

          {trend && trendValue ? (
            loading ? (
              <span className="nova-skeleton nova-metric-card__skeleton-trend" />
            ) : (
              <span
                className={cn(
                  "nova-metric-card__trend",
                  `nova-metric-card__trend--${trend} nova-metric-card__trend--${trend}`,
                  classNames?.trend,
                )}
              >
                {TrendIcon ? (
                  <TrendIcon size={14} aria-hidden weight="bold" />
                ) : null}
                {trendGlyph ? (
                  <span className="nova-metric-card__trend-glyph" aria-hidden>
                    {trendGlyph}
                  </span>
                ) : null}
                {displayTrendValue}
              </span>
            )
          ) : null}
        </div>

        {description ? (
          loading ? (
            <span
              className="nova-skeleton nova-metric-card__skeleton-description"
              aria-hidden
            />
          ) : (
            <span
              className={cn(
                "nova-metric-card__description",
                descriptionAdornment != null &&
                  "nova-metric-card__description--with-adornment",
                classNames?.description,
              )}
            >
              {descriptionAdornment ? (
                <span
                  className={cn(
                    "nova-metric-card__description-adornment",
                    classNames?.descriptionAdornment,
                  )}
                  aria-hidden
                >
                  {descriptionAdornment}
                </span>
              ) : null}
              {description}
            </span>
          )
        ) : null}

        {markNode ? (
          <span
            className={cn("nova-metric-card__mark", classNames?.mark)}
            aria-hidden
          >
            {markNode}
          </span>
        ) : null}
      </div>
    );

    return href && !loading ? <MetricCardLink to={href}>{card}</MetricCardLink> : card;
  },
);
