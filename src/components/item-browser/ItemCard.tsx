import { DotsThreeIcon, FileTextIcon, LockSimpleIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useCallback, useContext, useMemo, useRef, useState } from "react";
import { getRouterAdapter } from "../../adapters/registry";
import type { ItemCardProps } from "../../types/item-browser";
import { cn } from "../../utils/cn";
import { Avatar } from "../avatar/Avatar";
import { Checkbox } from "../checkbox";
import { Popover, PopoverAnchor, PopoverContent, PopoverPortal, PopoverTrigger } from "../popover";
import "../popover/styles/actions-menu.css";
import { FileTypeIcon } from "./FileTypeIcon";
import { fileKindOf } from "./fileKind";
import { ItemGridContext } from "./ItemGridContext";
import "./styles/item-browser.css";

/**
 * One item as a file-browser tile: its format and title, a preview, who it
 * belongs to and its reference. The title is the link and the whole card is
 * its click target; the actions menu sits above that link.
 */
export const ItemCard = /* @__PURE__ */ forwardRef<HTMLLIElement, ItemCardProps>(function ItemCard(
  {
    title,
    to,
    file,
    icon,
    previewSrc,
    previewLoading = false,
    restricted = false,
    restrictedLabel = "Restricted",
    owner,
    meta,
    reference,
    actions,
    menuActions,
    selected = false,
    onSelectedChange,
    onContextMenu,
    onKeyDown,
    classNames,
    className,
    ...props
  },
  ref,
) {
  const { Link } = getRouterAdapter();
  // A preview the browser cannot decode falls back to the format placeholder, never a broken image.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showPreview = !restricted && previewSrc !== undefined && previewSrc !== failedSrc;
  const shownTitle = restricted ? restrictedLabel : title;
  const [menuOpen, setMenuOpen] = useState(false);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const anchor = useMemo(() => ({ current: { getBoundingClientRect: () => new DOMRect(point?.x, point?.y, 0, 0) } }), [point]);
  const grid = useContext(ItemGridContext);
  const hasMenu = Boolean(onSelectedChange || menuActions?.length || grid.selection || grid.bulkActions?.length);

  const choose = useCallback((action: () => void) => {
    setMenuOpen(false);
    action();
  }, []);

  const changeOpen = useCallback((open: boolean) => {
    setMenuOpen(open);

    if (!open) setPoint(null);
  }, []);

  return (
    <Popover open={menuOpen} onOpenChange={changeOpen}>
    <li
      ref={ref}
      className={cn(
        "nova-item-card",
        restricted && "nova-item-card--restricted",
        selected && "nova-item-card--selected",
        classNames?.root,
        className,
      )}
      {...props}
      onContextMenu={(event) => {
        onContextMenu?.(event);

        if (!hasMenu || event.defaultPrevented) return;
        event.preventDefault();
        setPoint({ x: event.clientX, y: event.clientY });
        setMenuOpen(true);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);

        if (!hasMenu || event.defaultPrevented || !(event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))) return;
        event.preventDefault();
        const bounds = event.currentTarget.getBoundingClientRect();
        setPoint({ x: bounds.left, y: bounds.top });
        setMenuOpen(true);
      }}
    >
      <div className={cn("nova-item-card__header", classNames?.header)}>
        {onSelectedChange && (selected || grid.selectionActive) ? <Checkbox className="nova-item-card__selection" checked={selected} onCheckedChange={onSelectedChange} aria-label={`Select ${shownTitle}`} /> : null}
        <span className="nova-item-card__icon">
          {restricted ? (
            <LockSimpleIcon aria-hidden="true" />
          ) : icon ? (
            icon
          ) : file ? (
            <FileTypeIcon file={file} size={20} />
          ) : (
            <FileTextIcon aria-hidden="true" />
          )}
        </span>
        <Link to={to} title={shownTitle} className={cn("nova-item-card__title", classNames?.title)}>
          {shownTitle}
        </Link>
        {actions ? <div className="nova-item-card__actions">{actions}</div> : null}
        {hasMenu ? <div className="nova-item-card__actions">
          {point ? <PopoverAnchor virtualRef={anchor} /> : null}
          <PopoverTrigger ref={triggerRef} className="nova-table__actions-trigger" aria-label={`Actions for ${shownTitle}`} onClick={() => setPoint(null)}>
            <DotsThreeIcon size={20} aria-hidden="true" />
          </PopoverTrigger>
          <PopoverPortal>
            <PopoverContent className="nova-table__actions-menu" aria-label={`Actions for ${shownTitle}`} align="end" sideOffset={4} onCloseAutoFocus={(event) => {
              event.preventDefault();
              triggerRef.current?.focus();
            }}>
              {onSelectedChange ? <button type="button" className="nova-table__actions-item" onClick={() => choose(() => onSelectedChange(!selected))}>{selected ? "Deselect" : "Select"}</button> : null}
              {menuActions?.map((action) => <button key={action.id} type="button" disabled={action.disabled} className={cn("nova-table__actions-item", action.variant === "destructive" && "nova-table__actions-item--destructive")} onClick={() => choose(action.onClick)}>{action.icon}{action.label}</button>)}
              {grid.selection || grid.bulkActions?.length ? <>
                <div className="nova-table__actions-separator" />
                <div className="nova-table__actions-section-label">Bulk actions</div>
                {grid.selection ? <button type="button" className="nova-table__actions-item" onClick={() => choose(() => grid.selection?.onCheckedChange(grid.selection.checked !== true))}>{grid.selection.checked === true ? "Deselect all" : "Select all"}</button> : null}
                {grid.bulkActions?.map((action) => <button key={action.id} type="button" disabled={action.disabled} className={cn("nova-table__actions-item", action.variant === "destructive" && "nova-table__actions-item--destructive")} onClick={() => choose(action.onClick)}>{action.icon}{action.label}</button>)}
              </> : null}
            </PopoverContent>
          </PopoverPortal>
        </div> : null}
      </div>

      <div className={cn("nova-item-card__preview", classNames?.preview)}>
        {restricted ? (
          <span className="nova-item-card__placeholder">
            <LockSimpleIcon aria-hidden="true" className="nova-item-card__placeholder-icon" />
            <span>{restrictedLabel}</span>
          </span>
        ) : showPreview ? (
          <img
            src={previewSrc}
            alt={`Preview of ${title}`}
            className="nova-item-card__image"
            onError={() => setFailedSrc(previewSrc ?? null)}
          />
        ) : previewLoading ? (
          <span
            role="img"
            aria-label={`Loading preview of ${title}`}
            className="nova-item-card__loading"
          />
        ) : (
          <span className="nova-item-card__placeholder">
            {file ? (
              <>
                <FileTypeIcon file={file} size={56} />
                <span>{fileKindOf(file).label}</span>
              </>
            ) : (
              <>
                <FileTextIcon aria-hidden="true" className="nova-item-card__placeholder-icon" />
                <span>No files</span>
              </>
            )}
          </span>
        )}
      </div>

      {owner || meta || reference ? (
        <div className={cn("nova-item-card__footer", classNames?.footer)}>
          {restricted ? (
            <span className="nova-item-card__lock-avatar" aria-hidden="true">
              <LockSimpleIcon />
            </span>
          ) : owner ? (
            <Avatar name={owner} size="xs" aria-hidden="true" />
          ) : null}
          <span className="nova-item-card__meta">
            {restricted ? (
              <span className="nova-item-card__meta-line">{restrictedLabel}</span>
            ) : meta ? (
              <span className="nova-item-card__meta-line" title={owner}>
                {owner ? <span className="nova-item-card__sr-only">{`From ${owner}. `}</span> : null}
                {meta}
              </span>
            ) : null}
            {reference ? <span className="nova-item-card__reference">{reference}</span> : null}
          </span>
        </div>
      ) : null}
    </li>
    </Popover>
  );
});
