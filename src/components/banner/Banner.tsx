import { XIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useEffect, useRef, useState } from "react";
import type { BannerProps } from "../../types/banner";
import { cn } from "../../utils/cn";
import "./styles/banner.css";

/**
 * Page-level banner that persists until dismissed. Full width, sits at the
 * top of a page or under a section heading. Replaces `Notice`.
 */
export const Banner = /* @__PURE__ */ forwardRef<HTMLDivElement, BannerProps>(
  function Banner(
    {
      variant = "info",
      appearance = "outlined",
      heading,
      subtext,
      expandLabel = "Read more",
      collapseLabel = "Show less",
      onClose,
      closeLabel = "Dismiss",
      actions,
      classNames,
      className,
      role,
      ...props
    },
    ref,
  ) {
    const subtextRef = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);

    // The subtext is clamped to two lines; the toggle exists only when the
    // clamp actually hides something. Re-measured as the banner resizes.
    // While expanded the answer is already known, so nothing is measured.
    useEffect(() => {
      const el = subtextRef.current;

      if (!el || expanded) return;

      const measure = () => setOverflowing(el.scrollHeight - el.clientHeight > 1);
      measure();

      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(el);

      return () => observer.disconnect();
    }, [subtext, expanded]);

    const toggle = (label: string, next: boolean) => (
      <button
        type="button"
        className={cn("nova-banner__more", classNames?.more)}
        aria-expanded={expanded}
        onClick={() => setExpanded(next)}
      >
        {label}
      </button>
    );

    return (
      <div
        ref={ref}
        role={role ?? (variant === "danger" ? "alert" : "status")}
        className={cn(
          "nova-banner",
          `nova-banner--${variant}`,
          `nova-banner--${appearance}`,
          !heading && "nova-banner--headless",
          classNames?.root,
          className,
        )}
        {...props}
      >
        <div className={cn("nova-banner__accent", classNames?.accent)} aria-hidden />
        <div className={cn("nova-banner__content", classNames?.content)}>
          {heading ? (
            <div className={cn("nova-banner__heading", classNames?.heading)}>
              {heading}
            </div>
          ) : null}
          {subtext ? (
            <div className="nova-banner__subtext-row">
              <div
                ref={subtextRef}
                className={cn(
                  "nova-banner__subtext",
                  !expanded && "nova-banner__subtext--clamped",
                  classNames?.subtext,
                )}
              >
                {/* Collapsed, the toggle floats onto the end of the last
                    visible line, so it has to come before the text. */}
                {!expanded && overflowing ? toggle(expandLabel, true) : null}
                {subtext}
                {expanded ? toggle(collapseLabel, false) : null}
              </div>
            </div>
          ) : null}
        </div>
        {actions || onClose ? (
          <div className={cn("nova-banner__actions", classNames?.actions)}>
            {actions ? <div className="nova-banner__buttons">{actions}</div> : null}
            {onClose ? (
            <button
              type="button"
              className={cn("nova-banner__close", classNames?.close)}
              aria-label={closeLabel}
              onClick={onClose}
            >
              <XIcon size={14} aria-hidden weight="bold" />
            </button>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  },
);
