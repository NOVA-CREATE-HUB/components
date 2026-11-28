import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { z } from "zod";
import type { FloatingAnchor } from "../../types/app-header";

const STORAGE_KEY = "nova:a11y-dock";

/** Pixels of travel before a press counts as a drag rather than a tap. */
const DRAG_THRESHOLD = 5;

/** A release faster than this toward a side (px per ms) throws the button into it. */
const THROW_SPEED = 0.6;

/** Only moves this recent (ms) before the release count toward a throw. */
const THROW_WINDOW = 100;

/** Dropped this close to the left or right edge, the button tucks into it. */
const TUCK_MARGIN = 24;

const EDGE_GAP = 16;

const CONTROL_GAP = 8;

const CONTROL_SELECTOR =
  'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="combobox"], [role="slider"], [role="switch"], [role="checkbox"], [role="radio"], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

const DOCK_SELECTOR = ".nova-a11y-dock, .nova-a11y-fab, .nova-a11y-tab, .nova-a11y-panel";

const ANCHORS = [
  "top-left",
  "top-right",
  "left",
  "right",
  "bottom-left",
  "bottom-right",
] as const satisfies readonly FloatingAnchor[];

type Column = "left" | "right";

type Row = "top" | "middle" | "bottom";

const PLACE: Record<FloatingAnchor, { column: Column; row: Row }> = {
  "top-left": { column: "left", row: "top" },
  "top-right": { column: "right", row: "top" },
  left: { column: "left", row: "middle" },
  right: { column: "right", row: "middle" },
  "bottom-left": { column: "left", row: "bottom" },
  "bottom-right": { column: "right", row: "bottom" },
};

/** The anchors a button thrown or dropped into a side can tuck at, by row. */
const SIDE_ANCHORS: Record<"left" | "right", Record<Row, FloatingAnchor>> = {
  left: { top: "top-left", middle: "left", bottom: "bottom-left" },
  right: { top: "top-right", middle: "right", bottom: "bottom-right" },
};

const anchorSchema = z.enum(ANCHORS);

const dockSchema = z.object({
  anchor: anchorSchema.optional().catch(undefined),
  /** Saved before snap points: the side only, which maps to that side's bottom corner. */
  side: z.enum(["left", "right"]).optional().catch(undefined),
  tucked: z.boolean().catch(false),
});

const LEGACY_SIDE_ANCHOR: Record<"left" | "right", FloatingAnchor> = {
  left: "bottom-left",
  right: "bottom-right",
};

export interface DockState {
  anchor: FloatingAnchor;
  tucked: boolean;
}

function readDock(fallback: FloatingAnchor): DockState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = dockSchema.safeParse(raw ? JSON.parse(raw) : {});

    if (!parsed.success) return { anchor: fallback, tucked: false };

    const { anchor, side, tucked } = parsed.data;
    const legacy = side ? LEGACY_SIDE_ANCHOR[side] : undefined;

    return { anchor: anchor ?? legacy ?? fallback, tucked };
  } catch (error) {
    console.warn("The accessibility button's position could not be read.", error);

    return { anchor: fallback, tucked: false };
  }
}

function saveDock(state: DockState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    // Storage blocked: the position holds for this visit only.
    console.warn("The accessibility button's position could not be saved.", error);
  }
}

interface Viewport {
  width: number;
  height: number;
  /** Where the top row starts: under the app header when one is on screen, so the button never covers its actions. */
  top: number;
}

function readViewport(): Viewport {
  if (typeof window === "undefined") return { width: 0, height: 0, top: 0 };

  // Only a bar pinned to the top counts; a header shown inside the page (a docs preview) does not.
  const headerBottom = Array.from(document.querySelectorAll(".nova-app-header"), (header) =>
    header.getBoundingClientRect(),
  )
    .filter((rect) => rect.top <= 1 && rect.bottom > 0)
    .reduce((bottom, rect) => Math.max(bottom, rect.bottom), 0);

  return { width: window.innerWidth, height: window.innerHeight, top: headerBottom };
}

/** Top-left corner of the button resting at an anchor. */
function anchorPoint(anchor: FloatingAnchor, size: number, viewport: Viewport) {
  const { column, row } = PLACE[anchor];

  const x: Record<Column, number> = {
    left: EDGE_GAP,
    right: viewport.width - size - EDGE_GAP,
  };

  const y: Record<Row, number> = {
    top: viewport.top + EDGE_GAP,
    middle: (viewport.height - size) / 2,
    bottom: viewport.height - size - EDGE_GAP,
  };

  return { x: x[column], y: y[row] };
}

function nearestAnchor(
  point: { x: number; y: number },
  size: number,
  viewport: Viewport,
  candidates: readonly FloatingAnchor[] = ANCHORS,
): FloatingAnchor {
  let best = candidates[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const anchor of candidates) {
    const target = anchorPoint(anchor, size, viewport);
    const distance = Math.hypot(target.x - point.x, target.y - point.y);

    if (distance < bestDistance) {
      best = anchor;
      bestDistance = distance;
    }
  }

  return best;
}

function unobstructedAnchor(preferred: FloatingAnchor, size: number, viewport: Viewport): FloatingAnchor {
  const controls = Array.from(document.querySelectorAll(CONTROL_SELECTOR))
    .filter((control) => !control.closest(`${DOCK_SELECTOR}, [inert], [aria-hidden="true"]`))
    .filter((control) => {
      const style = getComputedStyle(control);

      return style.visibility !== "hidden" && style.pointerEvents !== "none";
    })
    .map((control) => control.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0);

  const origin = anchorPoint(preferred, size, viewport);

  let best = preferred;
  let bestOverlap = Number.POSITIVE_INFINITY;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const anchor of ANCHORS) {
    const point = anchorPoint(anchor, size, viewport);

    const overlap = controls.reduce((area, rect) => {
      const width = Math.max(0, Math.min(point.x + size + CONTROL_GAP, rect.right) - Math.max(point.x - CONTROL_GAP, rect.left));
      const height = Math.max(0, Math.min(point.y + size + CONTROL_GAP, rect.bottom) - Math.max(point.y - CONTROL_GAP, rect.top));

      return area + width * height;
    }, 0);

    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);

    if (overlap < bestOverlap || (overlap === bestOverlap && distance < bestDistance)) {
      best = anchor;
      bestOverlap = overlap;
      bestDistance = distance;
    }
  }

  return best;
}

/** The side a tucked button hides against. */
export function anchorSide(anchor: FloatingAnchor): "left" | "right" {
  return PLACE[anchor].column;
}

/** The side a release throws or drops the button into, if any. */
function tuckSideOf(x: number, speedX: number, size: number, viewport: Viewport): "left" | "right" | null {
  if (speedX <= -THROW_SPEED || x <= TUCK_MARGIN) return "left";

  if (speedX >= THROW_SPEED || x + size >= viewport.width - TUCK_MARGIN) return "right";

  return null;
}

interface Sample {
  x: number;
  y: number;
  t: number;
}

/**
 * Where the floating accessibility button sits, and the drag that moves it.
 * It rests at one of six snap points: the four corners and the middle of
 * the left and right edges. Released, it glides to the nearest one. Thrown hard at the left
 * or right edge, or dropped on it, it tucks into that edge as a tab.
 */
export function useFloatingDock(
  size: number,
  defaultAnchor: FloatingAnchor = "bottom-right",
  { enabled = true, paused = false }: { enabled?: boolean; paused?: boolean } = {},
) {
  const [dock, setDock] = useState<DockState>(() =>
    typeof window === "undefined" ? { anchor: defaultAnchor, tucked: false } : readDock(defaultAnchor),
  );

  const [restAnchor, setRestAnchor] = useState(dock.anchor);

  const [viewport, setViewport] = useState<Viewport>(readViewport);

  // The header may mount after this hook, so measure once more after the first paint.
  useEffect(() => setViewport(readViewport()), []);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const samples = useRef<Sample[]>([]);
  const moved = useRef(false);

  const commit = useCallback((next: DockState) => {
    setDock(next);
    setRestAnchor(enabled ? unobstructedAnchor(next.anchor, size, readViewport()) : next.anchor);
    saveDock(next);
  }, [enabled, size]);

  useEffect(() => {
    if (!enabled) return;

    let frame: number | undefined;

    const measure = () => {
      frame = undefined;
      const current = readViewport();
      setViewport((previous) => previous.width === current.width && previous.height === current.height && previous.top === current.top ? previous : current);

      if (!paused) setRestAnchor(unobstructedAnchor(dock.anchor, size, current));
    };

    const schedule = () => {
      if (frame === undefined) frame = requestAnimationFrame(measure);
    };

    const onMotionEnd = (event: Event) => {
      if (event.target instanceof Element && !event.target.closest(DOCK_SELECTOR)) schedule();
    };

    const mutations = new MutationObserver((records) => {
      if (records.some(({ target }) => {
        const element = target instanceof Element ? target : target.parentElement;

        return !element?.closest(DOCK_SELECTOR);
      })) schedule();
    });

    mutations.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "inert", "disabled", "aria-hidden", "data-nova-font-size", "data-nova-text-spacing", "data-nova-density"],
    });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    resize?.observe(document.documentElement);
    document.querySelectorAll(".nova-app-header").forEach((header) => resize?.observe(header));
    window.addEventListener("resize", schedule);
    document.addEventListener("scroll", schedule, true);
    document.addEventListener("transitionend", onMotionEnd, true);
    document.addEventListener("animationend", onMotionEnd, true);
    schedule();

    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      mutations.disconnect();
      resize?.disconnect();
      window.removeEventListener("resize", schedule);
      document.removeEventListener("scroll", schedule, true);
      document.removeEventListener("transitionend", onMotionEnd, true);
      document.removeEventListener("animationend", onMotionEnd, true);
    };
  }, [dock.anchor, enabled, paused, size]);

  // Anchors are measured from the viewport, so a resize moves the button with its edge.
  useEffect(() => {
    const onResize = () => setViewport(readViewport());

    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.button > 0) return;

    const rect = event.currentTarget.getBoundingClientRect();
    start.current = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
    samples.current = [{ x: event.clientX, y: event.clientY, t: event.timeStamp }];
    moved.current = false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }, []);

  const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    const origin = start.current;

    if (!origin) return;

    const shiftX = event.clientX - origin.x;
    const shiftY = event.clientY - origin.y;

    if (!moved.current && Math.hypot(shiftX, shiftY) < DRAG_THRESHOLD) return;

    moved.current = true;
    samples.current = [...samples.current, { x: event.clientX, y: event.clientY, t: event.timeStamp }].slice(-6);
    setDrag({ x: origin.left + shiftX, y: origin.top + shiftY });
  }, []);

  const onPointerUp = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const origin = start.current;
      start.current = null;

      if (!origin || !moved.current) return;

      // Velocity over the moves just before release, so a flick reads as a throw
      // and a drag that came to rest before letting go does not.
      const recent = samples.current.filter((sample) => event.timeStamp - sample.t <= THROW_WINDOW);
      const first = recent[0];
      const last = recent[recent.length - 1];
      const elapsed = first && last ? Math.max(last.t - first.t, 1) : 1;
      const speedX = first && last && recent.length > 1 ? (last.x - first.x) / elapsed : 0;
      const point = { x: origin.left + (event.clientX - origin.x), y: origin.top + (event.clientY - origin.y) };
      const current = readViewport();
      const tuckSide = tuckSideOf(point.x, speedX, size, current);

      setDrag(null);
      setViewport(current);

      if (tuckSide) {
        const candidates = Object.values(SIDE_ANCHORS[tuckSide]);
        commit({ anchor: nearestAnchor(point, size, current, candidates), tucked: true });

        return;
      }

      commit({ anchor: nearestAnchor(point, size, current), tucked: false });
    },
    [commit, size],
  );

  /** True when the press that just ended was a drag, so its click should not open anything. */
  const wasDrag = useCallback(() => moved.current, []);

  const tuck = useCallback(() => commit({ ...dock, tucked: true }), [commit, dock]);

  const untuck = useCallback(() => commit({ ...dock, tucked: false }), [commit, dock]);

  const rest = anchorPoint(restAnchor, size, viewport);
  const side = anchorSide(restAnchor);
  const resolvedDock = useMemo(() => ({ ...dock, anchor: restAnchor }), [dock, restAnchor]);

  const style = drag
    ? { left: drag.x, top: drag.y, transition: "none" }
    : { left: rest.x, top: rest.y };

  // Expand inward from the same screen edge without lifting the controls away from their anchor.
  const expandedWidth = size * 2 + CONTROL_GAP;
  const expandedRight = Math.max(EDGE_GAP, viewport.width - expandedWidth - EDGE_GAP);
  const expandedBottom = Math.max(EDGE_GAP, viewport.height - size - EDGE_GAP);
  const expandedTop = Math.min(viewport.top + EDGE_GAP, expandedBottom);
  const expandedOffset = side === "right" ? size + CONTROL_GAP : 0;

  const expandedStyle = {
    left: Math.min(expandedRight, Math.max(EDGE_GAP, rest.x - expandedOffset)),
    top: Math.min(expandedBottom, Math.max(expandedTop, rest.y)),
  };

  const tabStyle = side === "left" ? { left: 0, top: rest.y } : { right: 0, top: rest.y };

  return {
    dock: resolvedDock,
    side,
    dragging: drag !== null,
    viewportWidth: viewport.width,
    style,
    expandedStyle,
    tabStyle,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    wasDrag,
    tuck,
    untuck,
  };
}
