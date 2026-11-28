import { useCallback, useEffect, useRef, useState } from "react";

export interface UseInfiniteScrollOptions {
  /** Called when the sentinel scrolls into view and there is more to fetch. Fetch the next page and add it to your list. */
  onLoadMore: () => void;
  /** Whether more items exist. Set `false` when the list is complete: nothing is observed and `onLoadMore` stops firing. Default `true`. */
  hasMore?: boolean;
  /** Whether a page is being fetched. While `true`, `onLoadMore` does not fire again. Default `false`. */
  loading?: boolean;
  /** Start loading this far before the sentinel is on screen. Default `"400px"`. */
  rootMargin?: string;
  /** The scroll container to watch against. Default: the viewport. */
  root?: Element | null;
}

export interface UseInfiniteScrollReturn {
  /** Attach to a node at the end of the list, usually the loader. */
  sentinelRef: (node: Element | null) => void;
  /** Whether the sentinel is currently in view. */
  inView: boolean;
}

/**
 * Infinite scroll without owning the data. Put `sentinelRef` on an element
 * after the last item; when it comes into view and `hasMore` is true,
 * `onLoadMore` fires. It fires again if, once the new page is in, the
 * sentinel is still in view (a short list or a tall screen), and never while
 * `loading` is true.
 */
export function useInfiniteScroll({
  onLoadMore,
  hasMore = true,
  loading = false,
  rootMargin = "400px",
  root = null,
}: UseInfiniteScrollOptions): UseInfiniteScrollReturn {
  const [node, setNode] = useState<Element | null>(null);
  const [inView, setInView] = useState(false);
  // Latest callback without re-running the observer effect each render.
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;

  const sentinelRef = useCallback((next: Element | null) => setNode(next), []);

  useEffect(() => {
    if (!node || !hasMore || typeof IntersectionObserver === "undefined") {
      setInView(false);

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { root, rootMargin },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [node, hasMore, root, rootMargin]);

  // Fires on entering view, and again whenever a finished load leaves the
  // sentinel in view.
  useEffect(() => {
    if (inView && hasMore && !loading) onLoadMoreRef.current();
  }, [inView, hasMore, loading]);

  return { sentinelRef, inView };
}
