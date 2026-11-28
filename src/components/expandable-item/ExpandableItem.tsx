import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import {
  forwardRef,
  useCallback,
  useId,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import type { ExpandableItemProps } from "../../types/expandable-item";
import { cn } from "../../utils/cn";
import "./styles/expandable-item.css";

/**
 * Expandable list item: header click opens, only the chevron folds back.
 * Interactive header children never toggle.
 */
export const ExpandableItem = /* @__PURE__ */ forwardRef<HTMLDivElement, ExpandableItemProps>(
  function ExpandableItem(
    {
      title,
      trailing,
      children,
      expanded: expandedProp,
      defaultExpanded = false,
      onExpandedChange,
      togglePosition = "left",
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const itemId = useId();
    const toggleId = `${itemId}-toggle`;
    const contentId = `${itemId}-content`;

    const [uncontrolledExpanded, setUncontrolledExpanded] =
      useState(defaultExpanded);

    const expanded = expandedProp ?? uncontrolledExpanded;

    const setExpanded = useCallback(
      (next: boolean) => {
        if (expandedProp === undefined) {
          setUncontrolledExpanded(next);
        }

        onExpandedChange?.(next);
      },
      [expandedProp, onExpandedChange],
    );

    const toggle = useCallback(() => {
      setExpanded(!expanded);
    }, [expanded, setExpanded]);

    const handleHeaderClick = useCallback(
      (event: ReactMouseEvent<HTMLDivElement>) => {
        if (expanded) return;
        const target = event.target instanceof HTMLElement ? event.target : null;

        if (
          target?.closest?.(
            "button, a, [role='button'], input, select, textarea, [contenteditable]",
          )
        ) {
          return;
        }

        setExpanded(true);
      },
      [expanded, setExpanded],
    );

    const handleToggleClick = useCallback(
      (event: ReactMouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        toggle();
      },
      [toggle],
    );

    return (
      <div
        ref={ref}
        className={cn(
          "nova-expandable-item",
          expanded && "nova-expandable-item--expanded",
          togglePosition === "right" && "nova-expandable-item--toggle-right",
          classNames?.root,
          className,
        )}
        {...props}
      >
        <div
          className={cn(
            "nova-expandable-item__header",
            !expanded && "nova-expandable-item__header--collapsed",
            classNames?.header,
          )}
          onClick={handleHeaderClick}
        >
          <button
            type="button"
            id={toggleId}
            className={cn(
              "nova-expandable-item__toggle",
              classNames?.toggle,
            )}
            aria-expanded={expanded}
            aria-controls={contentId}
            aria-label={expanded ? "Collapse" : "Expand"}
            onClick={handleToggleClick}
          >
            <CaretDownIcon size={16} aria-hidden />
          </button>
          {title != null ? (
            <span
              className={cn(
                "nova-expandable-item__title",
                classNames?.title,
              )}
            >
              {title}
            </span>
          ) : null}
          {trailing ? (
            <span
              className={cn(
                "nova-expandable-item__trailing",
                classNames?.trailing,
              )}
            >
              {trailing}
            </span>
          ) : null}
        </div>
        <div
          id={contentId}
          role="region"
          aria-labelledby={toggleId}
          className={cn(
            "nova-expandable-item__content",
            classNames?.content,
          )}
          data-state={expanded ? "expanded" : "collapsed"}
          inert={!expanded}
        >
          <div className="nova-expandable-item__content-inner">
            <div
              className={cn(
                "nova-expandable-item__panel",
                classNames?.panel,
              )}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  },
);
