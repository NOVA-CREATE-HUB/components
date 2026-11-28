import { forwardRef, useId } from "react";
import type { ListItemProps } from "../../types/list-item";
import { cn } from "../../utils/cn";
import "./styles/list-item.css";

/**
 * List row with a slot for everything: an icon chip, a title with something
 * inline beside it, a description, free content under that, and a right-hand
 * slot that takes text or any component. It never expands; use
 * `ExpandableItem` for a row that folds open.
 */
export const ListItem = /* @__PURE__ */ forwardRef<HTMLDivElement, ListItemProps>(
  function ListItem(
    {
      title,
      meta,
      description,
      children,
      icon,
      trailing,
      trailingAlign = "center",
      onClick,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();

    return (
      <div
        ref={ref}
        className={cn(
          "nova-list-item",
          onClick && "nova-list-item--interactive",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {onClick ? (
          <button
            type="button"
            className={cn("nova-list-item__action", classNames?.action)}
            aria-labelledby={titleId}
            onClick={onClick}
          />
        ) : null}
        {icon ? (
          <span
            aria-hidden
            className={cn("nova-list-item__icon", classNames?.icon)}
          >
            {icon}
          </span>
        ) : null}
        <div className={cn("nova-list-item__content", classNames?.content)}>
          <div className={cn("nova-list-item__heading", classNames?.heading)}>
            <div
              id={titleId}
              className={cn("nova-list-item__title", classNames?.title)}
            >
              {title}
            </div>
            {meta ? (
              <div className={cn("nova-list-item__meta", classNames?.meta)}>
                {meta}
              </div>
            ) : null}
          </div>
          {description ? (
            <div
              className={cn(
                "nova-list-item__description",
                classNames?.description,
              )}
            >
              {description}
            </div>
          ) : null}
          {children ? (
            <div className={cn("nova-list-item__body", classNames?.body)}>
              {children}
            </div>
          ) : null}
        </div>
        {trailing ? (
          <div
            className={cn(
              "nova-list-item__trailing",
              `nova-list-item__trailing--${trailingAlign}`,
              classNames?.trailing,
            )}
          >
            {trailing}
          </div>
        ) : null}
      </div>
    );
  },
);
