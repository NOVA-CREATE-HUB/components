import { forwardRef, memo, useCallback, useId, useMemo, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type Ref } from "react";
import type { LaunchpadApp } from "../../types/launchpad";
import { cn } from "../../utils/cn";

/** A count above this reads as "99+". */
const MAX_COUNT = 99;

/** The stagger settles towards this delay: early tiles arrive apart, later ones close together. */
const STAGGER_CEILING_MS = 420;

const STAGGER_FALLOFF = 5;

/** Entry delay for the tile at `index`: an exponential approach, so a long grid does not take long to arrive. */
export function launchpadEntryDelay(index: number): string {
  return `${Math.round(STAGGER_CEILING_MS * (1 - Math.exp(-index / STAGGER_FALLOFF)))}ms`;
}

export function formatLaunchpadCount(count: number | undefined): string | null {
  if (!count || count <= 0) return null;

  return count > MAX_COUNT ? `${MAX_COUNT}+` : String(count);
}

interface LaunchpadItemProps extends Omit<HTMLAttributes<HTMLElement>, "onSelect"> {
  app: LaunchpadApp;
  onSelect: (app: LaunchpadApp) => void;
  /** The system was not in the reader's list before. */
  isNew?: boolean;
  /** Position in the grid, which sets the entry delay. */
  index?: number;
}

// Memoised: while a tile is held, the drag context re-renders every tile on each pointer move, and only the tiles
// whose offset changed need to draw again.
export const LaunchpadItem = /* @__PURE__ */ memo(
  /* @__PURE__ */ forwardRef<HTMLElement, LaunchpadItemProps>(function LaunchpadItem(
  { app, onSelect, isNew = false, index = 0, className, style, onKeyDown, ...props },
  ref,
) {
  const reasonId = useId();
  const disabledReason = app.disabled ? app.disabledReason : undefined;

  const handleClick = useCallback(() => {
    if (app.disabled) return;
    onSelect(app);
  }, [app, onSelect]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      onKeyDown?.(event);

      if (event.defaultPrevented || app.disabled) return;

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(app);
      }
    },
    [app, onKeyDown, onSelect],
  );

  // An unavailable system carries no count and no marker.
  const count = app.disabled ? null : formatLaunchpadCount(app.count);
  const showNew = isNew && !app.disabled;

  // The delay is computed per tile, so it is a genuinely dynamic value.
  // SAFETY: CSSProperties has no index for custom properties; the object holds the caller's style plus one of them.
  const itemStyle = useMemo(
    () => ({ ...style, "--nova-launchpad-entry-delay": launchpadEntryDelay(index) }) as CSSProperties,
    [index, style],
  );

  const itemClassName = cn(
    "nova-launchpad__item",
    app.disabled && "nova-launchpad__item--disabled",
    className,
  );

  const content = (
    <>
      <span className="nova-launchpad__icon">
        {app.icon}
        {count ? (
          <span className="nova-launchpad__count" aria-hidden="true">
            {count}
          </span>
        ) : null}
        {showNew ? (
          <span className="nova-launchpad__new" aria-hidden="true">
            New
          </span>
        ) : null}
        {app.badge && !app.disabled ? <span className="nova-launchpad__badge">{app.badge}</span> : null}
      </span>
      <span className="nova-launchpad__name">{app.name}</span>
      {count || showNew ? (
        <span className="nova-launchpad__sr">
          {showNew ? ", new" : ""}
          {count ? `, ${count} pending` : ""}
        </span>
      ) : null}
      {disabledReason ? (
        <span id={reasonId} hidden>
          {disabledReason}
        </span>
      ) : null}
    </>
  );

  if (app.href && !app.disabled) {
    return (
      // SAFETY: this branch renders an anchor, so the forwarded element ref receives an HTMLAnchorElement.
      <a
        {...props}
        ref={ref as Ref<HTMLAnchorElement>}
        href={app.href}
        className={itemClassName}
        style={itemStyle}
        data-launchpad-cell=""
        data-launchpad-id={app.id}
        draggable={false}
        onKeyDown={handleKeyDown}
        onClick={(event) => {
          event.preventDefault();
          onSelect(app);
        }}
      >
        {content}
      </a>
    );
  }

  return (
    // SAFETY: this branch renders a button, so the forwarded element ref receives an HTMLButtonElement.
    <button
      {...props}
      ref={ref as Ref<HTMLButtonElement>}
      type="button"
      className={itemClassName}
      style={itemStyle}
      data-launchpad-cell=""
      data-launchpad-id={app.id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      disabled={app.disabled}
      aria-describedby={disabledReason ? reasonId : undefined}
    >
      {content}
    </button>
  );
}),
);
