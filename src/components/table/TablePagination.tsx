import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useCallback } from "react";
import { getRouterAdapter } from "../../hooks/../adapters/registry";
import { Dropdown } from "../dropdown/Dropdown";
import { cn } from "../../utils/cn";
import { readPageSize, readPositiveInt } from "../../utils/pageParams";
import { Button } from "../button";
import { useTableContext } from "./TableContext";
import type { PaginationControlsProps, PaginationProps } from "../../types/table";
import { TABLE_LABELS } from "./labels";
import "./styles/table.css";

const NO_RECORDS_LABEL = "No records";

function paramKey(prefix: string | undefined, key: string): string {
  return prefix ? `${prefix}.${key}` : key;
}

function getPageNumbers(
  current: number,
  total: number,
  maxVisible: number,
): (number | "ellipsis")[] {
  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const nearStart = current <= Math.floor(maxVisible / 2) + 1;
  const nearEnd = current >= total - Math.floor(maxVisible / 2) - 1;

  let middleSize: number;
  let start: number;
  let hasLeftEllipsis = false;
  let hasRightEllipsis = false;

  if (nearStart) {
    middleSize = maxVisible - 2;
    start = 1;
    hasRightEllipsis = true;
  } else if (nearEnd) {
    middleSize = maxVisible - 2;
    start = total - middleSize + 1;
    hasLeftEllipsis = true;
  } else {
    middleSize = Math.max(1, maxVisible - 4);
    const half = Math.floor(middleSize / 2);
    start = current - half;
    hasLeftEllipsis = true;
    hasRightEllipsis = true;
  }

  const pages: (number | "ellipsis")[] = [];

  if (start > 1) {
    pages.push(1);

    if (hasLeftEllipsis) pages.push("ellipsis" as const);
  }

  for (let i = start; i < start + middleSize && i <= total; i++) {
    pages.push(i);
  }

  const end = start + middleSize - 1;

  if (end < total) {
    if (hasRightEllipsis) pages.push("ellipsis" as const);
    pages.push(total);
  }

  return pages;
}

export const TablePagination = /* @__PURE__ */ forwardRef<HTMLDivElement, PaginationControlsProps>(
  function TablePagination({ defaultPageSize, pageSizeOptions = [10, 20, 50, 100], ...props }, ref) {
  const { paramPrefix, error } = useTableContext();
  const pageKey = paramKey(paramPrefix, "page");
  const sizeKey = paramKey(paramPrefix, "pageSize");

  const { searchParams, setSearchParams } = getRouterAdapter();

  const page = readPositiveInt(searchParams, pageKey, 1);

  const pageSize = readPageSize(
    searchParams,
    sizeKey,
    defaultPageSize ?? pageSizeOptions[0],
    pageSizeOptions,
  );

  const setPage = useCallback(
    (p: number) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set(pageKey, String(p));

          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams, pageKey],
  );

  const setPageSize = useCallback(
    (ps: number) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set(sizeKey, String(ps));
          next.set(pageKey, "1");

          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams, sizeKey, pageKey],
  );

  return <Pagination {...props} ref={ref} page={page} pageSize={pageSize}
    pageSizeOptions={pageSizeOptions} onPageChange={setPage} onPageSizeChange={setPageSize}
    disabled={Boolean(error)} totalItems={error ? undefined : props.totalItems}
    unavailableLabel={error ? TABLE_LABELS.unknownTotal : undefined} />;
});

export const Pagination = /* @__PURE__ */ forwardRef<HTMLDivElement, PaginationProps>(
function Pagination({
  page: requestedPage, pageSize: requestedPageSize, totalPages, totalItems,
  pageSizeOptions = [10, 20, 50, 100], visiblePages = 10, classNames, className,
  renderResults, onPageChange: setPage, onPageSizeChange: setPageSize, disabled = false, unavailableLabel,
}, ref) {
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = Number.isSafeInteger(requestedPageSize) && requestedPageSize > 0 ? requestedPageSize : (pageSizeOptions[0] ?? 10);

  /* The server's page count wins; the item count is the fallback. The page
     buttons, the arrows and the results line all read this one count, so
     `totalPages={0}` with 42 items shows five buttons, not a range with none. */
  const pageCount =
    totalPages != null && totalPages >= 1 ? totalPages : Math.ceil((totalItems ?? 0) / pageSize);

  const knownTotal = totalItems != null || totalPages != null;
  const lastPage = Math.max(1, pageCount);

  /* A page past the end (a stale link, a list that shrank) shows no rows, so
     the line says so ("Showing 0 of 42") rather than naming rows the table
     does not hold. The URL is left alone: totals often arrive after the page
     does, and rewriting it then would lose a valid deep link. */
  const pastEnd = (knownTotal && page > lastPage) || (page - 1) * pageSize >= (totalItems ?? Infinity);
  const canPrev = page > 1;
  const canNext = !knownTotal || page < lastPage;
  const start = totalItems && !pastEnd ? (page - 1) * pageSize + 1 : 0;
  const end = totalItems && !pastEnd ? Math.min(page * pageSize, totalItems) : 0;

  /* An empty list reads "No records", the NOVA CREATE HUB Kit pager's own wording. */
  const resultsText = !totalItems
    ? NO_RECORDS_LABEL
    : pastEnd
      ? `Showing 0 of ${totalItems}`
      : `Showing ${start}-${end} of ${totalItems}`;

  const pageNumbers = getPageNumbers(page, pageCount, visiblePages);

  return (
    <div
      role="navigation"
      aria-label="Pagination"
      ref={ref}
      className={cn("nova-table__pagination", classNames?.root, className)}
    >
      {unavailableLabel && <span role="status">{unavailableLabel}</span>}
      {totalItems != null && (
        <div className={cn("nova-table__page-results", classNames?.results)}>
          {renderResults ? renderResults({ start, end, total: totalItems }) : resultsText}
          <Dropdown
            // DS-03: the trigger's only text is the selected value ("10 per
            // page"), which tells a screen reader the state and not the purpose.
            disabled={disabled || !setPageSize}
            aria-label="Rows per page"
            className={cn("nova-table__page-size", classNames?.pageSize)}
            value={String(pageSize)}
            onValueChange={(v) => v && setPageSize?.(Number(v))}
            options={pageSizeOptions.map((s) => ({
              value: String(s),
              label: `${s} per page`,
            }))}
          />
        </div>
      )}

      <div className={cn("nova-table__pagination-pages", classNames?.pages)}>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled || !canPrev}
          // From past the end, one press lands on the last page that has rows.
          onClick={() => setPage(knownTotal ? Math.min(page - 1, lastPage) : page - 1)}
          aria-label="Previous page"
        >
          <CaretLeftIcon size={14} aria-hidden />
          Previous
        </Button>

        {pageNumbers.map((p, i) =>
          p === "ellipsis" ? (
            <span
              key={`ellipsis-${i}`}
              className={cn("nova-table__page-ellipsis", classNames?.ellipsis)}
            >
              &hellip;
            </span>
          ) : (
            <Button
              key={p}
              disabled={disabled}
              variant={p === page ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setPage(p)}
              aria-current={p === page ? "page" : undefined}
            >
              {p}
            </Button>
          ),
        )}

        <Button
          variant="ghost"
          size="sm"
          disabled={disabled || !canNext}
          onClick={() => setPage(page + 1)}
          aria-label="Next page"
        >
          Next
          <CaretRightIcon size={14} aria-hidden />
        </Button>
      </div>
    </div>
  );
});
