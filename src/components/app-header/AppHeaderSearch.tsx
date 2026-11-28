import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
} from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CaretLeftIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "../command/Command";
import type {
  AppHeaderSearchDataGroup,
  AppHeaderSearchProps,
} from "../../types/app-header";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";
import { useDebounce } from "../../hooks";
import { useSidebarOptional } from "../sidebar/SidebarContext";
import "./styles/app-header.css";

const AppHeaderSearchBase = /* @__PURE__ */ forwardRef<
  HTMLInputElement,
  AppHeaderSearchProps
>(function AppHeaderSearch(
  {
    className,
    placeholder = "Search...",
    data,
    onSearch,
    showEmpty = false,
    emptyLabel = "No results",
    label = "Search",
    children,
    collapsible = false,
    collapsed: collapsedProp,
    defaultCollapsed = true,
    onCollapsedChange,
    expandLabel = "Open search",
    suggestions,
    fullscreen: fullscreenProp = false,
    closeLabel = "Close search",
  },
  ref,
) {
  const sidebar = useSidebarOptional();
  const fullscreen = fullscreenProp || Boolean(sidebar?.isMobile);
  const [search, setSearch] = useState("");
  const [screenOpen, setScreenOpen] = useState(false);
  const hasSearch = Boolean(search.trim());
  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    onSearch?.(debouncedSearch);
  }, [debouncedSearch, onSearch]);

  const [uncontrolledCollapsed, setUncontrolledCollapsed] =
    useState(defaultCollapsed);

  const collapsed = collapsible
    ? (collapsedProp ?? uncontrolledCollapsed)
    : false;

  const setCollapsed = useCallback(
    (next: boolean) => {
      if (collapsedProp === undefined) {
        setUncontrolledCollapsed(next);
      }

      onCollapsedChange?.(next);
    },
    [collapsedProp, onCollapsedChange],
  );

  const inputRef = useRef<HTMLInputElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      (inputRef).current =
        node;

      if (ref instanceof Function) ref(node);
      else if (ref)
        (ref).current = node;
    },
    [ref],
  );

  useEffect(() => {
    if (collapsible && !collapsed) {
      inputRef.current?.focus();
    }
  }, [collapsible, collapsed]);

  const collapse = useCallback(() => {
    setSearch("");
    setCollapsed(true);
  }, [setCollapsed]);

  const expandedRef = useRef<HTMLDivElement | null>(null);
  const blurTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (blurTimer.current !== null) {
        window.clearTimeout(blurTimer.current);
      }
    },
    [],
  );

  // Collapse back to the icon button when focus leaves the expanded field.
  // Deferred by a tick so a result click (mousedown blurs before click)
  // still lands on its item instead of an unmounted list.
  const handleExpandedBlur = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      if (event.currentTarget.contains(event.relatedTarget)) {
        return;
      }

      if (blurTimer.current !== null) {
        window.clearTimeout(blurTimer.current);
      }

      blurTimer.current = window.setTimeout(() => {
        blurTimer.current = null;

        if (
          expandedRef.current &&
          !expandedRef.current.contains(document.activeElement)
        ) {
          collapse();
        }
      }, 0);
    },
    [collapse],
  );

  // A pick finishes the search: the field empties so the next visit starts
  // fresh, the full-screen search closes, and the header field lets go of
  // focus (folding back to its icon when collapsible).
  const finishSearch = useCallback(
    (closeScreen: boolean) => {
      setSearch("");

      if (closeScreen) {
        setScreenOpen(false);

        return;
      }

      inputRef.current?.blur();

      if (collapsible) setCollapsed(true);
    },
    [collapsible, setCollapsed],
  );

  const renderGroups = useCallback(
    (groups: AppHeaderSearchDataGroup[], closeOnSelect: boolean) =>
      groups.map((group, gi) => (
        <CommandGroup
          key={group.heading ?? `group-${gi}`}
          heading={group.heading}
          loading={group.loading}
          loadingLabel={group.loadingLabel}
        >
          {group.items.map((item) => (
            <CommandItem
              key={item.value}
              value={item.value}
              onSelect={() => {
                item.onSelect?.();
                finishSearch(closeOnSelect);
              }}
            >
              {item.label}
            </CommandItem>
          ))}
        </CommandGroup>
      )),
    [finishSearch],
  );

  const groupElements = useMemo(
    () => (data ? renderGroups(data, fullscreen) : null),
    [data, fullscreen, renderGroups],
  );

  const suggestionElements = useMemo(
    () => (suggestions ? renderGroups(suggestions, fullscreen) : null),
    [suggestions, fullscreen, renderGroups],
  );

  const hasAnyItems = data?.some((g) => g.items.length > 0) ?? false;
  const hasAnyLoading = data?.some((g) => g.loading) ?? false;
  // Stale: the field has moved on but onSearch has not fired for it yet, so
  // `data` still answers an older query. Those results stay up, dimmed, and
  // "no results" waits until the answer is for what is actually typed.
  const isStale = search.trim() !== debouncedSearch.trim();
  const isPending = isStale || hasAnyLoading;

  const shouldShowEmpty =
    showEmpty &&
    hasSearch &&
    data &&
    !hasAnyItems &&
    !hasAnyLoading &&
    !isStale;

  const hasSuggestions = suggestions?.some((g) => g.items.length > 0) ?? false;

  // Suggestions hold until the first debounced query lands, so typing never
  // blanks the list; clearing the field brings them back at once.
  const showingSuggestions =
    hasSuggestions && (!hasSearch || !debouncedSearch.trim());

  const hasResultsToShow = Boolean(hasSearch && data) || showingSuggestions;

  const listContent = showingSuggestions ? (
    suggestionElements
  ) : hasResultsToShow ? (
    <>
      {groupElements}
      {shouldShowEmpty && <CommandEmpty>{emptyLabel}</CommandEmpty>}
      {children}
    </>
  ) : null;

  if (fullscreen) {
    return (
      <DialogPrimitive.Root
        open={screenOpen}
        onOpenChange={(next) => {
          setScreenOpen(next);

          if (!next) setSearch("");
        }}
      >
        <DialogPrimitive.Trigger asChild>
          <button
            type="button"
            className={cn(
              "nova-app-header-search__trigger",
              className,
            )}
            aria-label={expandLabel}
          >
            <MagnifyingGlassIcon size={20} weight="duotone" aria-hidden />
          </button>
        </DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            className="nova-search-screen"
            aria-modal
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              inputRef.current?.focus();
            }}
          >
            <DialogPrimitive.Title className="nova-search-screen__title">
              {label}
            </DialogPrimitive.Title>
            <Command
              presentation="static"
              label={label}
              shouldFilter={false}
              className="nova-search-screen__command"
            >
              <div className="nova-search-screen__bar">
                <CommandInput
                  ref={setRefs}
                  autoFocus
                  value={search}
                  onValueChange={setSearch}
                  placeholder={placeholder}
                  aria-label={label}
                  classNames={{
                    wrapper:
                      "nova-search-screen__field",
                  }}
                  leading={
                    <DialogPrimitive.Close asChild>
                      <button
                        type="button"
                        className="nova-search-screen__back"
                        aria-label={closeLabel}
                      >
                        <CaretLeftIcon size={22} weight="bold" aria-hidden />
                      </button>
                    </DialogPrimitive.Close>
                  }
                />
                <span
                  className="nova-search-screen__progress"
                  data-active={isPending || undefined}
                  aria-hidden
                />
              </div>
              {/* Stays mounted for the input's aria-controls (DS-05). */}
              <CommandList
                className="nova-search-screen__results"
                hidden={!hasResultsToShow}
                data-stale={(hasResultsToShow && isStale) || undefined}
                aria-busy={isPending || undefined}
              >
                {listContent}
              </CommandList>
              {!hasResultsToShow ? (
                <p className="nova-search-screen__hint">
                  {hasSearch ? "Searching..." : "Start typing to search."}
                </p>
              ) : null}
            </Command>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  const field = (
    <Command
      label={label}
      backdrop
      shouldFilter={false}
      className={cn(
        "nova-app-header-search",
        !collapsible && className,
      )}
    >
      <CommandInput
        ref={setRefs}
        value={search}
        onValueChange={setSearch}
        placeholder={placeholder}
        aria-label={label}
      />
      {/*
        DS-05: cmdk's input hardcodes aria-controls={listId} AFTER its props
        spread, so no prop can point it elsewhere - the list it names has to
        exist. Unmounting the list while the field is empty left that reference
        dangling on every page load. It stays mounted and is hidden instead.
      */}
      <CommandList hidden={!hasResultsToShow}>{listContent}</CommandList>
    </Command>
  );

  if (!collapsible) {
    return field;
  }

  if (collapsed) {
    return (
      <button
        type="button"
        className={cn(
          "nova-app-header-search__trigger",
          className,
        )}
        aria-label={expandLabel}
        aria-expanded={false}
        onClick={() => setCollapsed(false)}
      >
        <MagnifyingGlassIcon size={18} weight="duotone" aria-hidden />
      </button>
    );
  }

  return (
    <div
      ref={expandedRef}
      className={cn(
        "nova-app-header-search__expanded",
        className,
      )}
      onBlur={handleExpandedBlur}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          collapse();
        }
      }}
    >
      {field}
    </div>
  );
});

export const AppHeaderSearch = /* @__PURE__ */ withComponentId(
  AppHeaderSearchBase,
  "AppHeaderSearch",
);
