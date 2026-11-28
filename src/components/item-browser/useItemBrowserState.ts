import { useCallback, useMemo } from "react";
import { useTableState } from "../../hooks/useTableState";
import { useTabsState } from "../../hooks/useTabsState";
import type { ItemView } from "../../types/item-browser";

/**
 * The grid or list choice kept in the URL, shaped like `useState`, for
 * `ViewToggle`. The default leaves the param out, so shared links stay clean;
 * anything unrecognised in the URL reads as the default.
 *
 * ```tsx
 * const [view, setView] = useViewState();
 * <ViewToggle label="Records layout" value={view} onValueChange={setView} />
 * ```
 */
export function useViewState(paramKey = "view", defaultView: ItemView = "grid") {
  const [raw, setRaw] = useTabsState(paramKey, defaultView);
  const view: ItemView = raw === "grid" || raw === "list" ? raw : defaultView;
  const setView = useCallback((next: ItemView) => setRaw(next), [setRaw]);

  return useMemo(() => [view, setView] as const, [view, setView]);
}

export interface UseFacetStateOptions {
  /** The table's `paramPrefix`, when the page holds more than one table. */
  paramPrefix?: string;
}

/**
 * A facet's picked values kept in the URL, for `FacetFilter`. They live in the
 * same `f_<name>` param `TableFilter` reads, comma-separated, so the table's
 * filter count and clear-all include the facet, and a change goes back to page 1.
 *
 * ```tsx
 * const [directorates, setDirectorates] = useFacetState("directorate");
 * <FacetFilter name="directorate" label="Directorate" value={directorates} onValueChange={setDirectorates} options={...} />
 * ```
 */
export function useFacetState(name: string, options: UseFacetStateOptions = {}) {
  const { filters, setFilter } = useTableState({ paramPrefix: options.paramPrefix });
  const raw = filters[name] ?? "";

  const value = useMemo(
    () =>
      raw
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    [raw],
  );

  const setValue = useCallback(
    (next: string[]) => setFilter(name, next.length > 0 ? next.join(",") : null),
    [name, setFilter],
  );

  return useMemo(() => [value, setValue] as const, [value, setValue]);
}
