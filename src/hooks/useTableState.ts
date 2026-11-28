import { useCallback, useMemo } from "react";
import { getRouterAdapter } from "../adapters/registry";
import { useTableFilter } from "./useTableFilter";
import { readPageSize, readPositiveInt } from "../utils/pageParams";
import { resetTableSearch } from "./tableSearchReset";

// Re-export from useTableFilter for convenience
export type {
  UseTableFilterOptions,
  UseTableFilterReturn,
} from "./useTableFilter";

export { useTableFilter } from "./useTableFilter";

export type TableFilters = Record<string, string | null | undefined>;

export interface UseTableStateOptions<
  TFilters extends TableFilters = TableFilters,
> {
  defaultPage?: number;
  defaultPageSize?: number;
  /** Explicit options cap the page size; pass the same sizes to TablePagination. */
  pageSizeOptions?: number[];
  defaultSearch?: string;
  defaultFilters?: Partial<TFilters>;
  defaultSort?: { column: string; direction: "asc" | "desc" } | null;
  paramPrefix?: string;
}

export interface UseTableStateReturn<
  TFilters extends TableFilters = TableFilters,
> {
  page: number;
  pageSize: number;
  pageSizeOptions: number[];
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  search: string;
  setSearch: (search: string) => void;
  filters: Readonly<Record<string, string>>;
  setFilters: (filters: Partial<TFilters>) => void;
  setFilter: <K extends keyof TFilters>(key: K, value: TFilters[K]) => void;
  sort: { column: string; direction: "asc" | "desc" } | null;
  setSort: (sort: { column: string; direction: "asc" | "desc" } | null) => void;
  resetAll: () => void;
}

function paramKey(prefix: string | undefined, key: string): string {
  return prefix ? `${prefix}.${key}` : key;
}

export function useTableState<TFilters extends TableFilters = TableFilters>(
  options: UseTableStateOptions<TFilters> = {},
): UseTableStateReturn<TFilters> {
  const {
    defaultPage = 1,
    defaultPageSize = 10,
    pageSizeOptions = [10, 20, 50, 100],
    defaultSearch = "",
    defaultFilters,
    defaultSort = null,
    paramPrefix,
  } = options;

  const pageKey = paramKey(paramPrefix, "page");
  const sizeKey = paramKey(paramPrefix, "pageSize");
  const searchKey = paramKey(paramPrefix, "search");
  const sortKey = paramKey(paramPrefix, "sort");
  const dirKey = paramKey(paramPrefix, "direction");

  // The adapter's setter starts each updater from the newest pending write, so back-to-back writes compose.
  const { searchParams, setSearchParams: writeSearchParams } = getRouterAdapter();

  const page = readPositiveInt(searchParams, pageKey, defaultPage);
  const pageSize = readPageSize(searchParams, sizeKey, defaultPageSize, options.pageSizeOptions);
  const search = searchParams.get(searchKey) ?? defaultSearch;

  const { filters } = useTableFilter({
    defaults: Object.fromEntries(Object.entries(defaultFilters ?? {}).flatMap(([key, value]) => value === undefined || value === null ? [] : [[key, value]])),
    paramPrefix,
  });

  const sortColumn = searchParams.get(sortKey);
  const sortDir = searchParams.get(dirKey);

  const sort: { column: string; direction: "asc" | "desc" } | null = useMemo(
    () =>
      sortColumn && (sortDir === "asc" || sortDir === "desc")
        ? { column: sortColumn, direction: sortDir }
        : defaultSort,
    [sortColumn, sortDir, defaultSort],
  );

  const setPage = useCallback(
    (p: number) => {
      writeSearchParams(
        (base) => {
          const next = new URLSearchParams(base);
          next.set(pageKey, String(p));

          return next;
        },
        { replace: false },
      );
    },
    [writeSearchParams, pageKey],
  );

  const setPageSize = useCallback(
    (ps: number) => {
      writeSearchParams(
        (base) => {
          const next = new URLSearchParams(base);
          next.set(sizeKey, String(ps));
          next.set(pageKey, String(defaultPage));

          return next;
        },
        { replace: true },
      );
    },
    [writeSearchParams, sizeKey, pageKey, defaultPage],
  );

  const setSearch = useCallback(
    (value: string) => {
      resetTableSearch(writeSearchParams, paramPrefix, value);
      writeSearchParams(
        (base) => {
          const next = new URLSearchParams(base);

          if (value) {
            next.set(searchKey, value);
          } else {
            next.delete(searchKey);
          }

          next.set(pageKey, String(defaultPage));

          return next;
        },
        { replace: true },
      );
    },
    [paramPrefix, writeSearchParams, searchKey, pageKey, defaultPage],
  );

  const setFilters = useCallback(
    (nextFilters: Partial<TFilters>) => {
      writeSearchParams(
        (base) => {
          const next = new URLSearchParams(base);
          // Manually apply filter writes using the same key pattern
          const filterPrefix = paramKey(paramPrefix, "f_");

          for (const key of Array.from(next.keys())) {
            if (key.startsWith(filterPrefix)) {
              next.delete(key);
            }
          }

          for (const [key, value] of Object.entries(
            nextFilters,
          )) {
            if (value != null && value !== "") {
              next.set(`${filterPrefix}${key}`, value);
            }
          }

          next.set(pageKey, String(defaultPage));

          return next;
        },
        { replace: true },
      );
    },
    [writeSearchParams, paramPrefix, pageKey, defaultPage],
  );

  const setFilter = useCallback(
    <K extends keyof TFilters>(key: K, value: TFilters[K]) => {
      writeSearchParams(
        (base) => {
          const next = new URLSearchParams(base);
          const filterPrefix = paramKey(paramPrefix, "f_");
          const fullKey = `${filterPrefix}${String(key)}`;

          if (value != null && value !== "") {
            next.set(fullKey, String(value));
          } else {
            next.delete(fullKey);
          }

          next.set(pageKey, String(defaultPage));

          return next;
        },
        { replace: true },
      );
    },
    [writeSearchParams, paramPrefix, pageKey, defaultPage],
  );

  const setSort = useCallback(
    (nextSort: { column: string; direction: "asc" | "desc" } | null) => {
      writeSearchParams(
        (base) => {
          const next = new URLSearchParams(base);

          if (nextSort) {
            next.set(sortKey, nextSort.column);
            next.set(dirKey, nextSort.direction);
          } else {
            next.delete(sortKey);
            next.delete(dirKey);
          }

          next.set(pageKey, "1");

          return next;
        },
        { replace: true },
      );
    },
    [writeSearchParams, sortKey, dirKey, pageKey],
  );

  const resetAll = useCallback(() => {
    resetTableSearch(writeSearchParams, paramPrefix);
    writeSearchParams(
      (base) => {
        const next = new URLSearchParams(base);

        for (const key of Array.from(next.keys())) {
          const ownedKeys = [pageKey, sizeKey, searchKey, sortKey, dirKey];
          const filterPrefix = paramKey(paramPrefix, "f_");

          if (ownedKeys.includes(key) || key.startsWith(filterPrefix)) {
            next.delete(key);
          }
        }

        return next;
      },
      { replace: true },
    );
  }, [writeSearchParams, paramPrefix, pageKey, sizeKey, searchKey, sortKey, dirKey]);

  return useMemo(
    () => ({
      page,
      pageSize,
      pageSizeOptions,
      setPage,
      setPageSize,
      search,
      setSearch,
      filters,
      setFilters,
      setFilter,
      sort,
      setSort,
      resetAll,
    }),
    [
      page,
      pageSize,
      pageSizeOptions,
      setPage,
      setPageSize,
      search,
      setSearch,
      filters,
      setFilters,
      setFilter,
      sort,
      setSort,
      resetAll,
    ],
  );
}
