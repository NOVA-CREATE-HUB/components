import { useEffect, useRef, useState, type RefObject } from "react";

export interface UseInViewOptions {
  /** What to watch against: an element, `null` for the viewport (default), or
   * `"scroll-parent"` for the nearest scrolling ancestor. */
  root?: Element | null | "scroll-parent";
  /** Grow or shrink the root's box before checking, for example "200px" to fire early. Default "0px". */
  rootMargin?: string;
  /** How much of the element must show, 0 to 1. Default 0 (any pixel). */
  threshold?: number;
  /** Stay `true` after the first time the element is seen, for one-off entrance animations. Default `false`. */
  once?: boolean;
  /** `false` stops observing and reports `false`. Default `true`. */
  enabled?: boolean;
}

export interface UseInViewReturn<T extends Element> {
  /** Attach to the element to watch. It must be rendered whenever `enabled` is true. */
  ref: RefObject<T | null>;
  /** Whether the element is in view right now (or has been, with `once`). */
  inView: boolean;
}

/** The nearest ancestor that scrolls vertically, or null for the viewport. */
export function findScrollParent(node: Element): Element | null {
  let parent = node.parentElement;

  while (parent && parent !== document.body && parent !== document.documentElement) {
    const { overflowY } = getComputedStyle(parent);

    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") return parent;
    parent = parent.parentElement;
  }

  return null;
}

/** Whether an element is on screen. The observer starts in an effect, after
 * React has set `ref.current`, so a plain ref is enough. Without
 * IntersectionObserver it reports `true`, so gated content still shows. */
export function useInView<T extends Element = HTMLDivElement>({
  root = null,
  rootMargin = "0px",
  threshold = 0,
  once = false,
  enabled = true,
}: UseInViewOptions = {}): UseInViewReturn<T> {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;

    if (!enabled || !node) {
      if (!once) setInView(false);

      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);

        if (once) {
          if (visible) {
            setInView(true);
            observer.disconnect();
          }

          return;
        }

        setInView(visible);
      },
      {
        root: root === "scroll-parent" ? findScrollParent(node) : root,
        rootMargin,
        threshold,
      },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [root, rootMargin, threshold, once, enabled]);

  return { ref, inView };
}
