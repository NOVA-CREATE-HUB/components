import { Children, forwardRef, isValidElement, useMemo } from "react";
import type { ItemCardProps, ItemGridProps } from "../../types/item-browser";
import { cn } from "../../utils/cn";
import { Checkbox } from "../checkbox";
import { ItemGridContext } from "./ItemGridContext";
import "./styles/item-browser.css";

/**
 * A page of items as file tiles, under a heading that says what they are and
 * how many. Loading shows placeholder tiles; no items shows `empty`.
 */
export const ItemGrid = /* @__PURE__ */ forwardRef<HTMLElement, ItemGridProps>(function ItemGrid(
  {
    heading,
    countLabel,
    loading = false,
    skeletonCount = 8,
    empty,
    children,
    listLabel = "Items",
    loadingLabel = "Loading items",
    selection,
    actions,
    bulkActions,
    classNames,
    className,
    ...props
  },
  ref,
) {
  const hasItems = Children.count(children) > 0;

  const selectionActive = useMemo(() => Boolean(
    (selection && selection.checked !== false) ||
    Children.toArray(children).some((child) => isValidElement<ItemCardProps>(child) && child.props.selected),
  ), [children, selection]);

  const context = useMemo(() => ({ selection, bulkActions, selectionActive }), [selection, bulkActions, selectionActive]);

  return (
    <ItemGridContext.Provider value={context}>
    <section
      ref={ref}
      aria-label={heading}
      className={cn("nova-item-grid", classNames?.root, className)}
      {...props}
    >
      <div className={cn("nova-item-grid__header", classNames?.header)}>
        {selection && selectionActive && !loading && hasItems ? <Checkbox checked={selection.checked} onCheckedChange={selection.onCheckedChange} aria-label="Select all items" /> : null}
        <h2 className={cn("nova-item-grid__heading", classNames?.heading)}>{heading}</h2>
        {loading || countLabel === undefined ? null : (
          <span className={cn("nova-item-grid__count", classNames?.count)}>{countLabel}</span>
        )}
      </div>
      {!loading && hasItems ? actions : null}
      {loading ? (
        <output aria-busy="true" className={cn("nova-item-grid__grid", classNames?.grid)}>
          <span className="nova-item-card__sr-only">{loadingLabel}</span>
          {Array.from({ length: skeletonCount }, (_, index) => (
            // Placeholders have no identity beyond their position.
            <span key={index} aria-hidden="true" className="nova-item-grid__skeleton" />
          ))}
        </output>
      ) : hasItems ? (
        <ul aria-label={listLabel} className={cn("nova-item-grid__grid", classNames?.grid)}>
          {children}
        </ul>
      ) : (
        empty
      )}
    </section>
    </ItemGridContext.Provider>
  );
});
