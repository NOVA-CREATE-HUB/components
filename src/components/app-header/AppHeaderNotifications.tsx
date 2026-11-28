import { z } from "zod";
import { componentIdentity } from "../../utils/componentId";
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AppHeaderNotificationFilter,
  AppHeaderNotificationsProps,
} from "../../types/app-header";
import { BellIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react/ssr";
import * as Popover from "@radix-ui/react-popover";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";
import { noAnimateProps } from "../../utils/noAnimate";
import { useDebounce, useInfiniteScroll } from "../../hooks";
import { DotsLoader } from "../dots-loader/DotsLoader";
import { Input } from "../input/Input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs/Tabs";

const ALL = "all";

const UNREAD = "unread";

const BUILT_IN_FILTERS: AppHeaderNotificationFilter[] = [
  { value: ALL, label: "All" },
  { value: UNREAD, label: "Unread" },
];

// Fixed on purpose: consumers get a settled query, never a per-keystroke stream.
const SEARCH_DEBOUNCE_MS = 300;

const BADGE_MAX = 99;

const noop = () => {};

function componentIdOf(node: ReactNode): string | undefined {
  if (!isValidElement(node)) return undefined;

  return componentIdentity(node.type);
}

interface Partitioned {
  all: ReactNode[];
  unread: ReactNode[];
  unreadCount: number;
}

/**
 * Splits items (and items inside groups) by `unread`. Null when none of the
 * children are notification items or groups, so free-form content is shown as is.
 */
function partitionByUnread(children: ReactNode): Partitioned | null {
  const all = Children.toArray(children);
  const unread: ReactNode[] = [];
  let recognised = false;
  let unreadCount = 0;

  for (const child of all) {
    const id = componentIdOf(child);

    if (id === "AppHeaderNotificationItem" && isValidElement<{ unread?: boolean }>(child)) {
      recognised = true;

      if (child.props.unread) {
        unreadCount += 1;
        unread.push(child);
      }

      continue;
    }

    if (id === "AppHeaderNotificationGroup" && isValidElement<{ children?: ReactNode }>(child)) {
      recognised = true;

      const inner = Children.toArray(child.props.children).filter(
        (node) => isValidElement<{ unread?: boolean }>(node) && node.props.unread,
      );

      unreadCount += inner.length;

      if (inner.length > 0) unread.push(cloneElement(child, { children: inner }));
      continue;
    }

    // Unrecognised children stay visible under every filter.
    unread.push(child);
  }

  return recognised ? { all, unread, unreadCount } : null;
}

const AppHeaderNotificationsBase = /* @__PURE__ */ forwardRef<HTMLButtonElement, AppHeaderNotificationsProps>(
  function AppHeaderNotifications(
    {
      className,
      children,
      loading,
      loadingLabel = "Loading notifications...",
      count,
      showBadge = true,
      title = "All notifications",
      width,
      align = "end",
      filters,
      filter: controlledFilter,
      onFilterChange,
      onMarkAllRead,
      markAllReadLabel = "Mark all as read",
      onSearch,
      searchLabel = "Search notifications",
      hasMore = false,
      onLoadMore,
      loadingMore = false,
      loadingMoreLabel = "Loading more notifications",
      noAnimate,
      onOpenChange,
      emptyLabel: emptyLabelProp,
      onViewAll,
      viewAllHref,
      viewAllLabel = "View all notifications",
    },
    ref,
  ) {
    const partitioned = useMemo(() => partitionByUnread(children), [children]);
    const badgeCount = count ?? partitioned?.unreadCount ?? 0;
    const badgeVisible = showBadge && !loading && badgeCount > 0;

    // Consumer filters are reported, not applied; built-in ones filter here.
    const customFilters = filters && filters.length > 0 ? filters : null;
    const filterOptions = customFilters ?? (partitioned ? BUILT_IN_FILTERS : null);

    const [internalFilter, setInternalFilter] = useState<string>(
      customFilters ? customFilters[0].value : ALL,
    );

    const activeFilter = controlledFilter ?? internalFilter;

    const handleFilterChange = useCallback(
      (next: string) => {
        if (controlledFilter === undefined) setInternalFilter(next);
        onFilterChange?.(next);
      },
      [controlledFilter, onFilterChange],
    );

    // ── Search: the title row turns into a focused field ──
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");
    const debouncedQuery = useDebounce(query, SEARCH_DEBOUNCE_MS);
    const lastEmitted = useRef("");
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchButtonRef = useRef<HTMLButtonElement>(null);
    const onSearchRef = useRef(onSearch);
    onSearchRef.current = onSearch;
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    useEffect(() => {
      if (!searchOpen || debouncedQuery === lastEmitted.current) return;
      lastEmitted.current = debouncedQuery;
      onSearchRef.current?.(debouncedQuery);
    }, [debouncedQuery, searchOpen]);

    useEffect(() => {
      if (searchOpen) searchInputRef.current?.focus();
    }, [searchOpen]);

    const openSearch = useCallback(() => setSearchOpen(true), []);

    const closeSearch = useCallback((restoreFocus: boolean) => {
      setSearchOpen(false);
      setQuery("");

      if (lastEmitted.current !== "") {
        lastEmitted.current = "";
        onSearchRef.current?.("");
      }

      if (restoreFocus) requestAnimationFrame(() => searchButtonRef.current?.focus());
    }, []);

    const handleCloseClick = useCallback(() => {
      if (!query) {
        closeSearch(true);

        return;
      }

      setQuery("");
      lastEmitted.current = "";
      onSearchRef.current?.("");
      searchInputRef.current?.focus();
    }, [query, closeSearch]);

    const handleQueryChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
      [],
    );

    // Escape inside an open search closes the search, not the whole panel.
    const handleEscape = useCallback(
      (event: KeyboardEvent) => {
        if (!searchOpen) return;
        event.preventDefault();
        closeSearch(true);
      },
      [searchOpen, closeSearch],
    );

    const handleOpenChange = useCallback(
      (open: boolean) => {
        if (!open) closeSearch(false);
        onOpenChangeRef.current?.(open);
      },
      [closeSearch],
    );

    // ── Infinite scroll: the active panel is the observer's root ──
    const [bodyEl, setBodyEl] = useState<HTMLDivElement | null>(null);
    const canLoadMore = hasMore && !!onLoadMore;

    const { sentinelRef } = useInfiniteScroll({
      onLoadMore: onLoadMore ?? noop,
      hasMore: canLoadMore,
      loading: loadingMore,
      root: bodyEl,
    });

    const more = canLoadMore ? (
      <div ref={sentinelRef} className="nova-notif-popover__more">
        <DotsLoader size="sm" label={loadingMoreLabel} />
      </div>
    ) : null;

    const skeleton = (
      <div className="nova-notif-popover__loading" aria-label={loadingLabel}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="nova-notif-popover__skeleton">
            <div className="nova-notif-popover__skeleton-lines">
              <div className="nova-notif-popover__skeleton-line nova-notif-popover__skeleton-line--wide" />
              <div className="nova-notif-popover__skeleton-line nova-notif-popover__skeleton-line--narrow" />
            </div>
          </div>
        ))}
      </div>
    );

    const defaultEmptyLabel =
      activeFilter === UNREAD && !customFilters ? "You're all caught up." : "No notifications yet.";

    const emptyLabel = query
      ? "No notifications match your search."
      : (emptyLabelProp ?? defaultEmptyLabel);

    const listFor = (value: string): ReactNode[] => {
      if (customFilters || !partitioned) return Children.toArray(children);

      return value === UNREAD ? partitioned.unread : partitioned.all;
    };

    const titleRow = searchOpen ? (
      <div className="nova-notif-popover__search">
        <div className="nova-notif-popover__search-field">
          <MagnifyingGlassIcon
            size={18}
            weight="duotone"
            className="nova-notif-popover__search-icon"
            aria-hidden
          />
          <Input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={handleQueryChange}
            placeholder={searchLabel}
            aria-label={searchLabel}
            className="nova-notif-popover__search-input"
          />
          <button
            type="button"
            className="nova-notif-popover__icon-btn nova-notif-popover__search-action"
            aria-label={query ? "Clear search" : "Close search"}
            onClick={handleCloseClick}
          >
            <XIcon size={18} aria-hidden />
          </button>
        </div>
      </div>
    ) : (
      <div className="nova-notif-popover__title-row">
        <span className="nova-notif-popover__title">{title}</span>
        {onSearch ? (
          <button
            ref={searchButtonRef}
            type="button"
            className="nova-notif-popover__icon-btn"
            aria-label={searchLabel}
            onClick={openSearch}
          >
            <MagnifyingGlassIcon size={20} weight="duotone" aria-hidden />
          </button>
        ) : null}
      </div>
    );

    const markAll = onMarkAllRead ? (
      <button
        type="button"
        className="nova-notif-popover__mark-all"
        onClick={onMarkAllRead}
      >
        {markAllReadLabel}
      </button>
    ) : null;

    const showTabs = !loading && filterOptions !== null;

    // Outside the scrolling list, so it stays in view however far the list scrolls.
    const viewAll =
      onViewAll || viewAllHref ? (
        <div className="nova-notif-popover__footer">
          <Popover.Close asChild>
            {viewAllHref ? (
              <a href={viewAllHref} className="nova-notif-popover__view-all" onClick={onViewAll}>
                {viewAllLabel}
              </a>
            ) : (
              <button type="button" className="nova-notif-popover__view-all" onClick={onViewAll}>
                {viewAllLabel}
              </button>
            )}
          </Popover.Close>
        </div>
      ) : null;

    return (
      <Popover.Root onOpenChange={handleOpenChange}>
        <Popover.Trigger asChild>
          <button
            ref={ref}
            type="button"
            className={cn("nova-app-header__notif-btn", className)}
            aria-label="Notifications"
            aria-description={badgeVisible ? `${badgeCount} unread` : undefined}
          >
            <BellIcon size={20} weight="duotone" aria-hidden />
            {badgeVisible ? (
              <span className="nova-app-header__notif-badge" aria-hidden>
                {badgeCount > BADGE_MAX ? `${BADGE_MAX}+` : badgeCount}
              </span>
            ) : null}
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className={cn(
              "nova-notif-popover nova-float",
              viewAll && "nova-notif-popover--with-footer",
            )}
            aria-label={title}
            {...noAnimateProps(noAnimate)}
            side="bottom"
            align={align}
            sideOffset={8}
            collisionPadding={16}
            onEscapeKeyDown={handleEscape}
            style={
              width === undefined
                ? undefined
                : ({
                    "--nova-notif-popover-width":
                      z.number().safeParse(width).success ? `${width}px` : width,
                  })
            }
          >
            {showTabs && filterOptions ? (
              <Tabs
                value={activeFilter}
                onValueChange={handleFilterChange}
                className="nova-notif-popover__tabs"
              >
                <div className="nova-notif-popover__header">
                  {titleRow}
                  <div className="nova-notif-popover__toolbar">
                    <TabsList
                      className="nova-notif-popover__tabs-list"
                      aria-label="Notification filter"
                    >
                      {filterOptions.map((option) => (
                        <TabsTrigger key={option.value} value={option.value}>
                          {option.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {markAll}
                  </div>
                </div>
                {filterOptions.map((option) => {
                  const active = option.value === activeFilter;
                  const list = active ? listFor(option.value) : [];

                  return (
                    <TabsContent
                      key={option.value}
                      ref={active ? setBodyEl : undefined}
                      value={option.value}
                      className="nova-notif-popover__body"
                    >
                      {active && list.length === 0 ? (
                        <p className="nova-notif-popover__empty">{emptyLabel}</p>
                      ) : (
                        list
                      )}
                      {active ? more : null}
                    </TabsContent>
                  );
                })}
              </Tabs>
            ) : (
              <>
                <div className="nova-notif-popover__header">
                  {titleRow}
                  {markAll && !loading ? (
                    <div className="nova-notif-popover__toolbar">{markAll}</div>
                  ) : null}
                </div>
                <div ref={setBodyEl} className="nova-notif-popover__body">
                  {loading ? skeleton : children}
                  {loading ? null : more}
                </div>
              </>
            )}
            {viewAll}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  },
);

export const AppHeaderNotifications = /* @__PURE__ */ withComponentId(
  AppHeaderNotificationsBase,
  "AppHeaderNotifications",
);
