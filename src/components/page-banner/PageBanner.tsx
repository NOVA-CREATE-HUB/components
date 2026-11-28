import { forwardRef } from "react";
import type { PageBannerProps } from "../../types/page-banner";
import { cn } from "../../utils/cn";
import "./styles/page-banner.css";

/**
 * Plain page-level context card: an icon chip, a title, a supporting
 * sentence and an optional action. No status colour and no dismiss; use
 * `Banner` for a notice that carries a status.
 */
export const PageBanner = /* @__PURE__ */ forwardRef<HTMLDivElement, PageBannerProps>(
  function PageBanner(
    { title, description, icon, action, classNames, className, ...props },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn("nova-page-banner", classNames?.root, className)}
        {...props}
      >
        {icon ? (
          <span
            aria-hidden
            className={cn("nova-page-banner__icon", classNames?.icon)}
          >
            {icon}
          </span>
        ) : null}
        <div className={cn("nova-page-banner__content", classNames?.content)}>
          <div className={cn("nova-page-banner__title", classNames?.title)}>
            {title}
          </div>
          {description ? (
            <div
              className={cn(
                "nova-page-banner__description",
                classNames?.description,
              )}
            >
              {description}
            </div>
          ) : null}
        </div>
        {action ? (
          <div className={cn("nova-page-banner__action", classNames?.action)}>
            {action}
          </div>
        ) : null}
      </div>
    );
  },
);
