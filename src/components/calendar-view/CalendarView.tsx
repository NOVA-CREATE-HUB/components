import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import { catalogValue } from "../../utils/catalogValue";
import { forwardRef, useCallback, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type {
  CalendarViewEvent,
  CalendarViewProps,
} from "../../types/calendar-view";
import { cn } from "../../utils/cn";
import { Button } from "../button/Button";
import { Dropdown } from "../dropdown/Dropdown";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import {
  addDays,
  addMonths,
  buildMonthGrid,
  dayKey,
  groupEventsByDay,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
} from "./utils";
import "./styles/calendar-view.css";

const SKELETON_DAYS = new Set([2, 3, 9, 10, 11, 17, 24, 25, 31]);

function EventChip({
  event,
  className,
  onEventClick,
}: {
  event: CalendarViewEvent;
  className?: string;
  onEventClick?: (event: CalendarViewEvent) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "nova-calendar-view__event",
        `nova-calendar-view__event--${event.tone ?? "primary"}`,
        className,
      )}
      title={event.time ? `${event.time} ${event.title}` : event.title}
      onClick={(clickEvent) => {
        clickEvent.stopPropagation();
        onEventClick?.(event);
      }}
    >
      <span className="nova-calendar-view__event-dot" aria-hidden="true" />
      {event.time ? (
        <span className="nova-calendar-view__event-time">{event.time}</span>
      ) : null}
      <span className="nova-calendar-view__event-title">{event.title}</span>
    </button>
  );
}

/**
 * Month grid with events. Six fixed weeks, roving arrow-key focus across days,
 * a "+N more" list past `maxEventsPerDay`, and chips that collapse to dots in
 * narrow containers. The month and the selected day can each be controlled.
 */
export const CalendarView = /* @__PURE__ */ forwardRef<HTMLElement, CalendarViewProps>(
  function CalendarView(
    {
      events = [],
      month,
      defaultMonth,
      onMonthChange,
      selectedDate,
      defaultSelectedDate = null,
      onSelectDate,
      onEventClick,
      weekStartsOn = 1,
      maxEventsPerDay = 2,
      minYear,
      maxYear,
      locale = "en-GB",
      loading = false,
      headerActions,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const gridRef = useRef<HTMLDivElement>(null);
    const today = useMemo(() => startOfDay(new Date()), []);

    const [innerMonth, setInnerMonth] = useState(() =>
      startOfMonth(month ?? defaultMonth ?? new Date()),
    );

    const [innerSelected, setInnerSelected] = useState<Date | null>(
      defaultSelectedDate,
    );

    const [focusDate, setFocusDate] = useState<Date | null>(null);

    const visibleMonth = month ? startOfMonth(month) : innerMonth;
    const selected = selectedDate !== undefined ? selectedDate : innerSelected;

    const days = useMemo(
      () => buildMonthGrid(visibleMonth, weekStartsOn),
      [visibleMonth, weekStartsOn],
    );

    const eventsByDay = useMemo(
      () => groupEventsByDay(events, days[0], days[days.length - 1]),
      [events, days],
    );

    // The one tabbable day: the focused day if it is on screen, else today or the 1st.
    const activeDate = useMemo(() => {
      if (focusDate && isSameMonth(focusDate, visibleMonth)) return focusDate;

      if (selected && isSameMonth(selected, visibleMonth)) return selected;

      return isSameMonth(today, visibleMonth) ? today : visibleMonth;
    }, [focusDate, selected, today, visibleMonth]);

    const monthLabel = useMemo(
      () =>
        new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
          visibleMonth,
        ),
      [locale, visibleMonth],
    );

    const monthOptions = useMemo(() => {
      const name = new Intl.DateTimeFormat(locale, { month: "long" });

      return Array.from({ length: 12 }, (_, index) => ({
        value: String(index),
        label: name.format(new Date(2000, index, 1)),
      }));
    }, [locale]);

    const visibleYear = visibleMonth.getFullYear();

    // The range is anchored on today, not the visible year, so the list does not shift as you page.
    const yearOptions = useMemo(() => {
      const first = Math.min(minYear ?? today.getFullYear() - 50, visibleYear);
      const last = Math.max(maxYear ?? today.getFullYear() + 25, visibleYear);

      return Array.from({ length: last - first + 1 }, (_, index) => {
        const year = String(first + index);

        return { value: year, label: year };
      });
    }, [minYear, maxYear, today, visibleYear]);

    const weekdayLabels = useMemo(() => {
      const long = new Intl.DateTimeFormat(locale, { weekday: "long" });
      const short = new Intl.DateTimeFormat(locale, { weekday: "short" });

      return days.slice(0, 7).map((day) => ({
        key: dayKey(day),
        long: long.format(day),
        short: short.format(day),
      }));
    }, [locale, days]);

    const dayLabel = useMemo(
      () =>
        new Intl.DateTimeFormat(locale, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      [locale],
    );

    const goToMonth = useCallback(
      (target: Date) => {
        const next = startOfMonth(target);

        if (!month) setInnerMonth(next);
        onMonthChange?.(next);
      },
      [month, onMonthChange],
    );

    const selectDay = useCallback(
      (day: Date) => {
        if (selectedDate === undefined) setInnerSelected(day);
        setFocusDate(day);
        onSelectDate?.(day);
      },
      [selectedDate, onSelectDate],
    );

    const moveFocus = useCallback(
      (target: Date) => {
        const focusCell = () =>
          gridRef.current
            ?.querySelector<HTMLElement>(
              `[data-day="${dayKey(target)}"] .nova-calendar-view__day-button`,
            )
            ?.focus();

        setFocusDate(target);

        if (isSameMonth(target, visibleMonth)) {
          focusCell();
        } else {
          // A new month has to render before its cell can take focus.
          goToMonth(target);
          requestAnimationFrame(focusCell);
        }
      },
      [goToMonth, visibleMonth],
    );

    const handleKeyDown = (keyEvent: KeyboardEvent<HTMLDivElement>) => {
      const steps = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -7,
        ArrowDown: 7,
      };

      const step = catalogValue(steps, keyEvent.key);

      if (step !== undefined) {
        keyEvent.preventDefault();
        moveFocus(addDays(activeDate, step));
      } else if (keyEvent.key === "PageUp" || keyEvent.key === "PageDown") {
        keyEvent.preventDefault();
        const delta = keyEvent.key === "PageUp" ? -1 : 1;
        const target = addMonths(activeDate, delta);
        const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
        moveFocus(
          new Date(target.getFullYear(), target.getMonth(), Math.min(activeDate.getDate(), lastDay)),
        );
      } else if (keyEvent.key === "Home" || keyEvent.key === "End") {
        keyEvent.preventDefault();
        const column = (activeDate.getDay() - weekStartsOn + 7) % 7;
        moveFocus(addDays(activeDate, keyEvent.key === "Home" ? -column : 6 - column));
      }
    };

    const weeks = Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7));

    return (
      <section
        ref={ref}
        aria-labelledby={titleId}
        aria-busy={loading || undefined}
        className={cn("nova-calendar-view", classNames?.root, className)}
        {...props}
      >
        <header className={cn("nova-calendar-view__header", classNames?.header)}>
          <h2
            id={titleId}
            className={cn("nova-calendar-view__title", classNames?.title)}
            aria-live="polite"
          >
            {monthLabel}
          </h2>
          <div className={cn("nova-calendar-view__pickers", classNames?.pickers)}>
            <Dropdown
              aria-label="Month"
              className="nova-calendar-view__picker nova-calendar-view__picker--month"
              options={monthOptions}
              value={String(visibleMonth.getMonth())}
              onValueChange={(value) => {
                if (value !== null) goToMonth(new Date(visibleYear, Number(value), 1));
              }}
            />
            <Dropdown
              aria-label="Year"
              className="nova-calendar-view__picker nova-calendar-view__picker--year"
              options={yearOptions}
              value={String(visibleYear)}
              onValueChange={(value) => {
                if (value !== null) {
                  goToMonth(new Date(Number(value), visibleMonth.getMonth(), 1));
                }
              }}
            />
          </div>
          <div className={cn("nova-calendar-view__controls", classNames?.controls)}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                goToMonth(today);
                setFocusDate(today);
              }}
            >
              Today
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Previous month"
              onClick={() => goToMonth(addMonths(visibleMonth, -1))}
            >
              <CaretLeftIcon size={16} aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Next month"
              onClick={() => goToMonth(addMonths(visibleMonth, 1))}
            >
              <CaretRightIcon size={16} aria-hidden="true" />
            </Button>
            {headerActions}
          </div>
        </header>

        <div
          ref={gridRef}
          role="grid"
          aria-labelledby={titleId}
          className={cn("nova-calendar-view__grid", classNames?.grid)}
          onKeyDown={handleKeyDown}
        >
          <div role="row" className={cn("nova-calendar-view__weekdays", classNames?.weekdays)}>
            {weekdayLabels.map((weekday) => (
              <div
                key={weekday.key}
                role="columnheader"
                aria-label={weekday.long}
                className="nova-calendar-view__weekday"
              >
                {weekday.short}
              </div>
            ))}
          </div>

          {weeks.map((week) => (
            <div key={dayKey(week[0])} role="row" className="nova-calendar-view__week">
              {week.map((day) => {
                const key = dayKey(day);
                const inMonth = isSameMonth(day, visibleMonth);
                const isToday = isSameDay(day, today);
                const isSelected = selected ? isSameDay(day, selected) : false;
                const dayEvents = eventsByDay.get(key) ?? [];

                const shown =
                  dayEvents.length > maxEventsPerDay
                    ? dayEvents.slice(0, Math.max(maxEventsPerDay - 1, 0))
                    : dayEvents;

                const hidden = dayEvents.slice(shown.length);
                const showSkeleton = loading && inMonth && SKELETON_DAYS.has(day.getDate());

                return (
                  <div
                    key={key}
                    role="gridcell"
                    data-day={key}
                    aria-selected={isSelected}
                    className={cn(
                      "nova-calendar-view__day",
                      !inMonth && "nova-calendar-view__day--outside",
                      isToday && "nova-calendar-view__day--today",
                      isSelected && "nova-calendar-view__day--selected",
                      classNames?.day,
                    )}
                    onClick={() => selectDay(day)}
                  >
                    <button
                      type="button"
                      tabIndex={isSameDay(day, activeDate) ? 0 : -1}
                      aria-label={dayLabel.format(day)}
                      aria-current={isToday ? "date" : undefined}
                      className="nova-calendar-view__day-button"
                      onClick={(clickEvent) => {
                        clickEvent.stopPropagation();
                        selectDay(day);
                      }}
                      onFocus={() => setFocusDate(day)}
                    >
                      {day.getDate()}
                    </button>

                    <div className="nova-calendar-view__events">
                      {loading ? (
                        showSkeleton ? (
                          <span className="nova-calendar-view__skeleton" aria-hidden="true" />
                        ) : null
                      ) : (
                        <>
                          {shown.map((event) => (
                            <EventChip
                              key={event.id}
                              event={event}
                              className={classNames?.event}
                              onEventClick={onEventClick}
                            />
                          ))}
                          {hidden.length > 0 ? (
                            <Popover>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  className={cn("nova-calendar-view__more", classNames?.more)}
                                  onClick={(clickEvent) => clickEvent.stopPropagation()}
                                >
                                  +{hidden.length} more
                                </button>
                              </PopoverTrigger>
                              <PopoverContent side="bottom" align="start" sideOffset={6}>
                                <p className="nova-calendar-view__popover-title">
                                  {dayLabel.format(day)}
                                </p>
                                <div className="nova-calendar-view__popover-list">
                                  {dayEvents.map((event) => (
                                    <EventChip
                                      key={event.id}
                                      event={event}
                                      onEventClick={onEventClick}
                                    />
                                  ))}
                                </div>
                              </PopoverContent>
                            </Popover>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>
    );
  },
);
