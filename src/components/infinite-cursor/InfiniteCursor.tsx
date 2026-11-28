import { useEffect, useRef } from "react";
import type { InfiniteCursorProps } from "../../types/infinite-cursor";
import { cn } from "../../utils/cn";
import { useInView } from "../../hooks/useInView";
import { DotsLoader } from "../dots-loader/DotsLoader";
import "./styles/infinite-cursor.css";

/** End of an infinite list: the last child inside the scroller, under the last
 * row. Watches its nearest scrolling ancestor and calls `loadNext` while in
 * view, `enabled` and not `loading`, so a short page refills without a scroll. */
export function InfiniteCursor({
  loadNext,
  enabled,
  loading = false,
  label = "Loading more",
  root = "scroll-parent",
  rootMargin = "400px",
  classNames,
  className,
}: InfiniteCursorProps) {
  const { ref, inView } = useInView<HTMLDivElement>({ root, rootMargin, enabled });
  // Latest callback, so a new function each render does not refire the effect.
  const loadNextRef = useRef(loadNext);
  loadNextRef.current = loadNext;

  useEffect(() => {
    if (enabled && inView && !loading) loadNextRef.current();
  }, [enabled, inView, loading]);

  if (!enabled) return null;

  return (
    <div ref={ref} className={cn("nova-infinite-cursor", classNames?.root, className)}>
      <DotsLoader size="sm" label={label} className={classNames?.loader} />
    </div>
  );
}
