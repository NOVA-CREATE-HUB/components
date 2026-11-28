import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent, type DropAnimation } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS as DndCSS } from "@dnd-kit/utilities";
import { MinusIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import type { LaunchpadApp } from "../../types/launchpad";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { Button } from "../button/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs/Tabs";
import { useLaunchpadEdgeMotion } from "./hooks/useLaunchpadEdgeMotion";
import { DEFAULT_FOLDER_NAME, FOLDER_TILE_PREFIX } from "./hooks/useLaunchpadPreferences";
import { LaunchpadFolder } from "./LaunchpadFolder";
import { LaunchpadItem } from "./LaunchpadItem";
import { LaunchpadTileMenu, type LaunchpadDestination } from "./LaunchpadTileMenu";

/** Tab value for every system, and group id for systems with no directorate. */
export const LAUNCHPAD_ALL = "all";

export const LAUNCHPAD_OTHER = "other";

const ALL_LABEL = "All";

const OTHER_LABEL = "Other";

const TABS_LABEL = "Directorate";

const CLOSE_FOLDER_LABEL = "Close folder";

const FOLDER_NAME_LABEL = "Folder name";

const RENAME_HINT = "Rename folder";

const REMOVE_FROM_FOLDER_LABEL = "Remove from folder";

/** Menu item for a system that a moved system would make a new folder with. */
const newFolderWithLabel = (name: string) => `New folder with ${name}`;

/** What a screen reader hears after a tile moves by keyboard or from its menu. */
const movedToPositionMessage = (name: string, position: number, total: number) => `${name} moved to position ${position} of ${total}.`;

const movedToFolderMessage = (name: string, folder: string) => `${name} moved to folder ${folder}.`;

/** Most the name field takes, in units. The name is cut to its own limit by whole characters when saved; this only stops a pasted page of text, and is far above any name of that length, emoji included. */
const FOLDER_NAME_MAX = 512;

/** Matches the folder exit animation in launchpad.css. */
const FOLDER_EXIT_MS = 180;

/** A press must be held this long before a tile lifts, so a tap still opens the system and a swipe still scrolls. */
const MOUSE_HOLD = { delay: 300, tolerance: 6 };

const TOUCH_HOLD = { delay: 380, tolerance: 8 };

/**
 * Nothing moves while the held tile is travelling: a tile that slid away as it was approached could never be
 * dropped onto. Once the pointer rests beside a tile this long, the neighbours make room there.
 */
const REORDER_REST_MS = 170;

/** Once the pointer rests on a tile's middle this long, that tile offers to take the held system in. */
const MERGE_REST_MS = 420;

/** A pointer that has travelled this far since the rest clock started is still on its way, not resting: the clock starts again. A wavering hand stays inside it. */
const TRAVEL_TOLERANCE = 18;

/** A touch is followed by mouse events the browser makes up for it; a mouse press this soon after a touch ends is one of those. */
const TOUCH_ECHO_MS = 800;

/** The middle of a tile, as a share of its half width, that reads as "onto it" and not "beside it". */
const MERGE_ZONE = 0.42;

/** Neighbours glide to their new places; the dropped tile settles into its own. */
const GLIDE = { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };

const DROP: DropAnimation = { duration: 280, easing: "cubic-bezier(0.16, 1, 0.3, 1)" };

/** A drop this far outside the grid, in pixels, leaves the tile where it was. */
const CANCEL_MARGIN = 40;

/** A release ends a hold with a click on the tile underneath; that click follows the release at once, and is ignored for this long after it. */
const CLICK_GUARD_MS = 120;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** The grid scrolls under a held tile only in a thin band at its top and bottom edges, so resting on the last row in view does not carry the grid away. Sideways it never scrolls. */
const AUTO_SCROLL = { threshold: { x: 0, y: 0.07 } };

/** The tile is not given the focus back after a drop: it has a new place, and the browser would scroll the grid to the old one. */
const DRAG_ACCESSIBILITY = { restoreFocus: false };

/** Frames the grid's scroll position is held for after a release: long enough to cover the drop animation's start. */
const SCROLL_HOLD_FRAMES = 12;

/** Above the popover and the expanded view. */
const DRAG_LAYER_Z = 2000;

export interface LaunchpadGroup {
  id: string;
  name: string;
  shortName: string;
  apps: LaunchpadApp[];
}

/** A tile in the grid: one system, or a folder the reader made. */
export type LaunchpadTile =
  | { kind: "app"; id: string; app: LaunchpadApp }
  | { kind: "folder"; id: string; folderId: string; name: string; apps: LaunchpadApp[] };

type DragIntent = { type: "reorder" | "merge"; id: string } | null;

/** A tile's place in the grid when a hold begins. */
interface Slot {
  id: string;
  /** The centre, in the scroller's content. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** A system that is not available takes no other system in. */
  closed: boolean;
}

function sameIntent(first: DragIntent, second: DragIntent): boolean {
  return first?.type === second?.type && first?.id === second?.id;
}

/** One group per directorate present in `apps`, by short name, with the systems that carry none last. */
export function launchpadGroups(apps: readonly LaunchpadApp[]): LaunchpadGroup[] {
  const groups = new Map<string, LaunchpadGroup>();
  const other: LaunchpadApp[] = [];

  apps.forEach((app) => {
    const directorate = app.directorate;

    if (!directorate) {
      other.push(app);

      return;
    }

    const group = groups.get(directorate.id);

    if (group) group.apps.push(app);
    else {
      groups.set(directorate.id, {
        id: directorate.id,
        name: directorate.name,
        shortName: directorate.shortName ?? directorate.name,
        apps: [app],
      });
    }
  });

  // A directorate with nothing the reader can open gets no tab.
  const openable = (members: readonly LaunchpadApp[]) => members.some((app) => !app.disabled);
  const sorted = [...groups.values()].filter((group) => openable(group.apps)).sort((a, b) => a.shortName.localeCompare(b.shortName));

  if (sorted.length === 0) return [];

  return openable(other) ? [...sorted, { id: LAUNCHPAD_OTHER, name: OTHER_LABEL, shortName: OTHER_LABEL, apps: other }] : sorted;
}

/** Where the press that started a drag landed, for a mouse or a touch. */
function pressPoint(event: Event) {
  if (event instanceof window.MouseEvent) return { x: event.clientX, y: event.clientY };

  const touch = "TouchEvent" in window && event instanceof window.TouchEvent ? event.touches[0] : undefined;

  return touch ? { x: touch.clientX, y: touch.clientY } : { x: 0, y: 0 };
}

/** The name a new folder starts with: the directorate both systems share, when they share one. */
export function suggestedFolderName(first: LaunchpadApp | undefined, second: LaunchpadApp | undefined): string {
  const shared = first?.directorate && first.directorate.id === second?.directorate?.id ? first.directorate : undefined;

  return shared ? (shared.shortName ?? shared.name) : DEFAULT_FOLDER_NAME;
}

/** The keys that open a tile's arrange menu from the tile itself. */
function opensMenu(event: KeyboardEvent<HTMLElement>): boolean {
  return event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
}

interface SortableTileProps {
  tile: LaunchpadTile;
  index: number;
  /** How many tiles the grid shows, so the last one offers no move to the right. */
  count: number;
  size: "panel" | "expand";
  newIds: ReadonlySet<string>;
  mergeTarget: boolean;
  /** The reader asked for reduced motion: neighbours take their new places without a glide. */
  calm: boolean;
  /** A directorate tab is a filtered view of the reader's arrangement: tiles are arranged under "All" only. */
  fixed: boolean;
  /** Folders and systems a system can be moved into, this tile among them. */
  destinations: readonly LaunchpadDestination[];
  onSelect: (app: LaunchpadApp) => void;
  onOpenFolder: (id: string, event: MouseEvent<HTMLElement>) => void;
  onNudge: (id: string, step: -1 | 1) => void;
  onMoveTo: (id: string, destinationId: string) => void;
  onFocusTile: (id: string) => void;
}

function SortableTile({ tile, index, count, size, newIds, mergeTarget, calm, fixed, destinations, onSelect, onOpenFolder, onNudge, onMoveTo, onFocusTile }: SortableTileProps) {
  const arrangeable = !fixed && !(tile.kind === "app" && tile.app.disabled);
  const [menuOpen, setMenuOpen] = useState(false);

  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: tile.id,
    disabled: !arrangeable,
    transition: calm ? null : GLIDE,
  });

  // The offset changes on every pointer move.
  const style = useMemo<CSSProperties>(() => ({ transform: DndCSS.Translate.toString(transform), transition }), [transform, transition]);

  // A folder never goes into another folder, and a system never into itself.
  const ownDestinations = useMemo(() => (tile.kind === "folder" ? [] : destinations.filter((destination) => destination.id !== tile.id)), [destinations, tile.id, tile.kind]);
  const canMoveLeft = index > 0;
  const canMoveRight = index < count - 1;
  const hasMenu = arrangeable && (canMoveLeft || canMoveRight || ownDestinations.length > 0);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (hasMenu && opensMenu(event)) {
        event.preventDefault();
        setMenuOpen(true);

        return;
      }

      if (!event.altKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;

      // Alt+Left is the browser's Back: on a directorate tab, where tiles stay put, it must not leave the page either.
      event.preventDefault();

      if (fixed) return;

      onNudge(tile.id, event.key === "ArrowLeft" ? -1 : 1);
    },
    [fixed, hasMenu, onNudge, tile.id],
  );

  const handleMove = useCallback((step: -1 | 1) => onNudge(tile.id, step), [onNudge, tile.id]);
  const handleMoveTo = useCallback((destinationId: string) => onMoveTo(tile.id, destinationId), [onMoveTo, tile.id]);
  const handleRestoreFocus = useCallback(() => onFocusTile(tile.id), [onFocusTile, tile.id]);

  const className = cn(
    isDragging && "nova-launchpad__item--lifted",
    mergeTarget && "nova-launchpad__item--merge-target",
  );

  const shortcuts = arrangeable ? `Alt+ArrowLeft Alt+ArrowRight${hasMenu ? " Shift+F10" : ""}` : undefined;
  const name = tile.kind === "folder" ? tile.name : tile.app.name;

  const item =
    tile.kind === "folder" ? (
      <LaunchpadFolder
        tileId={tile.id}
        name={tile.name}
        apps={tile.apps}
        index={index}
        newIds={newIds}
        size={size}
        className={className}
        aria-keyshortcuts={shortcuts}
        onOpen={onOpenFolder}
        {...listeners}
        onKeyDown={handleKeyDown}
      />
    ) : (
      <LaunchpadItem
        app={tile.app}
        index={index}
        isNew={newIds.has(tile.app.id)}
        onSelect={onSelect}
        className={className}
        aria-keyshortcuts={shortcuts}
        {...listeners}
        onKeyDown={handleKeyDown}
      />
    );

  return (
    <div ref={setNodeRef} style={style} className={cn("nova-launchpad__cell", isDragging && "nova-launchpad__cell--lifted")}>
      {item}
      {hasMenu ? (
        <LaunchpadTileMenu
          name={name}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          canMoveLeft={canMoveLeft}
          canMoveRight={canMoveRight}
          destinations={ownDestinations}
          onMove={handleMove}
          onMoveTo={handleMoveTo}
          onRestoreFocus={handleRestoreFocus}
        />
      ) : null}
    </div>
  );
}

export interface LaunchpadSurfaceProps {
  /** Every system, in the reader's order. Feeds the directorate tabs. */
  apps: LaunchpadApp[];
  /** The grid under "All": systems and the reader's folders, in the reader's order. */
  tiles: LaunchpadTile[];
  newIds: ReadonlySet<string>;
  /** The popover panel or the expanded view. */
  size: "panel" | "expand";
  /** Most tiles the grid shows. The rest are reached from the expanded view. */
  limit?: number;
  directorate: string;
  onDirectorateChange: (directorate: string) => void;
  /** The open folder's tile id. */
  openFolder: string | null;
  onOpenFolderChange: (id: string | null) => void;
  onSelect: (app: LaunchpadApp) => void;
  onMove: (activeId: string, overId: string) => void;
  /** A system dropped onto another tile: a folder is made or added to. */
  onMerge: (targetId: string, appId: string, name: string) => void;
  onRemoveFromFolder: (folderId: string, appId: string) => void;
  onRenameFolder: (folderId: string, name: string) => void;
  noAnimate?: boolean;
}

export function LaunchpadSurface({
  apps,
  tiles,
  newIds,
  size,
  limit,
  directorate,
  onDirectorateChange,
  openFolder,
  onOpenFolderChange,
  onSelect,
  onMove,
  onMerge,
  onRemoveFromFolder,
  onRenameFolder,
  noAnimate,
}: LaunchpadSurfaceProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const folderPanelRef = useRef<HTMLDivElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);

  const groups = useMemo(() => launchpadGroups(apps), [apps]);
  const showTabs = groups.length > 0;
  const activeTab = groups.some((group) => group.id === directorate) ? directorate : LAUNCHPAD_ALL;
  const onAll = activeTab === LAUNCHPAD_ALL;

  // A directorate tab lists that directorate's systems flat: folders are the reader's arrangement of "All".
  const tabTiles = useMemo<LaunchpadTile[]>(() => {
    if (onAll) return tiles;

    return (groups.find((group) => group.id === activeTab)?.apps ?? []).map((app) => ({ kind: "app", id: app.id, app }));
  }, [activeTab, groups, onAll, tiles]);

  const visibleTiles = useMemo(() => (limit === undefined ? tabTiles : tabTiles.slice(0, limit)), [limit, tabTiles]);
  const visibleIds = useMemo(() => visibleTiles.map((tile) => tile.id), [visibleTiles]);

  // --- Dragging: neighbours make room where the pointer rests beside them; resting on a tile's middle joins it.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [intent, setIntent] = useState<DragIntent>(null);
  const [dragVars, setDragVars] = useState<CSSProperties>({});
  const [calm, setCalm] = useState(false);
  // Tiles placed by the reader's own drop arrive without the entry stagger.
  const [arranged, setArranged] = useState(false);
  const rest = useRef({ x: 0, y: 0 });
  const dwell = useRef<number | undefined>(undefined);
  /** Where the pointer is now. The drag's own offset includes scrolling, so it cannot say what the pointer is over. */
  const pointer = useRef({ x: 0, y: 0 });
  /** The candidate the rest clock is running for. */
  const pending = useRef<DragIntent>(null);
  /** Where every tile sat when the hold began, in the scroller's content. The pointer is read against these places, which do not move, and never against the tiles, which glide about as room is made. */
  const slots = useRef<Slot[]>([]);
  const dragging = useRef<string | null>(null);
  const guard = useRef<number | undefined>(undefined);
  const guarded = useRef(false);
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: MOUSE_HOLD }), useSensor(TouchSensor, { activationConstraint: TOUCH_HOLD }));
  const activeTile = useMemo(() => visibleTiles.find((tile) => tile.id === activeId) ?? null, [activeId, visibleTiles]);

  useEffect(() => () => window.clearTimeout(dwell.current), []);

  // Only a settled reorder intent moves the neighbours: no collision means every tile rests in its own place.
  const collisionDetection = useCallback<CollisionDetection>(
    ({ droppableContainers }) => {
      if (intent?.type !== "reorder") return [];

      const container = droppableContainers.find((candidate) => candidate.id === intent.id);

      return container ? [{ id: container.id, data: { droppableContainer: container, value: 0 } }] : [];
    },
    [intent],
  );

  const endDrag = useCallback(() => {
    window.clearTimeout(dwell.current);
    cancelAnimationFrame(moveFrame.current);
    moveFrame.current = 0;
    dragging.current = null;
    pending.current = null;
    setActiveId(null);
    setIntent(null);
  }, []);

  // A linked tile is an anchor: the click that ends a hold is stopped before the browser follows the link. The guard
  // lasts until the press that started the hold is released, however the drag ended (a drop, or Escape with the
  // button still down), and a new press is a new gesture.
  useEffect(() => {
    const swallow = (event: Event) => {
      if (guarded.current) event.preventDefault();
    };

    let touchEnded = 0;

    const release = (event: Event) => {
      if (event instanceof window.MouseEvent && event.button !== 0) return;

      if (!(event instanceof window.MouseEvent)) touchEnded = Date.now();

      if (!guarded.current) return;

      window.clearTimeout(guard.current);
      guard.current = window.setTimeout(() => {
        guarded.current = false;
      }, CLICK_GUARD_MS);
    };

    const press = (event: Event) => {
      // Only a new press of the main button, by the reader, is a new gesture.
      if (event instanceof window.MouseEvent && (event.button !== 0 || Date.now() - touchEnded < TOUCH_ECHO_MS)) return;

      window.clearTimeout(guard.current);
      guarded.current = false;
    };

    window.addEventListener("click", swallow, true);
    // A middle click on a link opens it in a new tab through this event.
    window.addEventListener("auxclick", swallow, true);
    window.addEventListener("mouseup", release, true);
    window.addEventListener("touchend", release, true);
    window.addEventListener("touchcancel", release, true);
    window.addEventListener("mousedown", press, true);
    window.addEventListener("touchstart", press, true);

    return () => {
      window.removeEventListener("click", swallow, true);
      window.removeEventListener("auxclick", swallow, true);
      window.removeEventListener("mouseup", release, true);
      window.removeEventListener("touchend", release, true);
      window.removeEventListener("touchcancel", release, true);
      window.removeEventListener("mousedown", press, true);
      window.removeEventListener("touchstart", press, true);
      window.clearTimeout(guard.current);
    };
  }, []);

  // The release that ends a hold can land as a click on the tile underneath: it must not open that system.
  const handleSelect = useCallback(
    (app: LaunchpadApp) => {
      if (!guarded.current) onSelect(app);
    },
    [onSelect],
  );

  const handleDragStart = useCallback(({ active, activatorEvent }: DragStartEvent) => {
    const node = scrollRef.current?.querySelector<HTMLElement>(`[data-launchpad-id="${CSS.escape(String(active.id))}"]`);
    const computed = node ? getComputedStyle(node) : null;
    const scroller = scrollRef.current;
    const frame = scroller?.getBoundingClientRect();

    slots.current =
      scroller && frame
        ? [...scroller.querySelectorAll<HTMLElement>("[data-launchpad-id]")].map((cell) => {
            const rect = cell.getBoundingClientRect();

            return {
              id: cell.dataset.launchpadId ?? "",
              x: rect.left - frame.left + rect.width / 2,
              y: rect.top - frame.top + scroller.scrollTop + rect.height / 2,
              width: rect.width,
              height: rect.height,
              closed: cell.hasAttribute("disabled"),
            };
          })
        : [];

    pointer.current = pressPoint(activatorEvent);
    rest.current = pointer.current;
    dragging.current = String(active.id);
    guarded.current = true;
    window.clearTimeout(guard.current);

    setCalm(window.matchMedia(REDUCED_MOTION).matches);
    setArranged(true);

    // The lifted tile is drawn on the page body, outside the Launchpad, so it carries the sizes it had in the grid.
    // SAFETY: CSSProperties has no index for custom properties; the object holds the two the tile reads.
    setDragVars({
      "--nova-icon-size": computed?.getPropertyValue("--nova-icon-size") || computed?.getPropertyValue("--nova-icon-size") || "60px",
      "--nova-item-size": `${node?.offsetWidth ?? 80}px`,
      fontFamily: computed?.fontFamily,
    } as CSSProperties);
    setActiveId(String(active.id));
  }, []);

  // The pointer can report several times a frame; the grid is measured once per frame, against the latest position.
  const moveFrame = useRef(0);
  const shown = useRef<DragIntent>(null);

  shown.current = intent;

  useEffect(() => () => cancelAnimationFrame(moveFrame.current), []);

  /** What the pointer is over now: a tile to join, a place to make room, or nothing (its own place, or outside the grid). */
  const candidateAt = useCallback(
    (held: string): DragIntent => {
      const scroller = scrollRef.current;

      if (!scroller) return null;

      const frame = scroller.getBoundingClientRect();
      const { x, y } = pointer.current;

      if (x < frame.left - CANCEL_MARGIN || x > frame.right + CANCEL_MARGIN || y < frame.top - CANCEL_MARGIN || y > frame.bottom + CANCEL_MARGIN) return null;

      const at = { x: x - frame.left, y: y - frame.top + scroller.scrollTop };
      const nearest = slots.current.reduce<Slot | null>((best, slot) => (best === null || Math.hypot(at.x - slot.x, at.y - slot.y) < Math.hypot(at.x - best.x, at.y - best.y) ? slot : best), null);

      // Nearest its own place: the tile goes back.
      if (!nearest || nearest.id === held) return null;

      // The middle of a place joins the tile that lives there; the rest of it makes room.
      const onMiddle = Math.abs(at.x - nearest.x) < (nearest.width / 2) * MERGE_ZONE && Math.abs(at.y - nearest.y) < (nearest.height / 2) * MERGE_ZONE;
      const joins = onAll && onMiddle && !nearest.closed && !held.startsWith(FOLDER_TILE_PREFIX);

      return { type: joins ? "merge" : "reorder", id: nearest.id };
    },
    [onAll],
  );

  const measureMove = useCallback(() => {
    const held = dragging.current;

    if (!held) return;

    const settled = candidateAt(held);

    // Back on its own place, or outside the grid: every tile returns to where it was.
    if (!settled) {
      window.clearTimeout(dwell.current);
      pending.current = null;
      setIntent(null);

      return;
    }

    const current = shown.current;

    // Already shown: nothing to wait for.
    if (sameIntent(current, settled)) {
      window.clearTimeout(dwell.current);
      pending.current = null;

      return;
    }

    // An offer to take the system in is withdrawn as soon as the pointer leaves that middle, and room made beside a
    // tile is given back as soon as the pointer goes onto a middle, so the tile to join is back under the pointer.
    if (current && (current.type === "merge" || settled.type === "merge")) setIntent(null);

    const { x, y } = pointer.current;
    const travelled = Math.hypot(x - rest.current.x, y - rest.current.y);

    // The clock is running for this place: let it run while the hand only wavers. A pointer still crossing the place
    // on its way to the middle has not chosen yet, so the clock starts again.
    if (sameIntent(pending.current, settled) && (settled.type === "merge" || travelled < TRAVEL_TOLERANCE)) return;

    rest.current = { x, y };
    pending.current = settled;
    window.clearTimeout(dwell.current);
    dwell.current = window.setTimeout(
      () => {
        pending.current = null;

        if (sameIntent(candidateAt(held), settled)) setIntent(settled);
      },
      settled.type === "merge" ? MERGE_REST_MS : REORDER_REST_MS,
    );
  }, [candidateAt]);

  const scheduleMeasure = useCallback(() => {
    if (moveFrame.current !== 0) return;

    moveFrame.current = requestAnimationFrame(() => {
      moveFrame.current = 0;
      measureMove();
    });
  }, [measureMove]);

  // While a tile is held the pointer is followed directly, and read again as the grid scrolls under it.
  useEffect(() => {
    if (!activeId) return undefined;

    const scroller = scrollRef.current;

    const follow = (event: Event) => {
      pointer.current = pressPoint(event);
      scheduleMeasure();
    };

    window.addEventListener("mousemove", follow, { passive: true });
    window.addEventListener("touchmove", follow, { passive: true });
    scroller?.addEventListener("scroll", scheduleMeasure, { passive: true });

    return () => {
      window.removeEventListener("mousemove", follow);
      window.removeEventListener("touchmove", follow);
      scroller?.removeEventListener("scroll", scheduleMeasure);
    };
  }, [activeId, scheduleMeasure]);

  const handleDragEnd = useCallback(
    ({ active }: DragEndEvent) => {
      const dropped = String(active.id);
      const scroller = scrollRef.current;
      const top = scroller?.scrollTop ?? 0;

      // The drag library brings the tile's old place into view for its drop animation. The reader is looking at the
      // new place, under the pointer: the grid stays where it is across the release.
      const hold = (frames: number) => {
        if (!scroller) return;

        // Then the tile's new place is brought into view, when a release at the edge left it just outside.
        if (frames === 0) {
          scroller.querySelector<HTMLElement>(`[data-launchpad-id="${CSS.escape(dropped)}"]`)?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });

          return;
        }

        if (scroller.scrollTop !== top) scroller.scrollTop = top;

        requestAnimationFrame(() => hold(frames - 1));
      };

      requestAnimationFrame(() => hold(SCROLL_HOLD_FRAMES));

      // Where the pointer is at the release, read against the places as they were: the same answer whether or not the grid had made room yet.
      const place = candidateAt(dropped);

      if (place?.type === "merge" && sameIntent(intent, place)) {
        const target = visibleTiles.find((tile) => tile.id === place.id);
        const lifted = visibleTiles.find((tile) => tile.id === dropped);

        onMerge(place.id, dropped, suggestedFolderName(target?.kind === "app" ? target.app : undefined, lifted?.kind === "app" ? lifted.app : undefined));
      } else if (place) onMove(dropped, place.id);

      endDrag();
    },
    [calm, candidateAt, endDrag, intent, onMerge, onMove, visibleTiles],
  );

  // A move made without dragging is spoken: the tile keeps the focus, so nothing else says where it went.
  const [announcement, setAnnouncement] = useState("");

  const focusTile = useCallback((id: string) => {
    // The tile is the same element after the move; it keeps focus once the grid has re-ordered.
    requestAnimationFrame(() => scrollRef.current?.querySelector<HTMLElement>(`[data-launchpad-id="${CSS.escape(id)}"]`)?.focus());
  }, []);

  const handleNudge = useCallback(
    (id: string, step: -1 | 1) => {
      const position = visibleIds.indexOf(id) + step;
      const target = visibleIds[position];

      if (target === undefined) return;

      // An arrangement, as a drag is: the tile moves in place instead of replaying its entrance.
      setArranged(true);
      onMove(id, target);
      focusTile(id);

      const tile = visibleTiles.find((candidate) => candidate.id === id);

      if (tile) setAnnouncement(movedToPositionMessage(tile.kind === "folder" ? tile.name : tile.app.name, position + 1, visibleIds.length));
    },
    [focusTile, onMove, visibleIds, visibleTiles],
  );

  // Every folder, then every system that can take another in, as places a system can be moved to without dragging.
  const destinations = useMemo<LaunchpadDestination[]>(() => {
    if (!onAll) return [];

    const folders = visibleTiles.filter((tile) => tile.kind === "folder").map((tile) => ({ id: tile.id, label: tile.name }));
    const systems = visibleTiles.flatMap((tile) => (tile.kind === "app" && !tile.app.disabled ? [{ id: tile.id, label: newFolderWithLabel(tile.app.name) }] : []));

    return [...folders, ...systems];
  }, [onAll, visibleTiles]);

  // The system moved into a folder leaves the grid: the folder that now holds it takes the focus.
  const followInto = useRef<string | null>(null);

  useEffect(() => {
    const appId = followInto.current;

    if (!appId) return;

    followInto.current = null;
    const holder = tiles.find((tile) => tile.kind === "folder" && tile.apps.some((app) => app.id === appId));

    if (holder?.kind !== "folder") return;

    focusTile(holder.id);
    setAnnouncement(movedToFolderMessage(holder.apps.find((app) => app.id === appId)?.name ?? "", holder.name));
  }, [focusTile, tiles]);

  const handleMoveTo = useCallback(
    (id: string, destinationId: string) => {
      const target = visibleTiles.find((tile) => tile.id === destinationId);
      const moved = visibleTiles.find((tile) => tile.id === id);

      if (!target || moved?.kind !== "app") return;

      setArranged(true);
      followInto.current = moved.app.id;
      onMerge(destinationId, id, suggestedFolderName(target.kind === "app" ? target.app : undefined, moved.app));
    },
    [onMerge, visibleTiles],
  );

  // A newly chosen directorate arrives with the stagger again.
  const handleTabChange = useCallback(
    (value: string) => {
      setArranged(false);
      onDirectorateChange(value);
    },
    [onDirectorateChange],
  );

  // A wheel over the tab strip moves along it, so every directorate can be reached with a plain mouse.
  useEffect(() => {
    const strip = stickyRef.current?.querySelector<HTMLElement>(".nova-launchpad__tabs");

    if (!strip) return undefined;

    const handleWheel = (event: WheelEvent) => {
      if (strip.scrollWidth <= strip.clientWidth || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      event.preventDefault();
      strip.scrollLeft += event.deltaY;
    };

    strip.addEventListener("wheel", handleWheel, { passive: false });

    return () => strip.removeEventListener("wheel", handleWheel);
  }, [showTabs]);

  useEffect(() => {
    stickyRef.current?.querySelector<HTMLElement>('.nova-launchpad__tabs [data-state="active"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [activeTab]);

  // --- The open folder stays mounted through its exit animation.
  const [presentFolder, setPresentFolder] = useState<string | null>(openFolder);
  const [origin, setOrigin] = useState<CSSProperties>({});

  if (openFolder && presentFolder !== openFolder) setPresentFolder(openFolder);

  useEffect(() => {
    if (openFolder || !presentFolder) return undefined;

    const timer = window.setTimeout(() => setPresentFolder(null), noAnimate ? 0 : FOLDER_EXIT_MS);

    return () => window.clearTimeout(timer);
  }, [noAnimate, openFolder, presentFolder]);

  const folder = useMemo(() => {
    const tile = tiles.find((candidate) => candidate.id === presentFolder);

    return tile?.kind === "folder" ? tile : null;
  }, [presentFolder, tiles]);

  // A folder emptied or removed while open closes.
  useEffect(() => {
    if (openFolder && !tiles.some((tile) => tile.id === openFolder)) onOpenFolderChange(null);
  }, [onOpenFolderChange, openFolder, tiles]);

  const handleOpenFolder = useCallback(
    (id: string, event: MouseEvent<HTMLElement>) => {
      if (guarded.current) return;

      const root = rootRef.current?.getBoundingClientRect();
      const tile = event.currentTarget.getBoundingClientRect();

      // The folder grows out of the tile that was pressed.
      if (root) setOrigin({ transformOrigin: `${tile.left + tile.width / 2 - root.left}px ${tile.top + tile.height / 2 - root.top}px` });

      onOpenFolderChange(id);
    },
    [onOpenFolderChange],
  );

  const handleCloseFolder = useCallback(() => onOpenFolderChange(null), [onOpenFolderChange]);

  // The open folder's title becomes a field when pressed; the name is the reader's own and stays in the browser.
  const [renaming, setRenaming] = useState(false);

  if (!openFolder && renaming) setRenaming(false);

  const handleStartRename = useCallback(() => setRenaming(true), []);

  const handleCommitRename = useCallback(
    (event: FocusEvent<HTMLInputElement>) => {
      if (folder) onRenameFolder(folder.folderId, event.currentTarget.value);

      setRenaming(false);
    },
    [folder, onRenameFolder],
  );

  const handleRenameKeyDown = useCallback((event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;

    // Enter saves through blur; Escape leaves the name as it was.
    if (event.key === "Enter") event.currentTarget.blur();
    else setRenaming(false);

    // The field is replaced by the title it came from, which takes the focus back.
    requestAnimationFrame(() => folderPanelRef.current?.querySelector<HTMLElement>(".nova-launchpad__folder-rename")?.focus());
  }, []);

  const lastRemoved = useRef<string | null>(null);

  const handleRemove = useCallback(
    (folderId: string, appId: string) => {
      lastRemoved.current = appId;
      onRemoveFromFolder(folderId, appId);
      // The removed system's control is gone: focus stays in the folder, or follows the system out when the folder closes.
      requestAnimationFrame(() => folderPanelRef.current?.querySelector<HTMLElement>(".nova-launchpad__folder-close")?.focus());
    },
    [onRemoveFromFolder],
  );

  const wasOpen = useRef<string | null>(null);

  useEffect(() => {
    if (openFolder) {
      wasOpen.current = openFolder;
      // An unavailable system cannot take the focus: the first one the reader can open does, or else the folder's title.
      const panel = folderPanelRef.current;
      (panel?.querySelector<HTMLElement>(".nova-launchpad__item:not(.nova-launchpad__item--disabled)") ?? panel?.querySelector<HTMLElement>(".nova-launchpad__folder-rename"))?.focus();

      return;
    }

    if (!wasOpen.current) return;

    const tile = (id: string | null) => (id ? rootRef.current?.querySelector<HTMLElement>(`[data-launchpad-id="${CSS.escape(id)}"]`) : null);

    // A folder that dissolved has no tile to return to: the system last taken out of it stands in.
    (tile(wasOpen.current) ?? tile(lastRemoved.current) ?? rootRef.current?.querySelector<HTMLElement>("[data-launchpad-id]"))?.focus();
    wasOpen.current = null;
  }, [openFolder]);

  // The popover keeps the tallest grid it has shown while open, so choosing a tab with fewer tiles does not make the
  // panel jump under the pointer.
  const [paneFloor, setPaneFloor] = useState(0);

  useLayoutEffect(() => {
    if (size !== "panel" || limit === undefined) return;

    const height = paneRef.current?.scrollHeight ?? 0;

    if (height > paneFloor) setPaneFloor(height);
  }, [activeTab, limit, paneFloor, size, visibleTiles.length]);

  // The floor is measured at run time.
  const paneStyle = useMemo<CSSProperties | undefined>(
    () => (size === "panel" && limit !== undefined && paneFloor > 0 ? { minHeight: paneFloor } : undefined),
    [limit, paneFloor, size],
  );

  useLaunchpadEdgeMotion(scrollRef, stickyRef, `${activeTab}:${visibleIds.join(",")}`);

  const gridClassName = cn(
    "nova-launchpad__grid",
    size === "expand" && "nova-launchpad__expand-grid",
    activeId && "nova-launchpad__grid--reordering",
    arranged && "nova-launchpad__grid--arranged",
  );

  const dragLayer =
    typeof document === "undefined"
      ? null
      : createPortal(
          <DragOverlay dropAnimation={intent?.type === "merge" || calm ? null : DROP} zIndex={DRAG_LAYER_Z}>
            {activeTile ? (
              <div
                className={cn(
                  "nova-launchpad__drag",
                  size === "expand" && "nova-launchpad__expand-grid",
                  intent?.type === "merge" && "nova-launchpad__drag--merging",
                )}
                style={dragVars}
              >
                {activeTile.kind === "folder" ? (
                  <LaunchpadFolder tileId={`${activeTile.id}-lifted`} name={activeTile.name} apps={activeTile.apps} index={0} newIds={newIds} size={size} onOpen={() => undefined} />
                ) : (
                  <LaunchpadItem app={activeTile.app} isNew={newIds.has(activeTile.app.id)} onSelect={() => undefined} />
                )}
              </div>
            ) : null}
          </DragOverlay>,
          document.body,
        );

  const grid = (
    <DndContext
      sensors={sensors}
      autoScroll={AUTO_SCROLL}
      accessibility={DRAG_ACCESSIBILITY}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={endDrag}
    >
      <SortableContext items={visibleIds} strategy={rectSortingStrategy}>
        {/* Keyed by tab, so the tiles of a newly chosen directorate arrive with the stagger. */}
        <div key={activeTab} className={gridClassName}>
          {visibleTiles.map((tile, index) => (
            <SortableTile
              key={tile.id}
              tile={tile}
              index={index}
              count={visibleTiles.length}
              size={size}
              newIds={newIds}
              mergeTarget={intent?.type === "merge" && intent.id === tile.id}
              calm={calm}
              fixed={!onAll}
              destinations={destinations}
              onSelect={handleSelect}
              onOpenFolder={handleOpenFolder}
              onNudge={handleNudge}
              onMoveTo={handleMoveTo}
              onFocusTile={focusTile}
            />
          ))}
        </div>
      </SortableContext>
      {dragLayer}
    </DndContext>
  );

  const body = (
    <div ref={scrollRef} className="nova-launchpad__scroll" inert={openFolder ? true : undefined}>
      <div ref={stickyRef} className="nova-launchpad__sticky">
        {showTabs ? (
          <TabsList aria-label={TABS_LABEL} className="nova-launchpad__tabs">
            <TabsTrigger value={LAUNCHPAD_ALL}>{ALL_LABEL}</TabsTrigger>
            {groups.map((group) => (
              <TabsTrigger key={group.id} value={group.id} title={group.name}>
                {group.shortName}
              </TabsTrigger>
            ))}
          </TabsList>
        ) : null}
      </div>
      {showTabs ? (
        <TabsContent ref={paneRef} value={activeTab} className="nova-launchpad__pane" style={paneStyle} tabIndex={-1}>
          {grid}
        </TabsContent>
      ) : (
        <div ref={paneRef} className="nova-launchpad__pane" style={paneStyle}>
          {grid}
        </div>
      )}
    </div>
  );

  const rootProps = {
    ref: rootRef,
    className: cn("nova-launchpad__surface", `nova-launchpad__surface--${size} nova-launchpad__surface--${size}`),
    ...noAnimateProps(noAnimate),
  };

  const overlays = (
    <>
      <div className="nova-launchpad__edge" aria-hidden="true" />
      <div role="status" className="nova-launchpad__sr">
        {announcement}
      </div>
      {folder ? (
        <div
          className={cn("nova-launchpad__folder-layer", !openFolder && "nova-launchpad__folder-layer--closing")}
          onClick={handleCloseFolder}
        >
          <div
            ref={folderPanelRef}
            role="group"
            aria-label={folder.name}
            className="nova-launchpad__folder-panel"
            style={origin}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="nova-launchpad__folder-header">
              {renaming ? (
                <input
                  className="nova-launchpad__folder-title nova-launchpad__folder-input"
                  defaultValue={folder.name}
                  maxLength={FOLDER_NAME_MAX}
                  aria-label={FOLDER_NAME_LABEL}
                  autoFocus
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={handleCommitRename}
                  onKeyDown={handleRenameKeyDown}
                />
              ) : (
                <button
                  type="button"
                  className="nova-launchpad__folder-title nova-launchpad__folder-rename"
                  title={RENAME_HINT}
                  onClick={handleStartRename}
                >
                  {folder.name}
                </button>
              )}
              <Button type="button" variant="ghost" size="sm" className="nova-launchpad__folder-close" aria-label={CLOSE_FOLDER_LABEL} onClick={handleCloseFolder}>
                <XIcon size={14} aria-hidden />
              </Button>
            </div>
            <div className="nova-launchpad__folder-scroll">
              <div className={cn("nova-launchpad__grid", size === "expand" && "nova-launchpad__expand-grid")}>
                {folder.apps.map((app, index) => (
                  <span key={app.id} className="nova-launchpad__folder-entry">
                    <LaunchpadItem app={app} index={index} isNew={newIds.has(app.id)} onSelect={handleSelect} />
                    <button
                      type="button"
                      className="nova-launchpad__folder-remove"
                      aria-label={`${REMOVE_FROM_FOLDER_LABEL}: ${app.name}`}
                      title={REMOVE_FROM_FOLDER_LABEL}
                      onClick={() => handleRemove(folder.folderId, app.id)}
                    >
                      <MinusIcon size={12} weight="bold" aria-hidden />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );

  if (showTabs) {
    return (
      <Tabs {...rootProps} value={activeTab} onValueChange={handleTabChange}>
        {body}
        {overlays}
      </Tabs>
    );
  }

  return (
    <div {...rootProps}>
      {body}
      {overlays}
    </div>
  );
}
