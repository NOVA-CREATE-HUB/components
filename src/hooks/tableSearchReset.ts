import { useCallback } from "react";
import { getRouterAdapter } from "../adapters/registry";
import { searchParamState } from "../adapters/search-param-state";
import type { RouterAdapterValue } from "../types/router-adapter";

/** Drop the table's unsaved search edit. `value` is the search about to be written, so an input already showing it keeps its text. */
export function resetTableSearch(setSearchParams: RouterAdapterValue["setSearchParams"], paramPrefix?: string, value?: string) {
  searchParamState(setSearchParams)?.cancelSearch(paramPrefix ? `${paramPrefix}.search` : "search", value);
}

/** Cancel a pending edit before a consumer's custom URL reset, within its router provider. */
export function useTableSearchReset(paramPrefix?: string) {
  const { setSearchParams } = getRouterAdapter();

  return useCallback(() => resetTableSearch(setSearchParams, paramPrefix), [setSearchParams, paramPrefix]);
}
