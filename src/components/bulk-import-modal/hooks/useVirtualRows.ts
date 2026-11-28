import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { clampOffset, logicalScrollOffset, physicalScrollOffset, scrollGeometry, virtualRowWindow } from "../utils/virtualRowWindow";

function nestedScrollerCanMove(target: EventTarget | null, container: HTMLElement, delta: number) {
  if (!(target instanceof Element)) return false;

  for (let node = target; node !== container && node.parentElement; node = node.parentElement) {
    if (node instanceof HTMLElement && node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY)) {
      if (delta < 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight) return true;
    }
  }

  return false;
}

/** Fixed-height rows use constant-size scroll geometry, not one cached measurement per record. */
export function useVirtualRows(scrollRef: RefObject<HTMLDivElement | null>, count: number, rowHeight: number) {
  const [viewport, setViewport] = useState({ height: 0, header: 0, physical: 0, logical: 0 });
  const logicalRef = useRef(0);
  const previousRowHeight = useRef(rowHeight);
  const previousRange = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = scrollRef.current;

    if (!element) return;

    let frame = 0;
    let focusFrame = 0;
    let focusReveal = false;
    let correctFocusBounds = true;
    let lastPhysical = element.scrollTop;
    let expectedPhysical: number | null = null;
    const bodyHeight = scrollGeometry({ count, rowHeight, viewportHeight: 0, headerHeight: 0 }).height;
    const metrics = () => ({ count, rowHeight, viewportHeight: element.clientHeight, headerHeight: Math.max(0, element.scrollHeight - bodyHeight) });

    const publish = (logical: number) => {
      const current = metrics();
      const geometry = scrollGeometry(current);
      const next = { height: current.viewportHeight, header: current.headerHeight, physical: element.scrollTop, logical: clampOffset(logical, geometry.logicalRange) };
      lastPhysical = next.physical;
      logicalRef.current = next.logical;
      previousRange.current = geometry.logicalRange;
      setViewport(previous => previous.height === next.height && previous.header === next.header && previous.physical === next.physical && previous.logical === next.logical ? previous : next);
    };

    const move = (logical: number) => {
      const geometry = scrollGeometry(metrics());
      logicalRef.current = clampOffset(logical, geometry.logicalRange);
      element.scrollTop = physicalScrollOffset(logicalRef.current, geometry);
      // Preserve sub-pixel logical movement when a browser rounds scrollTop.
      expectedPhysical = element.scrollTop;
      publish(logicalRef.current);
    };

    const measure = () => {
      const geometry = scrollGeometry(metrics());
      const atEnd = previousRange.current !== null && previousRange.current > 0 && Math.abs(logicalRef.current - previousRange.current) < 1;
      const logical = atEnd ? geometry.logicalRange : logicalRef.current * rowHeight / previousRowHeight.current;

      previousRowHeight.current = rowHeight;
      move(logical);
    };

    const scroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const physical = element.scrollTop;
        const reveal = focusReveal;
        const correctBounds = correctFocusBounds;
        const geometry = scrollGeometry(metrics());
        focusReveal = false;
        correctFocusBounds = true;

        if (reveal && geometry.compressed) {
          let delta = physical - lastPhysical;
          const active = element.ownerDocument.activeElement;

          if (correctBounds && active instanceof HTMLElement && element.contains(active) && active.closest("[data-index]")) {
            const viewportBounds = element.getBoundingClientRect();
            const controlBounds = active.getBoundingClientRect();

            if (viewportBounds.height > 0 && controlBounds.height > 0) {
              const top = viewportBounds.top + element.clientTop + metrics().headerHeight;
              const bottom = viewportBounds.top + element.clientTop + element.clientHeight;

              if (controlBounds.top < top) delta += controlBounds.top - top;
              else if (controlBounds.bottom > bottom) delta += controlBounds.bottom - bottom;
            }
          }

          move(logicalRef.current + delta);
        } else if (expectedPhysical !== null && physical === expectedPhysical) publish(logicalRef.current);
        else {
          expectedPhysical = null;
          publish(logicalScrollOffset(physical, geometry));
        }
      });
    };

    // Focus scrolling can happen before focusin; the next frame observes either event order.
    const revealFocus = (event?: Event) => {
      if (event?.type === "focusin" && event.target === element) return;
      focusReveal = true;
      correctFocusBounds = true;
      scroll();
    };

    const pointer = (event: PointerEvent) => {
      focusReveal = false;

      if (event.target !== element) revealFocus();
    };

    const wheel = (event: WheelEvent) => {
      const geometry = scrollGeometry(metrics());

      if (!geometry.compressed || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.cancelable) return;

      const unit = event.deltaMode === 1 ? (Number.parseFloat(getComputedStyle(element).lineHeight) || 16) : event.deltaMode === 2 ? element.clientHeight : 1;
      const delta = event.deltaY * unit;

      if (nestedScrollerCanMove(event.target, element, delta)) return;

      if (clampOffset(logicalRef.current + delta, geometry.logicalRange) === logicalRef.current) return;

      event.preventDefault();
      focusReveal = false;
      move(logicalRef.current + delta);
    };

    const keyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      if (event.target instanceof Element && event.target.closest('input:not([type=checkbox]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]),textarea,select,[contenteditable]:not([contenteditable=false]),[role=combobox],[role=slider],[role=spinbutton],[role=radio],[role=listbox],[role=menu],[role=tablist]') && event.key !== "PageDown" && event.key !== "PageUp") {
        revealFocus();

        if (event.key === "Home" || event.key === "End") {
          correctFocusBounds = false;
          const field = event.target;

          // macOS browsers, and others once the caret is at that end, scroll the whole list instead, unmounting the row. Move the caret here and bring it into view.
          if (field instanceof HTMLInputElement && field.selectionStart !== null) {
            event.preventDefault();
            const home = event.key === "Home";
            const caret = home ? 0 : field.value.length;

            field.setSelectionRange(caret, caret);
            field.scrollLeft = home ? 0 : field.scrollWidth;
          }
        }

        return;
      }

      const geometry = scrollGeometry(metrics());

      if (!geometry.compressed) return;

      let delta: number | undefined;

      switch (event.key) {
        case "ArrowDown": delta = rowHeight; break;
        case "ArrowUp": delta = -rowHeight; break;
        case "PageDown": delta = Math.max(rowHeight, element.clientHeight - metrics().headerHeight - rowHeight); break;
        case "PageUp": delta = -Math.max(rowHeight, element.clientHeight - metrics().headerHeight - rowHeight); break;
        case "Home": delta = -geometry.logicalRange; break;
        case "End": delta = geometry.logicalRange; break;
      }

      if (delta === undefined || nestedScrollerCanMove(event.target, element, delta)) return;

      event.preventDefault();
      focusReveal = false;
      move(logicalRef.current + delta);
      const target = event.target;

      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        if (target instanceof HTMLElement && !target.isConnected && element.ownerDocument.activeElement === element.ownerDocument.body) element.focus({ preventScroll: true });
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", scroll, { passive: true });
    element.addEventListener("wheel", wheel, { passive: false });
    element.addEventListener("keydown", keyboard);
    element.addEventListener("focusin", revealFocus);
    element.addEventListener("beforeinput", revealFocus);
    element.addEventListener("pointerdown", pointer);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(focusFrame);
      element.removeEventListener("scroll", scroll);
      element.removeEventListener("wheel", wheel);
      element.removeEventListener("keydown", keyboard);
      element.removeEventListener("focusin", revealFocus);
      element.removeEventListener("beforeinput", revealFocus);
      element.removeEventListener("pointerdown", pointer);
    };
  }, [scrollRef, count, rowHeight]);

  const metrics = { count, rowHeight, viewportHeight: viewport.height, headerHeight: viewport.header };
  const atEnd = previousRange.current !== null && previousRange.current > 0 && Math.abs(viewport.logical - previousRange.current) < 1;

  const logical = rowHeight !== previousRowHeight.current && atEnd
    ? scrollGeometry(metrics).logicalRange
    : viewport.logical * rowHeight / previousRowHeight.current;

  return virtualRowWindow(metrics, viewport.physical, logical);
}
