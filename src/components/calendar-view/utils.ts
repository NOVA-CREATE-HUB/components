import type { CalendarViewEvent } from "../../types/calendar-view";

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;

const MAX_SPAN_DAYS = 366;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** Local "YYYY-MM-DD" key; getters are local so a day never shifts through UTC. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseDay(value: Date | string): Date {
  if (!(value instanceof Date)) {
    const match = ISO_DAY.exec(value);

    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  return startOfDay(new Date(value));
}

/** Always six full weeks, so the grid never changes height between months. */
export function buildMonthGrid(month: Date, weekStartsOn: 0 | 1): Date[] {
  const first = startOfMonth(month);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const gridStart = addDays(first, -offset);

  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

/** Places each event on every day it covers, limited to the days on screen. */
export function groupEventsByDay(
  events: CalendarViewEvent[],
  rangeStart: Date,
  rangeEnd: Date,
): Map<string, CalendarViewEvent[]> {
  const byDay = new Map<string, CalendarViewEvent[]>();

  for (const event of events) {
    const start = parseDay(event.start);
    const end = event.end ? parseDay(event.end) : start;
    const last = end < start ? start : end;

    for (let offset = 0; offset <= MAX_SPAN_DAYS; offset += 1) {
      const day = addDays(start, offset);

      if (day > last || day > rangeEnd) break;

      if (day < rangeStart) continue;
      const key = dayKey(day);
      const list = byDay.get(key);

      if (list) list.push(event);
      else byDay.set(key, [event]);
    }
  }

  return byDay;
}
