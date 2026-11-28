import { forwardRef } from "react";
import type { EmptyStateProps } from "../../types/empty-state";
import { cn } from "../../utils/cn";
import defaultIllustration from "./assets/empty-state-illustration.svg?no-inline";
import "./styles/empty-state.css";

/**
 * Empty state for tables and list-like surfaces: headers stay rendered by
 * the parent, this fills the empty body with the illustration, a
 * configurable title/description, and an optional action slot.
 */
export const EmptyState = /* @__PURE__ */ forwardRef<HTMLDivElement, EmptyStateProps>(
  function EmptyState(
    {
      illustration,
      icon,
      title,
      description,
      action,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          "nova-empty-state",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {illustration !== undefined ? (
          illustration ? (
            <div
              className={cn("nova-empty-state__illustration", classNames?.illustration)}
              aria-hidden
            >
              {illustration}
            </div>
          ) : null
        ) : icon ? (
          <div
            className={cn("nova-empty-state__medallion", classNames?.icon)}
            aria-hidden
          >
            {icon}
          </div>
        ) : (
          <div
            className={cn("nova-empty-state__illustration", classNames?.illustration)}
            aria-hidden
          >
            <img src={defaultIllustration} alt="" />
          </div>
        )}
        <div className={cn("nova-empty-state__title", classNames?.title)}>
          {title}
        </div>
        {description ? (
          <div
            className={cn("nova-empty-state__description", classNames?.description)}
          >
            {description}
          </div>
        ) : null}
        {action ? (
          <div className={cn("nova-empty-state__action", classNames?.action)}>
            {action}
          </div>
        ) : null}
      </div>
    );
  },
);
