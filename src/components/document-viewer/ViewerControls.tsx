import { ArrowsInIcon, ArrowsOutIcon, MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from "@phosphor-icons/react/ssr";
import { cn } from "../../utils/cn";

export const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4] as const;

export function stepZoom(zoom: number, direction: 1 | -1): number {
  const next =
    direction === 1
      ? ZOOM_STEPS.find((step) => step > zoom + 0.001)
      : [...ZOOM_STEPS].reverse().find((step) => step < zoom - 0.001);

  return next ?? zoom;
}

interface ViewerControlsProps {
  zoom: number;
  onZoom: (direction: 1 | -1) => void;
  onResetZoom: () => void;
  fullscreen: boolean;
  /** `undefined` hides the full screen control (the browser cannot provide it). */
  onToggleFullscreen?: () => void;
  className?: string;
}

export function ViewerControls({
  zoom,
  onZoom,
  onResetZoom,
  fullscreen,
  onToggleFullscreen,
  className,
}: ViewerControlsProps) {
  return (
    <div
      role="group"
      aria-label="Viewer controls"
      className={cn("nova-document-viewer__controls", className)}
    >
      <button
        type="button"
        className="nova-document-viewer__control"
        aria-label="Zoom out"
        disabled={zoom <= ZOOM_STEPS[0]}
        onClick={() => onZoom(-1)}
      >
        <MagnifyingGlassMinusIcon size={18} aria-hidden />
      </button>
      <button
        type="button"
        className="nova-document-viewer__control nova-document-viewer__control--value"
        aria-label={`Zoom ${Math.round(zoom * 100)} percent, reset to 100 percent`}
        disabled={zoom === 1}
        onClick={onResetZoom}
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        type="button"
        className="nova-document-viewer__control"
        aria-label="Zoom in"
        disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
        onClick={() => onZoom(1)}
      >
        <MagnifyingGlassPlusIcon size={18} aria-hidden />
      </button>
      {onToggleFullscreen ? (
        <>
          <span className="nova-document-viewer__controls-divider" aria-hidden />
          <button
            type="button"
            className="nova-document-viewer__control"
            aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
            aria-pressed={fullscreen}
            onClick={onToggleFullscreen}
          >
            {fullscreen ? (
              <ArrowsInIcon size={18} aria-hidden />
            ) : (
              <ArrowsOutIcon size={18} aria-hidden />
            )}
          </button>
        </>
      ) : null}
    </div>
  );
}
