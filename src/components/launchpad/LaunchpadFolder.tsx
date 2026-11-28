import { forwardRef, memo, useCallback, useMemo, type ButtonHTMLAttributes, type CSSProperties, type MouseEvent } from "react";
import type { LaunchpadApp } from "../../types/launchpad";
import { cn } from "../../utils/cn";
import { formatLaunchpadCount, launchpadEntryDelay } from "./LaunchpadItem";

/** A folder previews its first systems in a 3 by 3 grid. */
const PREVIEW_COUNT = 9;

interface LaunchpadFolderProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "name"> {
  /** The folder's id in the tile order. */
  tileId: string;
  /** The reader's name for the folder. */
  name: string;
  apps: LaunchpadApp[];
  index: number;
  newIds: ReadonlySet<string>;
  size: "panel" | "expand";
  onOpen: (id: string, event: MouseEvent<HTMLElement>) => void;
}

/** A folder the reader made: a small preview of its systems, opened in place. */
export const LaunchpadFolder = /* @__PURE__ */ memo(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, LaunchpadFolderProps>(function LaunchpadFolder(
  { tileId, name, apps, index, newIds, size: _size, onOpen, className, style, ...props },
  ref,
) {
  const handleClick = useCallback((event: MouseEvent<HTMLElement>) => onOpen(tileId, event), [onOpen, tileId]);

  // An unavailable system shows no count and no marker on its own tile, so it adds none to the folder's either.
  const count = useMemo(() => formatLaunchpadCount(apps.reduce((total, app) => total + (app.disabled ? 0 : Math.max(app.count ?? 0, 0)), 0)), [apps]);
  const hasNew = useMemo(() => apps.some((app) => !app.disabled && newIds.has(app.id)), [apps, newIds]);
  const preview = useMemo(() => apps.slice(0, PREVIEW_COUNT), [apps]);

  // The delay is computed per tile, so it is a genuinely dynamic value.
  // SAFETY: CSSProperties has no index for custom properties; the object holds the caller's style plus one of them.
  const tileStyle = useMemo(() => ({ ...style, "--nova-launchpad-entry-delay": launchpadEntryDelay(index) }) as CSSProperties, [index, style]);

  return (
    <button
      {...props}
      ref={ref}
      type="button"
      className={cn("nova-launchpad__item nova-launchpad__folder", className)}
      style={tileStyle}
      data-launchpad-cell=""
      data-launchpad-id={tileId}
      data-launchpad-folder=""
      aria-haspopup="true"
      title={name}
      onClick={handleClick}
    >
      <span className="nova-launchpad__icon">
        <span className="nova-launchpad__folder-tile" aria-hidden="true">
          {preview.map((app) => (
            <span key={app.id} className="nova-launchpad__folder-cell">
              <span className="nova-launchpad__folder-mini">{app.icon}</span>
            </span>
          ))}
        </span>
        {count ? (
          <span className="nova-launchpad__count" aria-hidden="true">
            {count}
          </span>
        ) : null}
        {hasNew ? (
          <span className="nova-launchpad__new" aria-hidden="true">
            New
          </span>
        ) : null}
      </span>
      <span className="nova-launchpad__name">{name}</span>
      <span className="nova-launchpad__sr">
        {`, folder, ${apps.length} systems`}
        {hasNew ? ", new" : ""}
        {count ? `, ${count} pending` : ""}
      </span>
    </button>
  );
}),
);
