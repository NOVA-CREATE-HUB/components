import { useFieldControlProps } from "../field/useFieldControlProps";
import { markFieldControl } from "../field/field-control-target";
import { CaretDownIcon, CheckIcon, MagnifyingGlassIcon, SpinnerGapIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Command as CommandPrimitive, useCommandState } from "cmdk";
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTableFilterReset } from "../../hooks/useTableFilterReset";
import type { ComboboxClassNames, ComboboxProps } from "../../types/combobox";
import { noAnimateProps } from "../../utils/noAnimate";
import { InfiniteCursor } from "../infinite-cursor/InfiniteCursor";

const noop = () => {};

import { cn } from "../../utils/cn";
import "../input/styles/input-tokens.css";
import "./styles/combobox.css";

interface ComboboxResultsProps {
  loading: boolean;
  loadingLabel: string;
  loadingMore: boolean;
  loadingMoreLabel: string;
  emptyMessage: ReactNode;
  /** More options can still load, so an empty list stays mounted for its cursor. */
  canLoadMore: boolean;
  listRef: (el: HTMLDivElement | null) => void;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  classNames?: ComboboxClassNames;
  children: ReactNode;
}

/**
 * The listbox and its status region. A listbox may own only options, so the
 * loading and empty states live in a status region beside it, never inside
 * it. The region stays mounted, so a screen reader hears each change. The
 * listbox is hidden while it has nothing to own, and marked busy while the
 * cursor is still fetching its first matches.
 */
function ComboboxResults({
  loading,
  loadingLabel,
  loadingMore,
  loadingMoreLabel,
  emptyMessage,
  canLoadMore,
  listRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  classNames,
  children,
}: ComboboxResultsProps) {
  const empty = useCommandState((state) => state.filtered.count === 0);

  return (
    <>
      <CommandPrimitive.List
        className={cn("nova-combobox__list", classNames?.list)}
        ref={listRef}
        label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        hidden={loading || (empty && !canLoadMore)}
        aria-busy={loading || (empty && canLoadMore) || undefined}
      >
        {loading ? null : children}
      </CommandPrimitive.List>
      <div role="status" className="nova-combobox__status">
        {loading ? (
          <div className={cn("nova-combobox__loading", classNames?.loading)}>
            <SpinnerGapIcon
              className="nova-combobox__spinner"
              size={20}
              aria-hidden
            />
            <span className="nova-combobox__loading-text">
              {loadingLabel}
            </span>
          </div>
        ) : empty ? (
          <div className={cn("nova-combobox__empty", classNames?.empty)}>
            {emptyMessage}
          </div>
        ) : loadingMore ? (
          <span className="nova-combobox__status-text">
            {loadingMoreLabel}
          </span>
        ) : null}
      </div>
    </>
  );
}

/** How many labels fit in `available` px, leaving room for the "+N" marker when some do not. */
function fittingCount(widths: number[], separator: number, more: number, available: number): number {
  const whole = widths.reduce((sum, width) => sum + width, 0) + separator * Math.max(0, widths.length - 1);

  // Everything fits: no room is kept for a "+N" that is not needed.
  if (whole <= available) return widths.length;

  let used = 0;

  for (let index = 0; index < widths.length; index += 1) {
    used += widths[index] + (index > 0 ? separator : 0);
    const rest = widths.length - index - 1;

    if (used + (rest > 0 ? more : 0) > available) return Math.max(index, 1);
  }

  return widths.length;
}

/** The count a multi-select shows when none of its chosen options has a label yet. */
function selectedCount(count: number): string {
  return `Selected: ${count} option${count === 1 ? "" : "s"}`;
}

/** The chosen options in words, for the trigger's description: every loaded label, then how many are still loading. */
function selectedDescription(labels: string[], unloaded: number): string {
  return [...labels, ...(unloaded > 0 ? [`${unloaded} more`] : [])].join(", ");
}

interface SelectedLabelsProps {
  labels: string[];
  /** Chosen values whose options have not loaded, counted into "+N". */
  unloaded: number;
}

/**
 * A multi-select's chosen labels, with "+N" for those past the width or not loaded. A sizer holding every label
 * sets the width, so the room never depends on what is shown; the words reach readers as the trigger's description.
 */
function SelectedLabels({ labels, unloaded }: SelectedLabelsProps) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(labels.length);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;

    if (!box || !measure) return;

    const fit = () => {
      // The measuring row holds one span per label, then the separator, then "+N".
      const parts = Array.from(measure.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement,
      );

      const moreEl = parts.pop();
      const separatorEl = parts.pop();
      const widths = parts.map((part) => part.offsetWidth);
      const available = box.clientWidth;

      setShown(
        available > 0
          ? fittingCount(widths, separatorEl?.offsetWidth ?? 0, moreEl?.offsetWidth ?? 0, available)
          : labels.length,
      );
    };

    fit();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(fit);
    observer.observe(box);

    return () => observer.disconnect();
  }, [labels]);

  const hidden = labels.length - shown + unloaded;

  if (labels.length === 0) return <span aria-hidden>{selectedCount(unloaded)}</span>;

  return (
    <span ref={boxRef} className="nova-combobox__values">
      <span aria-hidden className="nova-combobox__values-row">
        <span className="nova-combobox__values-text">{labels.slice(0, shown).join(", ")}</span>
        {hidden > 0 ? <span className="nova-combobox__more">+{hidden}</span> : null}
      </span>
      <span aria-hidden className="nova-combobox__values-sizer">
        {labels.join(", ")}
      </span>
      <span ref={measureRef} aria-hidden className="nova-combobox__measure">
        {labels.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
        <span>,&nbsp;</span>
        <span className="nova-combobox__more">+{labels.length}</span>
      </span>
    </span>
  );
}

export const Combobox = /* @__PURE__ */ markFieldControl(function Combobox(props: ComboboxProps) {
  const {
    options,
    multiple = false,
    placeholder = "Select",
    searchPlaceholder = "Search...",
    disabled = false,
    invalid: invalidProp,
    id,
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedBy,
    clearable = false,
    loading = false,
    loadingLabel = "Loading options",
    emptyMessage = "No results",
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    classNames,
    className,
    name,
    noAnimate,
    hasMore = false,
    onLoadMore,
    loadingMore = false,
    loadingMoreLabel = "Loading more options",
    onSearchChange,
  } = props;

  const fieldControl = useFieldControlProps({ id, invalid: invalidProp, ariaInvalid, ariaDescribedBy });
  const invalid = fieldControl.isInvalid;


  const [open, setOpenState] = useState(false);
  // The term lives here, not in the input, so a re-render that swaps options
  // or toggles `loading` mid-search never loses what was typed.
  const [search, setSearchState] = useState("");

  const setSearch = useCallback(
    (term: string) => {
      setSearchState(term);
      onSearchChange?.(term);
    },
    [onSearchChange],
  );

  // A closed list starts its next search empty, so the server is told to forget the last term.
  const setOpen = useCallback(
    (next: boolean) => {
      setOpenState(next);

      if (!next) {
        setSearchState("");
        onSearchChange?.("");
      }
    },
    [onSearchChange],
  );

  const contentId = useId();
  const choicesId = useId();

  const selectedValues = useMemo<string[]>(
    () => (props.multiple ? props.value : props.value ? [props.value] : []),
    [props.multiple, props.value],
  );

  const selectedOptions = useMemo(
    () => options.filter((option) => selectedValues.includes(option.value)),
    [options, selectedValues],
  );

  const hasValue = selectedValues.length > 0;

  // A multi-select's trigger is named by its field, so the chosen options are its description, beside the field's own.
  const choices =
    props.multiple && hasValue && !props.selectedLabel
      ? selectedDescription(selectedOptions.map((option) => option.label), selectedValues.length - selectedOptions.length)
      : null;

  const describedBy = [fieldControl.describedBy, choices ? choicesId : null].filter(Boolean).join(" ") || undefined;

  const triggerLabel = useMemo(() => {
    if (hasValue && props.selectedLabel) {
      return props.selectedLabel(selectedOptions);
    }

    if (props.multiple) {
      if (!hasValue) return placeholder;

      return <SelectedLabels labels={selectedOptions.map((option) => option.label)} unloaded={selectedValues.length - selectedOptions.length} />;
    }

    return selectedOptions[0]?.label ?? placeholder;
  }, [props, hasValue, selectedOptions, selectedValues.length, placeholder]);

  const handleSelect = useCallback(
    (optionValue: string) => {
      if (props.multiple) {
        const current = props.value;

        const next = current.includes(optionValue)
          ? current.filter((v) => v !== optionValue)
          : [...current, optionValue];

        props.onValueChange(next);
      } else {
        props.onValueChange(optionValue);
        setOpen(false);
      }
    },
    [props, setOpen],
  );

  const clearValue = useCallback(() => {
    if (props.multiple) {
      props.onValueChange([]);
    } else {
      props.onValueChange(null);
    }
  }, [props]);

  const handleClear = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();
      clearValue();
    },
    [clearValue],
  );

  // Named Comboboxes take part in table state, so a TableFilter's "clear" has
  // to empty this one. A form reset cannot reach a value held in React.
  const rootRef = useRef<HTMLSpanElement>(null);
  useTableFilterReset(rootRef, clearValue, Boolean(name));

  // cmdk lists do not scroll natively under the wheel in all hosts, so the
  // list drives its own scrollTop and only lets the event chain past the
  // list at its edges (e.g. into the modal body behind it). React's onWheel is
  // passive and ignores preventDefault, so the listener is bound natively.
  const detachWheel = useRef<(() => void) | null>(null);

  const listRef = useCallback((el: HTMLDivElement | null) => {
    detachWheel.current?.();
    detachWheel.current = null;

    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const atTop = scrollTop === 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight;

      if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) return;
      e.preventDefault();
      el.scrollTop += e.deltaY;
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    detachWheel.current = () => el.removeEventListener("wheel", handleWheel);
  }, []);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <span
        ref={rootRef}
        className={cn("nova-combobox", classNames?.root, className)}
      >
        {choices ? (
          <span id={choicesId} hidden>
            {choices}
          </span>
        ) : null}
        <PopoverPrimitive.Trigger asChild>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? contentId : undefined}
            id={fieldControl.id}
            aria-describedby={describedBy}
            aria-invalid={fieldControl.ariaInvalid}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            disabled={disabled}
            className={cn(
              "nova-combobox__trigger",
              clearable &&
                hasValue &&
                "nova-combobox__trigger--clearable",
              invalid && "nova-combobox__trigger--invalid",
              classNames?.trigger,
            )}
          >
            <span
              className={cn(
                "nova-combobox__trigger-text",
                !hasValue && "nova-combobox__trigger-text--placeholder",
              )}
            >
              {triggerLabel}
            </span>
            <CaretDownIcon
              className="nova-combobox__chevron"
              size={16}
              aria-hidden
              data-state={open ? "open" : "closed"}
            />
          </button>
        </PopoverPrimitive.Trigger>
        {/*
          A sibling of the trigger, never a child of it. As a role="button" SVG
          inside the trigger <button> it was a focusable control nested in
          another control: the same defect DS-07 raised against the dropzone.
        */}
        {clearable && hasValue ? (
          <button
            type="button"
            className="nova-combobox__clear"
            aria-label="Clear selection"
            disabled={disabled}
            onClick={handleClear}
          >
            <XCircleIcon size={16} aria-hidden />
          </button>
        ) : null}
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            id={contentId}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            className={cn("nova-combobox__content nova-float", classNames?.content)}
            {...noAnimateProps(noAnimate)}
            sideOffset={4}
            align="start"
          >
            {/*
              The search box stays mounted through `loading`: a server search
              sets `loading` on the first keystroke, and swapping the whole
              command for a spinner unmounted the input, dropping focus and the
              typed text. Only the list gives way to the spinner.
            */}
            <CommandPrimitive
              className="nova-combobox__command"
              shouldFilter={!onSearchChange}
            >
              <div className="nova-combobox__input-wrapper">
                <MagnifyingGlassIcon
                  className="nova-combobox__input-icon"
                  size={16}
                  aria-hidden
                />
                <CommandPrimitive.Input
                  className={cn("nova-combobox__input", classNames?.input)}
                  placeholder={searchPlaceholder}
                  value={search}
                  onValueChange={setSearch}
                />
              </div>
              <ComboboxResults
                loading={loading}
                loadingLabel={loadingLabel}
                loadingMore={loadingMore}
                loadingMoreLabel={loadingMoreLabel}
                emptyMessage={emptyMessage}
                canLoadMore={hasMore && !!onLoadMore}
                listRef={listRef}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledby}
                classNames={classNames}
              >
                {options.map((option) => {
                  const isSelected = selectedValues.includes(option.value);

                  return (
                    <CommandPrimitive.Item
                      key={option.value}
                      value={option.value}
                      keywords={[option.label]}
                      disabled={option.disabled}
                      onSelect={() => handleSelect(option.value)}
                      className={cn("nova-combobox__item", classNames?.item)}
                    >
                      {option.icon ? (
                        <span
                          className={cn(
                            "nova-combobox__item-icon",
                            classNames?.itemIcon,
                          )}
                        >
                          {option.icon}
                        </span>
                      ) : null}
                      <span className="nova-combobox__item-label">
                        {option.label}
                      </span>
                      {option.count === undefined ? null : (
                        <span className="nova-combobox__item-count">
                          {option.count.toLocaleString()}
                        </span>
                      )}
                      {multiple ? (
                        <span
                          className={cn(
                            "nova-combobox__item-check",
                            isSelected && "nova-combobox__item-check--checked",
                            classNames?.itemCheck,
                          )}
                          aria-hidden
                        >
                          {isSelected ? (
                            <CheckIcon size={12} weight="bold" />
                          ) : null}
                        </span>
                      ) : isSelected ? (
                        <CheckIcon
                          className={cn(
                            "nova-combobox__item-check-single",
                            classNames?.itemCheck,
                          )}
                          size={16}
                          aria-hidden
                        />
                      ) : null}
                    </CommandPrimitive.Item>
                  );
                })}
                {/*
                  The cursor's dots are a status, which a listbox may not own,
                  so it is hidden from the accessibility tree here and the
                  status region beside the list announces the load.
                */}
                <div aria-hidden="true">
                  <InfiniteCursor
                    enabled={hasMore && !!onLoadMore}
                    loadNext={onLoadMore ?? noop}
                    loading={loadingMore}
                    label={loadingMoreLabel}
                    rootMargin="200px"
                  />
                </div>
              </ComboboxResults>
            </CommandPrimitive>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </span>
      {name ? (
        <input
          type="hidden"
          name={name}
          value={props.multiple ? props.value.join(",") : props.value ?? ""}
          readOnly
        />
      ) : null}
    </PopoverPrimitive.Root>
  );
});
