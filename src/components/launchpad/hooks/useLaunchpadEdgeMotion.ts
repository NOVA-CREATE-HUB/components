import { useEffect, type RefObject } from "react";

/** How far from an edge, in pixels, a tile starts to shrink and fade. */
const EDGE_ZONE = 96;

const CELL_SELECTOR = "[data-launchpad-cell]";

/** The element that scrolls the grid: the grid's own scroller, or on a phone the panel around it, which grows and scrolls in its place. */
function scrollBox(scroller: HTMLElement): HTMLElement {
  for (let box: HTMLElement | null = scroller; box && box !== document.body; box = box.parentElement) {
    const overflow = getComputedStyle(box).overflowY;

    if ((overflow === "auto" || overflow === "scroll") && box.scrollHeight > box.clientHeight) return box;
  }

  return scroller;
}

/**
 * Shrinks and fades tiles as they near the top or bottom of the scroll area,
 * where the sticky tab strip and the blurred edges overlap them. Writes one
 * `--nova-launchpad-edge` value (0 at the edge, 1 clear of it) on each tile;
 * the stylesheet turns it into scale and opacity. An edge with nothing
 * scrolled past it leaves its tiles at full size.
 */
export function useLaunchpadEdgeMotion(scrollRef: RefObject<HTMLElement | null>, stickyRef: RefObject<HTMLElement | null>, revision: string) {
  useEffect(() => {
    const scroller = scrollRef.current;

    if (!scroller) return undefined;

    let frame = 0;

    let box = scrollBox(scroller);

    const update = () => {
      frame = 0;
      const bounds = box.getBoundingClientRect();
      const sticky = stickyRef.current;
      // Tiles pass under the tab strip where there is one, and under the top of the scroll box where there is none.
      const top = sticky && sticky.offsetHeight > 0 ? sticky.getBoundingClientRect().bottom : bounds.top;
      const hiddenAbove = box.scrollTop;
      const hiddenBelow = box.scrollHeight - box.clientHeight - box.scrollTop;
      // An edge eases in over the first pixels scrolled past it, so tiles do not jump when scrolling starts.
      const topStrength = Math.min(hiddenAbove / EDGE_ZONE, 1);
      const bottomStrength = Math.min(hiddenBelow / EDGE_ZONE, 1);
      const surface = scroller.parentElement;

      // The blurred edges show only where something is scrolled out of view.
      surface?.style.setProperty("--nova-launchpad-above", topStrength.toFixed(3));
      surface?.style.setProperty("--nova-launchpad-below", bottomStrength.toFixed(3));

      scroller.querySelectorAll<HTMLElement>(CELL_SELECTOR).forEach((cell) => {
        const rect = cell.getBoundingClientRect();
        const centre = rect.top + rect.height / 2;
        const fromTop = Math.min(Math.max((centre - top) / EDGE_ZONE, 0), 1);
        const fromBottom = Math.min(Math.max((bounds.bottom - centre) / EDGE_ZONE, 0), 1);
        const edge = Math.min(1 - topStrength * (1 - fromTop), 1 - bottomStrength * (1 - fromBottom));

        cell.style.setProperty("--nova-launchpad-edge", edge.toFixed(3));
      });
    };

    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };

    const listen = () => {
      box.removeEventListener("scroll", schedule);
      box = scrollBox(scroller);
      box.addEventListener("scroll", schedule, { passive: true });
      schedule();
    };

    // The scroll box can change while open: "See more" on a phone hands scrolling to the panel.
    const resized = new ResizeObserver(listen);

    update();
    listen();
    resized.observe(scroller);
    window.addEventListener("resize", listen);

    return () => {
      resized.disconnect();
      box.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", listen);

      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [scrollRef, stickyRef, revision]);
}
