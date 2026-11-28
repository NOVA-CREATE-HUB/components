import { ArrowDownIcon, ArrowUpIcon, ArrowsDownUpIcon, DotsThreeIcon } from "@phosphor-icons/react/ssr";
import { z } from "zod";
import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
  type Ref,
  type ForwardedRef,
} from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Checkbox } from "../checkbox/Checkbox";
import { TableErrorState } from "./TableErrorState";
import { EmptyState } from "../empty-state/EmptyState";
import {
  Popover,
  PopoverAnchor,
  PopoverTrigger,
  PopoverContent,
  PopoverPortal,
} from "../popover/Popover";
import { TableBulkActions } from "./TableBulkActions";
import { getRouterAdapter } from "../../adapters/registry";
import type {
  TableColumn,
  TableContentProps,
  TableFooterProps,
} from "../../types/table";
import type { TableProps, SortDirection } from "../../types/table";
import { cn } from "../../utils/cn";
import { focusFirstMenuItem, handleMenuKeyDown } from "../../utils/menuKeyboard";
import "./styles/table.css";
import "../popover/styles/actions-menu.css";
import { TableContext, useTableContext } from "./TableContext";

/**
 * True when the URL carries an active search term or any filter value for
 * this table's param namespace, so an empty result means "nothing matched",
 * not "nothing exists". Page/sort params never count.
 *
 * Reads through the router adapter when one is mounted (reactive: back,
 * forward, and shared links update the copy) and falls back to a one-shot
 * window.location read where no router exists, where TableContent previously
 * rendered with no adapter at all. The fallback path is deterministic per
 * environment, so hook order stays stable across renders.
 */
function useActiveSearchOrFilters(paramPrefix: string | undefined): boolean {
  let searchParams: URLSearchParams;

  try {
    searchParams = getRouterAdapter().searchParams;
  } catch {
    searchParams = new URLSearchParams(
      typeof window === "undefined" ? "" : window.location.search,
    );
  }

  return hasActiveSearchOrFilters(searchParams, paramPrefix);
}

function hasActiveSearchOrFilters(
  searchParams: URLSearchParams,
  paramPrefix: string | undefined,
): boolean {
  const namespaced = (key: string) =>
    paramPrefix ? `${paramPrefix}.${key}` : key;

  if ((searchParams.get(namespaced("search")) ?? "").trim() !== "") {
    return true;
  }

  const filterPrefix = namespaced("f_");

  for (const [key, value] of searchParams) {
    if (key.startsWith(filterPrefix) && value.trim() !== "") return true;
  }

  return false;
}

function getCellValue<T>(row: T, col: TableColumn<T>): ReactNode {
  if (col.accessorFn) return col.accessorFn(row);

  if (col.accessorKey != null) {
    // SAFETY: TableColumn limits accessorKey to fields whose values are ReactNode-compatible.
    return row[col.accessorKey] as ReactNode;
  }

  return null;
}

function colStyle(col: {
  width?: number;
  minWidth?: number;
  maxWidth?: number;
}): CSSProperties {
  const style: CSSProperties = {};

  if (col.width) {
    style.width = col.width;
  } else {
    style.minWidth = col.minWidth ?? 120;
  }

  if (col.maxWidth) style.maxWidth = col.maxWidth;

  return style;
}

export const Table = /* @__PURE__ */ forwardRef<HTMLDivElement, TableProps>(function Table(
  {
    className,
    classNames,
    paramPrefix,
    error,
    height,
    variant = "soft",
    children,
    ...props
  },
  ref,
) {
  const style =
    height != null
      ? { height: z.number().safeParse(height).success ? `${height}px` : height }
      : undefined;

  return (
    <TableContext.Provider value={{ paramPrefix, error }}>
      <div
        ref={ref}
        className={cn(
          "nova-table",
          variant === "soft" && "nova-table--soft",
          classNames?.root,
          className,
        )}
        style={style}
        {...props}
      >
        {children}
      </div>
    </TableContext.Provider>
  );
});

/** A row's expandable detail. Rendered only when open, and slides itself down on
 * mount (grid-template-rows 0fr -> 1fr) so collapsed rows add zero height. */
function ExpandableDetailRow({
  colSpan,
  className,
  children,
}: {
  colSpan: number;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));

    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <tr className={className}>
      <td colSpan={colSpan} style={{ padding: 0, border: 0 }}>
        <div
          style={{
            display: "grid",
            gridTemplateRows: open ? "1fr" : "0fr",
            transition: "grid-template-rows 220ms ease",
          }}
        >
          <div style={{ overflow: "hidden" }}>{children}</div>
        </div>
      </td>
    </tr>
  );
}

function TableContentRender<T>(
  props: TableContentProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const {
    className,
    children,
    variant = "soft",
    columns: rawColumns,
    data: rawData,
    rowKey,
    error: contentError,
    sort: controlledSort,
    onSortChange,
    manualSorting = false,
    loading = false,
    loadingRows = 5,
    selectable = false,
    selectedIds = new Set(),
    onSelectionChange,
    rowActions,
    bulkActions,
    bulkActionsFooter = false,
    onRowClick,
    getRowDetail,
    virtualRowHeight,
    emptyIcon,
    emptyText,
    emptyContent,
    filteredEmptyText,
    filteredEmptyDescription,
    classNames,
    "aria-label": tableAriaLabel,
    "aria-labelledby": tableAriaLabelledBy,
    ...rest
  } = props;

  const tableName = {
    "aria-label": tableAriaLabel,
    "aria-labelledby": tableAriaLabelledBy,
  };

  const resolveKey = useCallback(
    (row: T, index: number): string | number => {
      if (rowKey) return rowKey(row);

      return index;
    },
    [rowKey],
  );

  const { paramPrefix, error: tableError } = useTableContext();
  const error = contentError === undefined ? tableError : contentError;
  const isFilteredEmpty = useActiveSearchOrFilters(paramPrefix);

  const [localSort, setLocalSort] = useState<{
    column: string;
    direction: SortDirection;
  } | null>(null);

  const sort = controlledSort === undefined ? localSort : controlledSort;

  const [openPopoverKey, setOpenPopoverKey] = useState<string | number | null>(
    null,
  );

  const [openTrigger, setOpenTrigger] = useState<"kebab" | "context" | null>(
    null,
  );

  // Expandable-row state (uncontrolled): keys of rows whose detail is open.
  const [expandedKeys, setExpandedKeys] = useState<Set<string | number>>(
    () => new Set(),
  );

  const toggleExpanded = useCallback((key: string | number) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);

      if (next.has(key)) next.delete(key);
      else next.add(key);

      return next;
    });
  }, []);

  // Right-clicking outside the (portaled) popover content closes it via
  // Radix's own pointerdown-outside handling — which fires on mousedown,
  // before our row's onContextMenu even runs. Snapshot which row was open
  // in the pointerdown capture phase (fires before that) so the contextmenu
  // handler can still tell "closing an open menu" apart from "opening one".
  const wasOpenKeyRef = useRef<string | number | null>(null);

  // Virtual anchor rect — only used for right-click context menus
  // (positions at the cursor). Kebab clicks use the Popover.Trigger
  // itself as the anchor (handled by Radix when no PopoverAnchor is
  // rendered with a virtualRef).
  const anchorRectRef = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const virtualAnchorRef = useRef({
    getBoundingClientRect: (): DOMRect => {
      const { x, y, width, height } = anchorRectRef.current;

      return {
        x,
        y,
        width,
        height,
        top: y,
        left: x,
        right: x + width,
        bottom: y + height,
        toJSON() {
          return this;
        },
      };
    },
  });

  const columns = useMemo(() => rawColumns ?? [], [rawColumns]);
  const data = useMemo(() => rawData ?? [], [rawData]);

  const dataWithIndex = useMemo(
    () => data.map((row, i) => ({ row, index: i })),
    [data],
  );

  const hasData = columns.length > 0 && data.length > 0;

  // Selection state (reads from controlled selectedIds prop)
  const allSelected =
    selectable && data.length > 0
      ? dataWithIndex.every(({ row, index }) =>
          selectedIds.has(resolveKey(row, index)),
        )
      : false;

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (!onSelectionChange || !dataWithIndex.length) return;
      const next = new Set(selectedIds);
      dataWithIndex.forEach(({ row, index }) => {
        const key = resolveKey(row, index);

        if (checked) next.add(key);
        else next.delete(key);
      });
      onSelectionChange(next);
    },
    [selectedIds, onSelectionChange, dataWithIndex, resolveKey],
  );

  const handleToggleRow = useCallback(
    (key: string | number) => {
      if (!onSelectionChange) return;
      const next = new Set(selectedIds);

      if (next.has(key)) next.delete(key);
      else next.add(key);
      onSelectionChange(next);
    },
    [selectedIds, onSelectionChange],
  );

  const hasRowActions = rowActions && rowActions.length > 0;

  const hasBulkActions = Boolean(
    selectable && bulkActions && bulkActions.length > 0,
  );

  // The kebab actions column only exists to hold rowActions and/or
  // bulkActions (plus a Select/Deselect toggle when selectable). With
  // neither, selection is already handled by the checkbox column, so
  // there's nothing for it to show — don't render an empty kebab column.
  const hasActionsColumn = hasRowActions || hasBulkActions;

  // The header row always renders a checkbox cell (even when selectable=false)
  // and an actions cell when hasActionsColumn is true. colSpan must match
  // the actual number of <th> elements in the header row to avoid rendering
  // an empty-state cell that is one column short.
  const colSpan = columns.length + 1 + (hasActionsColumn ? 1 : 0);

  const sorted = manualSorting ? data : [...data].sort((a, b) => {
    if (manualSorting || !sort) return 0;
    const col = columns.find((c) => c.id === sort.column);

    if (!col) return 0;
    const aVal = String(getCellValue(a, col) ?? "");
    const bVal = String(getCellValue(b, col) ?? "");
    const cmp = aVal.localeCompare(bVal);

    return sort.direction === "asc" ? cmp : -cmp;
  });

  const isVirtual = virtualRowHeight != null;
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: isVirtual ? sorted.length : 0,
    getScrollElement: () => scrollRef.current,
    /* Deliberately unscaled: rows are placed by translateY from this estimate
       but sized by --nova-table-row-height, so scaling one and not the other
       opens gaps. It is also the caller's own number to honour. */
    estimateSize: () => virtualRowHeight ?? 44,
    overscan: 5,
  });

  const virtualRows = virtualizer.getVirtualItems();

  function renderRow(row: T, rowIndex: number) {
    const key = resolveKey(row, rowIndex);
    const isSelected = selectable && selectedIds.has(key);

    const actions = hasRowActions
      ? rowActions!.filter((a) => !a.condition || a.condition(row))
      : null;

    const hasCustomActions = actions && actions.length > 0;
    const showBulkSection = hasBulkActions;
    // Whether this row's menu would have anything in it. `actions` is already
    // filtered by each action's `condition`, so a row qualifying for none of them
    // leaves the menu empty — and a trigger that opens onto nothing reads as a
    // broken control rather than an unavailable one.
    const hasMenuContent = selectable || hasCustomActions || showBulkSection;
    const hasSelection = selectedIds.size > 0;

    const expandable = !!getRowDetail;
    const isExpanded = expandable && expandedKeys.has(key);
    // colSpan spans every cell (checkbox + columns + actions); over-spanning is
    // clamped by the browser, so columns.length + 2 safely fills the row.
    const detailColSpan = columns.length + 2;

    const handleActionClick = (
      e: React.MouseEvent<HTMLButtonElement>,
      cb: () => void,
    ) => {
      e.preventDefault();
      e.stopPropagation();
      cb();
      setOpenPopoverKey(null);
      setOpenTrigger(null);
    };

    const closeMenu = () => {
      setOpenPopoverKey(null);
      setOpenTrigger(null);
    };

    return (
      <Fragment key={key}>
        <tr
          onClick={(e) => {
            if (selectable) handleToggleRow(key);

            if (expandable) toggleExpanded(key);
            onRowClick?.(row, e);
          }}
          onPointerDownCapture={(e) => {
            if (e.button === 2) wasOpenKeyRef.current = openPopoverKey;
          }}
          onContextMenu={(e) => {
            if (!hasActionsColumn) return;
            e.preventDefault();

            if (wasOpenKeyRef.current === key) {
              setOpenPopoverKey(null);
              setOpenTrigger(null);

              return;
            }

            anchorRectRef.current = {
              x: e.clientX,
              y: e.clientY,
              width: 0,
              height: 0,
            };
            setOpenTrigger("context");
            setOpenPopoverKey(key);
          }}
          className={cn(
            (selectable || onRowClick || expandable) &&
              "nova-table__row--clickable",
          )}
        >
          <td
            className={cn(
              "nova-table__checkbox-cell",
              classNames?.checkboxCell,
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => handleToggleRow(key)}
              aria-label="Select row"
            />
          </td>

          {columns.map((col) => {
            const rawValue = getCellValue(row, col);

            const cellContent = col.cell
              ? col.cell({ row, value: rawValue })
              : rawValue;

            return (
              <td key={col.id} style={colStyle(col)}>
                {cellContent}
              </td>
            );
          })}

          {hasActionsColumn && (
            <td
              className={cn(
                "nova-table__actions-cell",
                classNames?.actionsCell,
              )}
              onClick={(e) => e.stopPropagation()}
            >
            {hasMenuContent && (
            <Popover
                open={openPopoverKey === key}
                onOpenChange={(open) => {
                  setOpenPopoverKey(open ? key : null);

                  if (!open) setOpenTrigger(null);
                }}
              >
                {openTrigger === "context" && (
                  <PopoverAnchor virtualRef={virtualAnchorRef} />
                )}
                <PopoverTrigger
                  className={cn(
                    "nova-table__actions-trigger",
                    classNames?.actionsTrigger,
                  )}
                  aria-label="Row actions"
                  aria-haspopup="menu"
                  onClick={() => {
                    setOpenTrigger("kebab");
                  }}
                >
                  <DotsThreeIcon size={14} />
                </PopoverTrigger>
                <PopoverPortal>
                  {/* A list of actions is a menu: menuitems moved through with
                      the arrow keys, not a dialog of buttons. */}
                  <PopoverContent
                    className={cn(
                      "nova-table__actions-menu",
                      classNames?.actionsMenu,
                    )}
                    role="menu"
                    aria-label="Row actions"
                    side="bottom"
                    align="end"
                    sideOffset={4}
                    onOpenAutoFocus={(e) => {
                      e.preventDefault();
                      focusFirstMenuItem(e.currentTarget);
                    }}
                    onKeyDown={(e) => handleMenuKeyDown(e, closeMenu)}
                    onContextMenu={(e) => {
                      // Second right-click often lands on the open menu, not the row.
                      e.preventDefault();
                      closeMenu();
                    }}
                  >
                    {selectable && (
                      <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        className={cn(
                          "nova-table__actions-item",
                          classNames?.actionsItem,
                        )}
                        onClick={(e) =>
                          handleActionClick(e, () => handleToggleRow(key))
                        }
                      >
                        {isSelected ? "Deselect" : "Select"}
                      </button>
                    )}
                    {selectable && hasCustomActions && (
                      <div role="separator" className="nova-table__actions-separator" />
                    )}
                    {actions?.map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        className={cn(
                          "nova-table__actions-item",
                          action.variant === "destructive" &&
                            "nova-table__actions-item--destructive",
                          classNames?.actionsItem,
                        )}
                        onClick={(e) =>
                          handleActionClick(e, () => action.onClick(row))
                        }
                      >
                        {action.icon}
                        {action.label}
                      </button>
                    ))}
                    {showBulkSection && (selectable || hasCustomActions) && (
                      <div role="separator" className="nova-table__actions-separator" />
                    )}
                    {showBulkSection && (
                      <>
                        {/* The visible heading is decoration; the group carries
                            the same name, since a menu owns only items. */}
                        <div
                          aria-hidden
                          className={cn(
                            "nova-table__actions-section-label",
                            classNames?.actionsSectionLabel,
                          )}
                        >
                          Bulk actions
                        </div>
                        <div
                          role="group"
                          aria-label="Bulk actions"
                          className="nova-table__actions-group"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            className={cn(
                              "nova-table__actions-item",
                              classNames?.actionsItem,
                            )}
                            onClick={(e) =>
                              handleActionClick(e, () =>
                                handleSelectAll(!allSelected),
                              )
                            }
                          >
                            {allSelected ? "Deselect all" : "Select all"}
                          </button>
                          {hasSelection &&
                            bulkActions!.map((action) => (
                              <button
                                key={action.id}
                                type="button"
                                role="menuitem"
                                tabIndex={-1}
                                className={cn(
                                  "nova-table__actions-item",
                                  action.destructive &&
                                    "nova-table__actions-item--destructive",
                                  classNames?.actionsItem,
                                )}
                                onClick={(e) =>
                                  handleActionClick(e, () =>
                                    action.onClick(selectedIds),
                                  )
                                }
                              >
                                {action.icon}
                                {action.label}
                              </button>
                            ))}
                        </div>
                      </>
                    )}
                  </PopoverContent>
                </PopoverPortal>
            </Popover>
            )}
            </td>
          )}
        </tr>
        {expandable && isExpanded && (
          <ExpandableDetailRow
            colSpan={detailColSpan}
            className={cn(
              "nova-table__detail-row",
              classNames?.detailRow,
            )}
          >
            {getRowDetail!(row)}
          </ExpandableDetailRow>
        )}
      </Fragment>
    );
  }

  const headerRow = (
    <tr>
      <th
        className={cn(
          "nova-table__checkbox-cell",
          classNames?.checkboxCell,
        )}
      >
        <span className="nova-table__sr-only">Select</span>
        <Checkbox
          checked={allSelected}
          onCheckedChange={handleSelectAll}
          aria-label="Select all rows"
        />
      </th>
      {columns.map((col) => {
        const isSorted = sort?.column === col.id;
        const dir = isSorted ? sort!.direction : null;

        const ariaSort = isSorted
          ? ({ asc: "ascending", desc: "descending" } as const)[sort.direction]
          : undefined;

        const headerContent = (
          <>
            <span
              className={cn(
                "nova-table__th-label",
                classNames?.thLabel,
              )}
            >
              {col.header}
            </span>
            {col.sortable && (
              <span
                className={cn(
                  "nova-table__sort-icon",
                  classNames?.sortIcon,
                )}
              >
                {isSorted ? (
                  dir === "asc" ? (
                    <ArrowUpIcon size={14} aria-hidden />
                  ) : (
                    <ArrowDownIcon size={14} aria-hidden />
                  )
                ) : (
                  <ArrowsDownUpIcon size={14} aria-hidden />
                )}
              </span>
            )}
          </>
        );

        return (
          <th
            key={col.id}
            style={colStyle(col)}
            aria-sort={ariaSort}
            className={cn(
              col.sortable &&
                "nova-table__th--sortable",
              isSorted && "nova-table__th--sorted",
              classNames?.th,
            )}
            onClick={() => {
              if (!col.sortable || error) return;

              const next: SortDirection =
                isSorted && dir === "asc" ? "desc" : "asc";

              const nextSort = { column: col.id, direction: next };

              if (controlledSort === undefined) setLocalSort(nextSort);
              onSortChange?.(nextSort);
            }}
          >
            {col.sortable ? (
              <button
                type="button"
                disabled={Boolean(error)}
                className="nova-table__sort-button"
              >
                {headerContent}
              </button>
            ) : (
              headerContent
            )}
          </th>
        );
      })}
      {hasActionsColumn && (
        <th
          className={cn(
            "nova-table__actions-cell",
            classNames?.actionsCell,
          )}
        >
          <span className="nova-table__sr-only">Actions</span>
        </th>
      )}
    </tr>
  );

  return (
    <TableContext.Provider value={{ paramPrefix, error }}>
      <div
        ref={ref}
        className={cn(
          "nova-table__content",
          variant === "panel" &&
            "nova-table__content--panel",
          variant === "soft" &&
            "nova-table__content--soft",
          selectable &&
            selectedIds.size > 0 &&
            "nova-table__content--has-selected",
          classNames?.root,
          className,
        )}
        {...rest}
      >
        {error ? (
          <div role="alert" className="nova-table__empty">
            <TableErrorState error={error} paramPrefix={paramPrefix} />
          </div>
        ) : loading ? (
          <table {...tableName}>
            <thead>
              <tr>
                {selectable && (
                  <th
                    className={cn(
                      "nova-table__checkbox-cell",
                      classNames?.checkboxCell,
                    )}
                  >
                    <span className="nova-table__sr-only">Select</span>
                    <span
                      className={cn(
                        "nova-table__skeleton nova-table__skeleton--cb",
                        classNames?.skeleton,
                      )}
                    />
                  </th>
                )}
                {columns.length > 0
                  ? columns.map((col) => (
                      <th key={col.id} style={colStyle(col)}>
                        <span
                          className={cn(
                            "nova-table__th-label",
                            classNames?.thLabel,
                          )}
                        >
                          {col.header}
                        </span>
                      </th>
                    ))
                  : Array.from({ length: loadingRows }, (_, i) => (
                      <th key={i}>
                        <span
                          className={cn(
                            "nova-table__skeleton nova-table__skeleton--th",
                            classNames?.skeleton,
                          )}
                        />
                      </th>
                    ))}
                {hasActionsColumn && (
                  <th
                    className={cn(
                      "nova-table__actions-cell",
                      classNames?.actionsCell,
                    )}
                  >
                    <span className="nova-table__sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: loadingRows }, (_, rowIdx) => (
                <tr key={rowIdx}>
                  {selectable && (
                    <td
                      className={cn(
                        "nova-table__checkbox-cell",
                        classNames?.checkboxCell,
                      )}
                    >
                      <span
                        className={cn(
                          "nova-table__skeleton nova-table__skeleton--cb",
                          classNames?.skeleton,
                        )}
                      />
                    </td>
                  )}
                  {columns.length > 0
                    ? columns.map((col) => (
                        <td key={col.id} style={colStyle(col)}>
                          <span
                            className={cn(
                              "nova-table__skeleton nova-table__skeleton--td",
                              classNames?.skeleton,
                            )}
                          />
                        </td>
                      ))
                    : Array.from({ length: loadingRows }, (_, cellIdx) => (
                        <td key={cellIdx}>
                          <span
                            className={cn(
                              "nova-table__skeleton nova-table__skeleton--td",
                              classNames?.skeleton,
                            )}
                          />
                        </td>
                      ))}
                  {hasActionsColumn && (
                    <td
                      className={cn(
                        "nova-table__actions-cell",
                        classNames?.actionsCell,
                      )}
                    />
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : hasData ? (
          isVirtual ? (
            <div
              ref={scrollRef}
              className={cn(
                "nova-table__viewport",
                classNames?.viewport,
              )}
              style={{ overflow: "auto", flex: 1, minHeight: 0 }}
            >
              <table
                {...tableName}
                style={{
                  tableLayout: "fixed",
                  width: "100%",
                  borderCollapse: "collapse",
                }}
              >
                <thead>{headerRow}</thead>
                <tbody>
                  <tr
                    style={{
                      height: virtualizer.getTotalSize(),
                      position: "relative",
                    }}
                  >
                    <td colSpan={colSpan} style={{ padding: 0 }}>
                      <div style={{ position: "relative", width: "100%" }}>
                        {virtualRows.map((vRow) => {
                          const row = sorted[vRow.index];

                          return (
                            <div
                              key={vRow.key}
                              style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: "100%",
                                transform: `translateY(${vRow.start}px)`,
                              }}
                            >
                              <table
                                style={{
                                  tableLayout: "fixed",
                                  width: "100%",
                                  borderCollapse: "collapse",
                                }}
                              >
                                <tbody>{renderRow(row, vRow.index)}</tbody>
                              </table>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <table {...tableName}>
              <thead>{headerRow}</thead>
              <tbody>{sorted.map((row, i) => renderRow(row, i))}</tbody>
            </table>
          )
        ) : children ? (
          children
        ) : (
          <table {...tableName}>
            <thead>{headerRow}</thead>
            <tbody>
              <tr>
                <td
                  colSpan={colSpan || 1}
                  className="nova-table__empty-cell"
                >
                  <div
                    className={cn(
                      "nova-table__empty",
                      classNames?.empty,
                    )}
                  >
                    {emptyContent ??
                      (emptyIcon !== undefined ? (
                        <>
                          <div
                            className={cn(
                              "nova-table__empty-icon",
                              classNames?.emptyIcon,
                            )}
                          >
                            {emptyIcon}
                          </div>
                          <div
                            className={cn(
                              "nova-table__empty-text",
                              classNames?.emptyText,
                            )}
                          >
                            {emptyText ?? "No results"}
                          </div>
                        </>
                      ) : isFilteredEmpty ? (
                        <EmptyState
                          icon="?"
                          title={filteredEmptyText ?? "No matching results"}
                          description={
                            filteredEmptyDescription ??
                            "Remove a filter or change the search terms."
                          }
                        />
                      ) : (
                        <EmptyState title={emptyText ?? "No results"} />
                      ))}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      {bulkActionsFooter && (
        <TableBulkActions
          selectedIds={selectedIds}
          onClear={() => onSelectionChange?.(new Set())}
          actions={bulkActions}
        />
      )}
    </TableContext.Provider>
  );
}

// SAFETY: forwardRef erases T; TableContentRender keeps rows and columns on the same generic contract.
export const TableContent = /* @__PURE__ */ forwardRef(TableContentRender) as <T>(
  props: TableContentProps<T> & { ref?: Ref<HTMLDivElement> },
) => React.ReactElement;

export const TableFooter = /* @__PURE__ */ forwardRef<HTMLDivElement, TableFooterProps>(
  function TableFooter(
    { classNames, className, noBorder, children, ...props },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          "nova-table__footer",
          noBorder && "nova-table__footer--no-border",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);
