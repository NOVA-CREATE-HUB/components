import type { AriaAttributes } from "react";
import type { ReactNode } from "react";
import type { AccessibleName } from "./accessible-name";

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Leading icon/adornment rendered before the label (e.g. a star). */
  icon?: ReactNode;
  /** How many items carry this value, shown muted at the end of the row (a facet count). */
  count?: number;
}

export interface ComboboxClassNames {
  root?: string;
  trigger?: string;
  content?: string;
  input?: string;
  list?: string;
  item?: string;
  itemIcon?: string;
  itemCheck?: string;
  empty?: string;
  loading?: string;
}

interface ComboboxBaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  clearable?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  emptyMessage?: ReactNode;
  /** Formats the selected trigger content for single or multiple selection. */
  selectedLabel?: (selected: ComboboxOption[]) => ReactNode;
  classNames?: ComboboxClassNames;
  className?: string;
  name?: string;
  /** Opens and closes the list without the enter and exit motion. */
  noAnimate?: boolean;
  /** More options exist than the ones passed (TanStack Query: `hasNextPage`);
   * an InfiniteCursor at the end of the list calls `onLoadMore` in view.
   * Recommended for any server-backed list. */
  hasMore?: boolean;
  /** Fetch the next page of options and pass them in `options` (with TanStack Query: `fetchNextPage`). */
  onLoadMore?: () => void;
  /** A page is being fetched; `onLoadMore` is not called again until it clears (`isFetchingNextPage`). */
  loadingMore?: boolean;
  /** Text announced while the next page loads. Default "Loading more options". */
  loadingMoreLabel?: string;
  /**
   * Search on the server. When set, each change to the search box calls this with the typed
   * term (and with "" when the list closes), and `options` are shown exactly as passed, never
   * filtered in the browser. Pass the matches for the term and keep the selected option in
   * `options` so the trigger stays named. `loading` may be set while each search runs: the
   * search box keeps its focus and term, and only the list shows the loading state.
   * Without it, the loaded options are filtered in the browser.
   */
  onSearchChange?: (term: string) => void;
}

export type ComboboxProps =
  | (ComboboxBaseProps & AccessibleName & {
      multiple?: false;
      value: string | null;
      onValueChange: (value: string | null) => void;
    })
  | (ComboboxBaseProps & AccessibleName & {
      multiple: true;
      value: string[];
      onValueChange: (value: string[]) => void;
    });
