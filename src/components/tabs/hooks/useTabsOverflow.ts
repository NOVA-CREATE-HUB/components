import { useLayoutEffect, type RefObject } from "react";

/** Room kept beside the active tab when it is scrolled into view, so the
 * neighbouring tab shows enough of itself to read as more tabs. */
const PEEK = 24;

const ACTIVE = '.nova-tabs__trigger[data-state="active"]';

/**
 * Keeps a horizontal tab strip that is wider than its space readable:
 * the active tab is scrolled fully into view whenever it changes, and the
 * list carries `data-overflow-start` / `data-overflow-end` while tabs are
 * hidden past either edge, so CSS can fade that edge.
 */
export function useTabsOverflow(listRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const list = listRef.current;

    if (!list || list.getAttribute("data-orientation") === "vertical") return;

    const markEdges = () => {
      const max = list.scrollWidth - list.clientWidth;
      list.toggleAttribute("data-overflow-start", list.scrollLeft > 1);
      list.toggleAttribute("data-overflow-end", max - list.scrollLeft > 1);
    };

    const revealActive = () => {
      const active = list.querySelector<HTMLElement>(ACTIVE);

      if (active && list.scrollWidth > list.clientWidth) {
        const start = active.offsetLeft - PEEK;
        const end = active.offsetLeft + active.offsetWidth + PEEK;

        if (start < list.scrollLeft) list.scrollLeft = Math.max(0, start);
        else if (end > list.scrollLeft + list.clientWidth) {
          list.scrollLeft = end - list.clientWidth;
        }
      }

      markEdges();
    };

    revealActive();
    list.addEventListener("scroll", markEdges, { passive: true });
    const resize = new ResizeObserver(revealActive);
    resize.observe(list);
    const changes = new MutationObserver(revealActive);
    changes.observe(list, { subtree: true, attributeFilter: ["data-state"], childList: true });

    return () => {
      list.removeEventListener("scroll", markEdges);
      resize.disconnect();
      changes.disconnect();
    };
  }, [listRef]);
}
