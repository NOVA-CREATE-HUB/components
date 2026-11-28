import { useFieldControlProps } from "../field/useFieldControlProps";
import { markFieldControl } from "../field/field-control-target";
import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  useState,
} from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarBlankIcon } from "@phosphor-icons/react/ssr";
import type {
  DateRangePreset,
  DateRangeSelectorProps,
  DateRangeValue,
} from "../../types/date-range-selector";

export type { DateRangePreset, DateRangeValue };

import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { triggerNameProps } from "../../utils/triggerName";
import { ButtonList } from "../button-list/ButtonList";
import { CalendarDisplay } from "../calendar-display/CalendarDisplay";
import "../input/styles/input-tokens.css";
import "./styles/date-range-selector.css";

/** Joins the two ends of a range unless `separator` names another: "1 Nov 2026 to 22 Nov 2026". */
const RANGE_SEPARATOR = " to ";

/** Day, short month, year: `30 Nov 2026` in the default `en-GB` locale, as ApprovalChain writes dates. */
const DEFAULT_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isDateInRange(date: Date, min?: Date, max?: Date): boolean {
  if (min) {
    const minDay = new Date(min.getFullYear(), min.getMonth(), min.getDate());

    if (date < minDay) return false;
  }

  if (max) {
    const maxDay = new Date(max.getFullYear(), max.getMonth(), max.getDate());

    if (date > maxDay) return false;
  }

  return true;
}

interface MonthView {
  year: number;
  month: number;
}

function toView(date: Date): MonthView {
  return { year: date.getFullYear(), month: date.getMonth() };
}

function shiftMonth(view: MonthView, delta: number): MonthView {
  return toView(new Date(view.year, view.month + delta, 1));
}

// Start panel shows the start month; end panel shows the end month, or the next one.
function viewsFor(
  start: Date | null,
  end: Date | null,
  fallback: Date,
): [MonthView, MonthView] {
  const first = toView(start ?? fallback);
  const last = end ? toView(end) : null;
  const sameMonth = last?.year === first.year && last?.month === first.month;

  return [first, last && !sameMonth ? last : shiftMonth(first, 1)];
}

export const DateRangeSelector = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<
  HTMLDivElement,
  DateRangeSelectorProps
>(function DateRangeSelector(
  {
    value: controlledValue,
    defaultValue,
    onChange,
    placeholder = "Select date range",
    invalid: invalidProp,
    disabled = false,
    min,
    max,
    minYear: minYearProp,
    maxYear: maxYearProp,
    formatOptions,
    locale = "en-GB",
    separator = RANGE_SEPARATOR,
    presets,
    cancelLabel = "Cancel",
    applyLabel = "Apply",
    classNames,
    className,
    noAnimate,
    id,
    name,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
  },
  ref,
) {
  const fieldControl = useFieldControlProps({ id, invalid: invalidProp, ariaInvalid, ariaDescribedBy });
  const invalid = fieldControl.isInvalid;
  const textId = useId();
  const isControlled = controlledValue !== undefined;

  const [internalValue, setInternalValue] = useState<DateRangeValue>(
    defaultValue ?? { start: null, end: null },
  );

  const range = useMemo(
    () => isControlled ? (controlledValue ?? { start: null, end: null }) : internalValue,
    [isControlled, controlledValue, internalValue],
  );

  const hasPresets = !!presets && presets.length > 0;

  const [open, setOpen] = useState(false);
  const [pendingRange, setPendingRange] = useState<DateRangeValue>({ start: null, end: null });
  const [activePresetLabel, setActivePresetLabel] = useState<string | null>(null);

  const today = useMemo(() => {
    const d = new Date();

    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const [startView, setStartView] = useState<MonthView>(() => toView(today));

  const [endView, setEndView] = useState<MonthView>(() =>
    shiftMonth(toView(today), 1),
  );

  const showRange = useCallback(
    (start: Date | null, end: Date | null) => {
      const [first, last] = viewsFor(start, end, today);
      setStartView(first);
      setEndView(last);
    },
    [today],
  );

  const formatDate = useCallback(
    (date: Date | null) =>
      date
        ? date.toLocaleDateString(locale, formatOptions ?? DEFAULT_FORMAT)
        : "",
    [formatOptions, locale],
  );

  const displayText = useMemo(() => {
    if (!range.start && !range.end) return "";
    const from = range.start ? formatDate(range.start) : "...";
    const to = range.end ? formatDate(range.end) : "...";

    return `${from}${separator}${to}`;
  }, [range, formatDate, separator]);

  const setRange = useCallback(
    (next: DateRangeValue) => {
      if (!isControlled) setInternalValue(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  const hasSelection = pendingRange.start !== null || activePresetLabel !== null;

  const handleSelect = useCallback(
    (day: Date) => {
      if (disabled) return;

      if (!isDateInRange(day, min, max)) return;

      const normalized = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
      );

      setActivePresetLabel(null);

      if (!pendingRange.start) {
        setPendingRange({ start: normalized, end: null });
      } else if (!pendingRange.end) {
        if (normalized < pendingRange.start) {
          setPendingRange({ start: normalized, end: pendingRange.start });
        } else {
          setPendingRange({ start: pendingRange.start, end: normalized });
        }
      } else {
        setPendingRange({ start: normalized, end: null });
      }
    },
    [disabled, min, max, pendingRange],
  );

  const handlePresetSelect = useCallback(
    (preset: DateRangePreset) => {
      if (disabled) return;
      const next = preset.getRange();
      setPendingRange(next);
      setActivePresetLabel(preset.label);
      showRange(next.start, next.end);
    },
    [disabled, showRange],
  );

  const isPresetActive = useCallback(
    (preset: DateRangePreset) => {
      if (activePresetLabel !== preset.label) return false;
      const presetRange = preset.getRange();

      if (!presetRange.start !== !pendingRange.start) return false;

      if (!presetRange.end !== !pendingRange.end) return false;

      if (presetRange.start && pendingRange.start && !isSameDay(presetRange.start, pendingRange.start)) {
        return false;
      }

      if (presetRange.end && pendingRange.end && !isSameDay(presetRange.end, pendingRange.end)) {
        return false;
      }

      return true;
    },
    [activePresetLabel, pendingRange],
  );

  const handleApply = useCallback(() => {
    setRange(pendingRange);
    setOpen(false);
  }, [pendingRange, setRange]);

  const handleCancel = useCallback(() => {
    setPendingRange(range);
    setActivePresetLabel(null);
    setOpen(false);
  }, [range]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (disabled) return;

      if (next) {
        showRange(range.start, range.end);
        setPendingRange(range);
        setActivePresetLabel(null);
      }

      setOpen(next);
    },
    [disabled, range, showRange],
  );

  const calendarClassNames = {
    header: classNames?.calendarHeader,
    nav: classNames?.calendarNav,
    title: classNames?.calendarTitle,
    weekdays: classNames?.calendarWeekdays,
    weekday: classNames?.calendarWeekday,
    grid: classNames?.calendarGrid,
    day: classNames?.calendarDay,
  };

  return (
    <div
      ref={ref}
      className={cn(
        "nova-date-range-selector",
        invalid && "nova-date-range-selector--invalid",
        disabled && "nova-date-range-selector--disabled",
        classNames?.root,
        className,
      )}
    >
      <Popover.Root open={open} onOpenChange={handleOpenChange}>
        <Popover.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "nova-date-range-selector__trigger",
              !range.start && !range.end && "nova-date-range-selector__trigger--placeholder",
              classNames?.trigger,
            )}
            aria-invalid={fieldControl.ariaInvalid}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-describedby={fieldControl.describedBy}
            {...triggerNameProps({ ariaLabel, ariaLabelledBy, textId, valueText: displayText })}
            id={fieldControl.id}
            data-name={name}
          >
            <CalendarBlankIcon
              size={20}
              weight="regular"
              className="nova-date-range-selector__trigger-icon"
              aria-hidden
            />
            <span id={textId} className="nova-date-range-selector__trigger-text">
              {range.start || range.end ? displayText : placeholder}
            </span>
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className={cn(
              "nova-date-range-selector__calendar",
              "nova-date-range-selector__calendar--double",
              classNames?.calendar,
            )}
            {...noAnimateProps(noAnimate)}
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            aria-label="Date range picker"
          >
            <div className="nova-date-range-selector__body">
              {hasPresets ? (
                <div
                  className={cn(
                    "nova-date-range-selector__presets",
                    classNames?.presets,
                  )}
                >
                  {presets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className={cn(
                        "nova-date-range-selector__preset-item",
                        isPresetActive(preset) &&
                          "nova-date-range-selector__preset-item--active",
                        classNames?.presetItem,
                      )}
                      onClick={() => handlePresetSelect(preset)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="nova-date-range-selector__calendar-months">
                {/* The two months move on their own: the left one only goes back, the right one only forward. */}
                <CalendarDisplay
                  role="group"
                  aria-label="Start calendar"
                  view={startView}
                  onViewChange={setStartView}
                  range={pendingRange}
                  onSelect={handleSelect}
                  today={today}
                  min={min}
                  max={max}
                  minYear={minYearProp}
                  maxYear={maxYearProp}
                  locale={locale}
                  disabled={disabled}
                  showNext={false}
                  classNames={calendarClassNames}
                />
                <CalendarDisplay
                  role="group"
                  aria-label="End calendar"
                  view={endView}
                  onViewChange={setEndView}
                  range={pendingRange}
                  onSelect={handleSelect}
                  today={today}
                  min={min}
                  max={max}
                  minYear={minYearProp}
                  maxYear={maxYearProp}
                  locale={locale}
                  disabled={disabled}
                  showPrev={false}
                  classNames={calendarClassNames}
                />
              </div>
            </div>

            <div
              className={cn(
                "nova-date-range-selector__calendar-footer",
                classNames?.calendarFooter,
              )}
            >
              <span
                className={cn(
                  "nova-date-range-selector__summary",
                  classNames?.rangeSummary,
                )}
              >
                {pendingRange.start ? (
                  <>
                    <span className="nova-date-range-selector__summary-label">Range: </span>
                    {formatDate(pendingRange.start)}
                    {separator}
                    {pendingRange.end ? formatDate(pendingRange.end) : "..."}
                  </>
                ) : null}
              </span>
              <ButtonList
                divider={false}
                align="end"
                actions={[
                  { label: cancelLabel, onClick: handleCancel },
                  { label: applyLabel, onClick: handleApply, disabled: !hasSelection },
                ]}
              />
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}));
