import { CaretDownIcon, FunnelSimpleIcon, MagnifyingGlassIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import { useComposedRefs } from "../../hooks/useComposedRefs";
import { z } from "zod";
import type { ReactElement } from "react";
import {
  Children,
  Fragment,
  forwardRef,
  isValidElement,
  useId,
  useRef,
  useCallback,
  useMemo,
  useState,
  useEffect,
  type ChangeEvent,
  type ReactNode,
} from "react";
import * as Popover from "@radix-ui/react-popover";
import { getRouterAdapter } from "../../hooks/../adapters/registry";
import { useDebounce } from "../../hooks/useDebounce";
import { TABLE_FILTER_RESET_EVENT } from "../../hooks/useTableFilterReset";
import { searchParamState } from "../../adapters/search-param-state";
import type {
  TableSearchProps,
  TableFilterProps,
  TableActionsProps,
  TableHeaderProps,
} from "../../types/table";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import "./styles/table.css";
import { useTableContext } from "./TableContext";
import { Button } from "../button";

const FILTER_PREFIX = "f_";

function paramKey(prefix: string | undefined, key: string): string {
  return prefix ? `${prefix}.${key}` : key;
}

// Bundlers replace `process.env.NODE_ENV`, so a production build drops these
// checks. Unknown (a dev server leaves `process` undefined) means dev.
const DEV =
  typeof process === "undefined" || process.env?.NODE_ENV !== "production";

/**
 * A TableFilter collects its values from the DOM: it snapshots `FormData` over
 * the fields it wraps, so a field only reaches the URL, and therefore the
 * table's state, when it renders a *named* form control. A field left without
 * `name` looks like it works (it holds its own value) while filtering nothing,
 * so the two invariants that make the mechanism sound are checked in dev and
 * reported loudly rather than left to be discovered on a screen.
 */

function displayNameOf(type: ReactElement["type"]): string {
  if (type instanceof Function) {
    const fn = type;

    return ("displayName" in fn ? String(fn.displayName || "") : "") || fn.name || "field";
  }

  const name = z.string().safeParse(type);

  if (name.success) return `<${name.data}>`;

  return "field";
}

/**
 * How many fields a spread row lays out inline before it stops reading as a
 * row. Past this the filter groups itself back into the popover: the two
 * variants render the same fields under the same names and URL keys, so a row
 * that has outgrown itself costs nothing to fold away.
 */
const MAX_SPREAD_FILTERS = 2;

/**
 * The fields a filter is rendering. Walks fragments and markup wrappers so a
 * field counts where it sits rather than where it was declared, and falls back
 * to the direct children when nothing announces itself as a field, which is
 * what a consumer's own wrapper component looks like from here.
 */
function countFilterFields(node: ReactNode): number {
  let fields = 0;

  const walk = (current: ReactNode): void => {
    Children.forEach(current, (child) => {
      if (!isValidElement<{ children?: ReactNode; name?: string; onValueChange?: (...args: never[]) => void }>(child)) return;
      const props = child.props;

      const isField =
        props.onValueChange instanceof Function ||
        (z.string().safeParse(props.name).success && props.name !== "");

      if (isField) {
        fields += 1;

        return;
      }

      walk(props.children);
    });
  };

  walk(node);

  if (fields > 0) return fields;

  return Children.toArray(node).filter((child) => isValidElement(child)).length;
}

/**
 * Invariant 1: every value-carrying field declares `name`.
 *
 * Walks the children the filter was handed, through fragments and plain markup
 * wrappers, and flags any component that takes an `onValueChange` (the kit's
 * select-like fields: Dropdown, Combobox, and anything following that contract)
 * without a `name`. Fields driven by an explicit `onApply`/`onReset` pair are a
 * deliberate manual pattern and are not walked.
 */
function collectUnnamedFields(node: ReactNode, found: string[] = []): string[] {
  Children.forEach(node, (child) => {
    if (!isValidElement<{ children?: ReactNode; name?: string; onValueChange?: (...args: never[]) => void }>(child)) return;

    const props = child.props;

    if (child.type === Fragment || z.string().safeParse(child.type).success) {
      collectUnnamedFields(props.children, found);

      return;
    }

    if (props.onValueChange instanceof Function && !props.name) {
      found.push(displayNameOf(child.type));
    }
  });

  return found;
}

/**
 * Invariant 2: the fields are seeded from the URL.
 *
 * A filter param that no field carries, or that a field disagrees with, means
 * the screen renders one state while the URL claims another; the next snapshot
 * then rewrites the URL from the DOM and the param is lost on reload.
 */
function reportUnseededFilters(
  form: HTMLFormElement,
  searchParams: URLSearchParams,
  filterPrefix: string,
): void {
  const data = new FormData(form);

  for (const [key, paramValue] of searchParams.entries()) {
    if (!key.startsWith(filterPrefix)) continue;
    const fieldName = key.slice(filterPrefix.length);

    if (!fieldName) continue;

    if (!data.has(fieldName)) {
      console.error(
        `[TableFilter] The URL carries "${key}" but no field inside this ` +
          `TableFilter is named "${fieldName}", so the filter is not applied ` +
          `and the param is dropped on the next change. Add name="${fieldName}" ` +
          `to the field that owns it.`,
      );
      continue;
    }

    const fieldValue = data.get(fieldName);

    if (fieldValue !== null && !(fieldValue instanceof File) && fieldValue !== paramValue) {
      console.error(
        `[TableFilter] The field named "${fieldName}" rendered as ` +
          `"${fieldValue}" while the URL says "${paramValue}". Seed its initial ` +
          `value from the URL, useTableState({ paramPrefix }).filters.${fieldName}, ` +
          `so a reload restores what the user had selected.`,
      );
    }
  }
}

export const TableActions = /* @__PURE__ */ forwardRef<HTMLDivElement, TableActionsProps>(
  function TableActions({ classNames, className, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-table__actions", classNames?.root, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

export const TableHeader = /* @__PURE__ */ forwardRef<HTMLDivElement, TableHeaderProps>(
  function TableHeader({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-table__header-bar", classNames?.root, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

export const TableSearch = /* @__PURE__ */ forwardRef<HTMLInputElement, TableSearchProps>(
  function TableSearch(
    {
      placeholder = "Search...",
      debounceMs = 300,
      onSearch,
      onChange,
      className,
      classNames,
      ...props
    },
    ref,
  ) {
    const { paramPrefix } = useTableContext();
    const inputRef = useRef<HTMLInputElement>(null);
    const composedRef = useComposedRefs(ref, inputRef);
    const searchKey = paramKey(paramPrefix, "search");
    const pageKey = paramKey(paramPrefix, "page");

    const { searchParams, setSearchParams } = getRouterAdapter();
    const scope = searchParamState(setSearchParams);
    // The location this render shows; a write waits until it is the one the router is on.
    const renderedAt = scope?.renderedSource();
    const urlSearch = searchParams.get(searchKey) ?? "";

    const [value, setValue] = useState(urlSearch);
    const debouncedValue = useDebounce(value, debounceMs);
    // The searches this input wrote that have not yet reached the URL, oldest first.
    const inFlight = useRef<string[]>([]);
    // The path the unsaved edit was typed on: it is never written onto another page.
    const editedOn = useRef<string | undefined>(undefined);
    // Bumped when a navigation away ends with the reader still here, so a held edit gets written.
    const [resumed, setResumed] = useState(0);
    const edited = useRef(false);

    const drop = useCallback((target: string) => {
      edited.current = false;
      inFlight.current = [];
      setValue(target);
    }, []);

    useEffect(() => {
      return scope?.subscribe(intent => {
        if ("searchKey" in intent) {
          // `setSearch` with the text already in the input, as `onSearch={setSearch}` does, keeps typing.
          if (intent.searchKey === searchKey && (intent.value === undefined || intent.value !== value)) drop(intent.value ?? urlSearch);

          return;
        }

        if ("params" in intent) {
          // Table writes carry the current search along, so only a write that changes it replaces the edit.
          const target = intent.params.get(searchKey) ?? "";

          if (target !== urlSearch && !inFlight.current.includes(target)) drop(target);

          return;
        }

        if ("blocked" in intent) {
          // Only a stopped write that would have changed this search sends the input back to the search that stayed.
          const stayed = intent.stayed.get(searchKey) ?? "";

          if ((intent.blocked.get(searchKey) ?? "") !== stayed) drop(stayed);

          return;
        }

        // While the page may be left, an unsaved edit waits; when the reader stays, it is written then.
        if ("leaving" in intent) {
          if (!intent.leaving) setResumed(count => count + 1);

          return;
        }

        const target = intent.navigation.get(searchKey) ?? "";

        if (target !== value) drop(target);
      });
    }, [scope, searchKey, urlSearch, value, drop]);

    // Re-read after every commit: a blocker unmounting in it releases a held leave without telling the router's subscribers.
    useEffect(() => {
      scope?.read();
    });

    // Sync URL → input when URL changes externally; our own write landing late must not erase what was typed since.
    useEffect(() => {
      const landed = inFlight.current.lastIndexOf(urlSearch);

      // One of this input's writes landed: it and any older ones are done, newer ones are still on the way.
      if (landed !== -1) {
        inFlight.current = inFlight.current.slice(landed + 1);

        return;
      }

      drop(urlSearch);
    }, [urlSearch, drop]);

    // Write to URL on debounced change. Not while a navigation away loads or a blocker holds one: the write would cancel it.
    useEffect(() => {
      if (!edited.current || debouncedValue !== value || debouncedValue === urlSearch || scope?.isLeaving() || scope?.renderCaughtUp() === false) return;

      // The reader has moved to another page while the edit waited: it belonged to the page left behind.
      if (editedOn.current !== undefined && scope?.currentPathname() !== editedOn.current) {
        drop(urlSearch);

        return;
      }

      edited.current = false;
      inFlight.current = [...inFlight.current, debouncedValue];
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          if (debouncedValue) {
            next.set(searchKey, debouncedValue);
          } else {
            next.delete(searchKey);
          }

          next.set(pageKey, "1");

          return next;
        },
        { replace: true },
      );
      onSearch?.(debouncedValue);
    }, [
      debouncedValue,
      value,
      urlSearch,
      setSearchParams,
      searchKey,
      pageKey,
      onSearch,
      scope,
      resumed,
      renderedAt,
      drop,
    ]);

    const handleChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        edited.current = true;
        editedOn.current = scope?.currentPathname();
        setValue(e.target.value);
        onChange?.(e);
      },
      [onChange, scope],
    );

    const clear = useCallback(() => {
      edited.current = true;
      editedOn.current = scope?.currentPathname();
      setValue("");
      const input = inputRef.current;

      if (!input) return;
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      valueSetter?.call(input, "");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, [scope]);

    return (
      <div className={cn("nova-table__search", classNames?.root, className)}>
        <MagnifyingGlassIcon
          size={16}
          className={cn("nova-table__search-icon", classNames?.icon)}
          aria-hidden
        />
        <input
          ref={composedRef}
          type="text"
          className={cn("nova-table__search-input", classNames?.input)}
          placeholder={placeholder}
          value={value}
          onChange={handleChange}
          {...props}
        />
        {value && (
          <button
            type="button"
            className={cn("nova-table__search-clear", classNames?.clear)}
            onClick={clear}
            aria-label="Clear search"
          >
            <XCircleIcon size={16} aria-hidden />
          </button>
        )}
      </div>
    );
  },
);

export const TableFilter = /* @__PURE__ */ forwardRef<HTMLDivElement, TableFilterProps>(
  function TableFilter(
    {
      children,
      onApply,
      onReset,
      applyLabel = "Apply Filter",
      variant = "popover",
      classNames,
      className,
      noAnimate,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      popoverLabel,
    },
    ref,
  ) {
    const { paramPrefix, error } = useTableContext();
    const headingId = useId();
    // The panel is a dialog, so it needs a name (WCAG 4.1.2): an explicit
    // popoverLabel, else whatever names the trigger, else the "Filters" heading.
    const panelLabel = popoverLabel ?? (ariaLabelledBy ? undefined : ariaLabel);
    const panelLabelledBy = panelLabel ? undefined : (ariaLabelledBy ?? headingId);
    const [open, setOpen] = useState(false);
    const failed = Boolean(error);

    useEffect(() => {
      if (failed) setOpen(false);
    }, [failed]);
    const formRef = useRef<HTMLFormElement>(null);
    const { searchParams, setSearchParams } = getRouterAdapter();

    const filterPrefix = paramKey(paramPrefix, FILTER_PREFIX);

    const activeCount = useMemo(() => {
      let count = 0;

      for (const key of searchParams.keys()) {
        if (key.startsWith(filterPrefix)) count++;
      }

      return count || undefined;
    }, [searchParams, filterPrefix]);

    const handleApply = useCallback(() => {
      const form = formRef.current;

      if (form) {
        const data = new FormData(form);
        const owned = new Set(data.keys());
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);

            // Clear only the params this form owns: one with no field behind
            // it belongs to something else and is left alone.
            for (const key of Array.from(next.keys())) {
              if (
                key.startsWith(filterPrefix) &&
                owned.has(key.slice(filterPrefix.length))
              ) {
                next.delete(key);
              }
            }

            // Set new filter values
            for (const [key, value] of data.entries()) {
              if (value && !(value instanceof File) && value !== "") {
                next.set(`${filterPrefix}${key}`, value);
              }
            }

            // Reset to first page
            next.set(paramKey(paramPrefix, "page"), "1");

            return next;
          },
          { replace: true },
        );
      }

      onApply?.();
      setOpen(false);
    }, [setSearchParams, filterPrefix, paramPrefix, onApply]);

    const handleReset = useCallback(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          for (const key of Array.from(next.keys())) {
            if (key.startsWith(filterPrefix)) {
              next.delete(key);
            }
          }

          return next;
        },
        { replace: true },
      );
      // A form reset cannot reach a value held in React, so controlled fields
      // are told about it separately.
      const form = formRef.current;
      form?.reset();
      form?.dispatchEvent(new CustomEvent(TABLE_FILTER_RESET_EVENT));
      onReset?.();
      setOpen(false);
    }, [setSearchParams, filterPrefix, onReset]);

    // Invariant 1: no unnamed field. Checked from the elements themselves, so
    // it fires on the first render whether or not any filter is applied yet.
    useEffect(() => {
      if (!DEV) return;
      const unnamed = collectUnnamedFields(children);

      if (unnamed.length === 0) return;
      console.error(
        `[TableFilter] ${unnamed.join(", ")} ${
          unnamed.length === 1 ? "is" : "are"
        } missing a "name". A filter field without a name is never collected ` +
          `into the table's state: it holds its own value, filters nothing, and ` +
          `is untouched by clear. Give every field a name matching its filter key.`,
      );
    }, [children]);

    // Invariant 2: the fields agree with the URL they loaded with. Radix mounts
    // its hidden <select> after paint, so this waits a tick and reports once.
    const devCheckedFormRef = useRef<HTMLFormElement | null>(null);

    useEffect(() => {
      if (!DEV) return;
      const form = formRef.current;

      if (!form || devCheckedFormRef.current === form) return;

      const id = setTimeout(() => {
        const current = formRef.current;

        if (!current) return;
        devCheckedFormRef.current = current;
        reportUnseededFilters(current, searchParams, filterPrefix);
      }, 0);

      return () => clearTimeout(id);
    }, [children, open, searchParams, filterPrefix]);

    // "spread" is a request, not a guarantee: past the limit the fields group
    // back into the popover, under the same names and URL keys.
    const fieldCount = useMemo(() => countFilterFields(children), [children]);

    const outgrewSpread =
      variant === "spread" && fieldCount > MAX_SPREAD_FILTERS;

    const effectiveVariant = outgrewSpread ? "popover" : variant;

    useEffect(() => {
      if (!DEV || !outgrewSpread) return;
      console.info(
        `[TableFilter] ${fieldCount} filter fields is more than the ${MAX_SPREAD_FILTERS} ` +
          "a spread row stays readable at, so they are grouped into the filter popover " +
          'instead. Drop variant="spread" to say so in the markup.',
      );
    }, [outgrewSpread, fieldCount]);

    // Spread variant has no Apply button — auto-apply whenever a field's
    // value changes. Field changes may come from a Dropdown driving a
    // hidden input (no native "change" event fires for that), so this
    // compares a FormData snapshot after every render instead of relying
    // on DOM change events.
    const spreadSnapshotRef = useRef<string | null>(null);

    useEffect(() => {
      if (effectiveVariant !== "spread") return;
      const form = formRef.current;

      if (!form) return;
      const snapshot = JSON.stringify([...new FormData(form).entries()]);

      if (spreadSnapshotRef.current === null) {
        spreadSnapshotRef.current = snapshot;

        return;
      }

      if (snapshot !== spreadSnapshotRef.current) {
        spreadSnapshotRef.current = snapshot;
        handleApply();
      }
    });

    if (effectiveVariant === "spread") {
      return (
        <div
          ref={ref}
          className={cn(
            "nova-table__filter",
            "nova-table__filter--spread",
            classNames?.root,
            className,
          )}
        >
          {children && (
            // rules-allow: forms-use-react-hook-form a filter bar, not data entry: the filter values live in the URL and this form only gathers them
            <form
              ref={formRef}
              className={cn(
                "nova-table__filter-fields",
                "nova-table__filter-fields--spread",
                classNames?.fields,
              )}
            >
              {children}
            </form>
          )}

          {/* Inline variant: the reset only exists when a filter is actually
              applied, so the row never carries a control with nothing to do. */}
          {activeCount != null && activeCount > 0 && (
            <div
              className={cn(
                "nova-table__filter-actions",
                "nova-table__filter-actions--spread",
                classNames?.actions,
              )}
            >
              <Button
                size="sm"
                className={cn(
                  "nova-table__filter-btn--reset",
                  classNames?.resetButton,
                )}
                onClick={handleReset}
              >
                <XCircleIcon size={14} aria-hidden />
                Clear filters
              </Button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cn("nova-table__filter", classNames?.root, className)}
      >
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>
            <Button
              className={cn("nova-table__filter-trigger", classNames?.trigger)}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
            >
              <FunnelSimpleIcon size={14} aria-hidden />
              Filters
              {activeCount != null && activeCount > 0 && (
                <span
                  className={cn("nova-table__filter-badge", classNames?.badge)}
                >
                  {activeCount}
                </span>
              )}
              {/* The trigger opens a panel, so it carries the same chevron
                  every other opener in the kit does. */}
              <CaretDownIcon
                size={16}
                className={cn(
                  "nova-table__filter-trigger-icon",
                  classNames?.triggerIcon,
                )}
                data-state={open ? "open" : "closed"}
                aria-hidden
              />
            </Button>
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              className={cn("nova-table__filter-content nova-float", classNames?.content)}
              {...noAnimateProps(noAnimate)}
              side="bottom"
              align="end"
              sideOffset={6}
              aria-label={panelLabel}
              aria-labelledby={panelLabelledBy}
            >
              <div
                className={cn("nova-table__filter-header", classNames?.header)}
              >
                <div id={headingId}>Filters</div>
                <Button
                  size="sm"
                  className={cn(
                    "nova-table__filter-btn--reset",
                    classNames?.resetButton,
                  )}
                  onClick={handleReset}
                >
                  <XCircleIcon size={14} aria-hidden />
                  Clear filters
                </Button>
              </div>

              {children && (
                // rules-allow: forms-use-react-hook-form a filter bar, not data entry: the filter values live in the URL and this form only gathers them
                <form
                  ref={formRef}
                  className={cn("nova-table__filter-fields", classNames?.fields)}
                >
                  {children}
                </form>
              )}

              <div
                className={cn("nova-table__filter-actions", classNames?.actions)}
              >
                <button
                  type="button"
                  className={cn(
                    "nova-table__filter-btn nova-table__filter-btn--apply",
                    classNames?.applyButton,
                  )}
                  onClick={handleApply}
                >
                  {applyLabel}
                </button>
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
);
