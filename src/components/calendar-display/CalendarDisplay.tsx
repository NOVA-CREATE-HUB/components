import { forwardRef, useMemo } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import type { CalendarDisplayProps, CalendarDisplayView } from "../../types/calendar-display";
import type { DropdownOption } from "../../types/dropdown";
import { cn } from "../../utils/cn";
import { Dropdown } from "../dropdown/Dropdown";
import "./styles/calendar-display.css";

const DEFAULT_MIN_YEAR = 1980;

const DEFAULT_MAX_YEAR_AHEAD = 10;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isOutsideBounds(date: Date, min?: Date, max?: Date): boolean {
  if (min && date < startOfDay(min)) return true;

  if (max && date > startOfDay(max)) return true;

  return false;
}

function isBetween(day: Date, start: Date | null, end: Date | null): boolean {
  if (!start || !end) return false;

  return day > startOfDay(start) && day < startOfDay(end);
}

function isInRangeSpan(day: Date, start: Date | null, end: Date | null): boolean {
  if (start && isSameDay(day, start)) return true;

  if (end && isSameDay(day, end)) return true;

  return isBetween(day, start, end);
}

/** Monday first, padded with the neighbouring months to whole weeks. */
function computeDays({ year, month }: CalendarDisplayView): Date[] {
  const first = new Date(year, month, 1);
  const total = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const days: Date[] = [];

  for (let i = lead - 1; i >= 0; i--) days.push(new Date(year, month, -i));

  for (let i = 1; i <= total; i++) days.push(new Date(year, month, i));

  const tail = days.length % 7;

  if (tail > 0) {
    for (let i = 1; i <= 7 - tail; i++) days.push(new Date(year, month + 1, i));
  }

  return days;
}

function shift(view: CalendarDisplayView, delta: number): CalendarDisplayView {
  const next = new Date(view.year, view.month + delta, 1);

  return { year: next.getFullYear(), month: next.getMonth() };
}

/**
 * Just the calendar unit: a header with arrows and month and year dropdowns,
 * the weekday labels and the day grid. It holds no selection logic. The date
 * and range pickers put it in a popover and decide what a press means.
 */
export const CalendarDisplay = /* @__PURE__ */ forwardRef<HTMLDivElement, CalendarDisplayProps>(
  function CalendarDisplay(
    {
      view,
      onViewChange,
      selected,
      range,
      onSelect,
      today: todayProp,
      min,
      max,
      minYear: minYearProp,
      maxYear: maxYearProp,
      locale = "en-GB",
      showPrev = true,
      showNext = true,
      disabled = false,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const today = useMemo(() => startOfDay(todayProp ?? new Date()), [todayProp]);
    const bounds = [minYearProp ?? DEFAULT_MIN_YEAR, maxYearProp ?? today.getFullYear() + DEFAULT_MAX_YEAR_AHEAD];
    const minYear = Math.min(...bounds);
    const maxYear = Math.max(...bounds);

    const days = useMemo(() => computeDays(view), [view]);

    const weekdays = useMemo(
      () =>
        Array.from({ length: 7 }, (_, i) => {
          const day = new Date(2024, 0, 1 + i);

          return {
            full: day.toLocaleDateString(locale, { weekday: "long" }),
            short: day.toLocaleDateString(locale, { weekday: "narrow" }),
          };
        }),
      [locale],
    );

    const monthOptions = useMemo<DropdownOption[]>(
      () =>
        Array.from({ length: 12 }, (_, i) => ({
          value: String(i),
          label: new Date(2000, i, 1).toLocaleDateString(locale, { month: "long" }),
        })),
      [locale],
    );

    const yearOptions = useMemo<DropdownOption[]>(() => {
      const years: DropdownOption[] = [];

      for (let y = minYear; y <= maxYear; y++) years.push({ value: String(y), label: String(y) });

      return years;
    }, [minYear, maxYear]);

    const canGoPrev = shift(view, -1).year >= minYear;
    const canGoNext = shift(view, 1).year <= maxYear;
    const start = range?.start ?? null;
    const end = range?.end ?? null;

    return (
      <div
        ref={ref}
        className={cn("nova-calendar-display", classNames?.root, className)}
        {...props}
      >
        <div className={cn("nova-calendar-display__header", classNames?.header)}>
          {showPrev ? (
            <button
              type="button"
              className={cn("nova-calendar-display__nav", classNames?.nav)}
              onClick={() => onViewChange(shift(view, -1))}
              disabled={disabled || !canGoPrev}
              aria-label="Previous month"
            >
              <CaretLeftIcon size={20} weight="bold" aria-hidden />
            </button>
          ) : (
            <span className="nova-calendar-display__nav-spacer" aria-hidden="true" />
          )}

          <div className={cn("nova-calendar-display__title", classNames?.title)}>
            <Dropdown
              value={String(view.month)}
              onValueChange={(value) => {
                if (value !== null) onViewChange({ year: view.year, month: Number(value) });
              }}
              options={monthOptions}
              disabled={disabled}
              classNames={{ trigger: "nova-calendar-display__select" }}
              aria-label="Select month"
            />
            <Dropdown
              value={String(view.year)}
              onValueChange={(value) => {
                if (value !== null) onViewChange({ year: Number(value), month: view.month });
              }}
              options={yearOptions}
              disabled={disabled}
              classNames={{ trigger: "nova-calendar-display__select" }}
              aria-label="Select year"
            />
          </div>

          {showNext ? (
            <button
              type="button"
              className={cn("nova-calendar-display__nav", classNames?.nav)}
              onClick={() => onViewChange(shift(view, 1))}
              disabled={disabled || !canGoNext}
              aria-label="Next month"
            >
              <CaretRightIcon size={20} weight="bold" aria-hidden />
            </button>
          ) : (
            <span className="nova-calendar-display__nav-spacer" aria-hidden="true" />
          )}
        </div>

        <div
          className={cn("nova-calendar-display__weekdays", classNames?.weekdays)}
          role="row"
        >
          {weekdays.map((day) => (
            <div
              key={day.full}
              className={cn("nova-calendar-display__weekday", classNames?.weekday)}
              role="columnheader"
              aria-label={day.full}
            >
              {day.short}
            </div>
          ))}
        </div>

        <div className={cn("nova-calendar-display__grid", classNames?.grid)} role="grid">
          {days.map((day, i) => {
            const inMonth = day.getMonth() === view.month;
            const isToday = isSameDay(day, today);
            const isStart = start ? isSameDay(day, start) : false;
            const isEnd = end ? isSameDay(day, end) : false;
            const between = isBetween(day, start, end);
            const isSelected = (selected ? isSameDay(day, selected) : false) || isStart || isEnd;
            const member = isStart || isEnd || between;
            const joinedLeft = member && i % 7 !== 0 && isInRangeSpan(days[i - 1], start, end);
            const joinedRight = member && i % 7 !== 6 && isInRangeSpan(days[i + 1], start, end);
            const blocked = disabled || isOutsideBounds(day, min, max);

            return (
              <button
                // A month's grid never reorders, so the position is the identity.
                key={i}
                type="button"
                role="gridcell"
                disabled={blocked || !inMonth}
                aria-selected={isSelected}
                aria-current={isToday ? "date" : undefined}
                aria-label={day.toLocaleDateString(locale, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
                className={cn(
                  "nova-calendar-display__day",
                  !inMonth && "nova-calendar-display__day--outside",
                  isToday && "nova-calendar-display__day--today",
                  isSelected && "nova-calendar-display__day--selected",
                  between && "nova-calendar-display__day--in-range",
                  joinedLeft && "nova-calendar-display__day--joined-left",
                  joinedRight && "nova-calendar-display__day--joined-right",
                  classNames?.day,
                )}
                onClick={() => onSelect?.(day)}
              >
                {day.getDate()}
                {isToday ? <span className="nova-calendar-display__dot" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  },
);
