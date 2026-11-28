export interface InfiniteCursorClassNames {
  root?: string;
  loader?: string;
}

export interface InfiniteCursorProps {
  /** Fetch the next page. Called when the cursor scrolls into view, and again while it stays in view after a page lands. */
  loadNext: () => void;
  /** There is a next page. `false` renders nothing and stops observing (with TanStack Query: `hasNextPage`). */
  enabled: boolean;
  /** A page is being fetched; `loadNext` is not called again until it clears (with TanStack Query: `isFetchingNextPage`). */
  loading?: boolean;
  /** Text announced to screen readers while the loader shows. Default "Loading more". */
  label?: string;
  /** What it watches. Default `"scroll-parent"`, its nearest scrolling ancestor,
   * so it must sit inside the scroller under the last row. An element
   * overrides it; `null` is the viewport. */
  root?: Element | null | "scroll-parent";
  /** Start loading this far before the cursor is on screen. Default "400px". */
  rootMargin?: string;
  classNames?: InfiniteCursorClassNames;
  className?: string;
}
