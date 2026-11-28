import type { HTMLAttributes, ReactNode } from "react";

export type CalendarViewTone =
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "neutral";

export interface CalendarViewEvent {
  id: string;
  /** Text shown on the chip and read by screen readers. */
  title: string;
  /** First day. A "YYYY-MM-DD" string is read as a local date, never as UTC. */
  start: Date | string;
  /** Last day for events that span several days. Defaults to `start`. */
  end?: Date | string;
  /** Optional time label shown before the title, for example "09:30". */
  time?: string;
  /** Chip colour. Defaults to `primary`. */
  tone?: CalendarViewTone;
}

export interface CalendarViewClassNames {
  root?: string;
  header?: string;
  title?: string;
  pickers?: string;
  controls?: string;
  weekdays?: string;
  grid?: string;
  day?: string;
  event?: string;
  more?: string;
}

export interface CalendarViewProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "onSelect" | "title"
> {
  /** Events to place on the grid. */
  events?: CalendarViewEvent[];
  /** Visible month (any date inside it). Pass it with `onMonthChange` to control the month. */
  month?: Date;
  /** Initial month when uncontrolled. Defaults to the current month. */
  defaultMonth?: Date;
  /** Called with the first day of the new month when the user pages. */
  onMonthChange?: (month: Date) => void;
  /** Selected day. Pass it with `onSelectDate` to control the selection. */
  selectedDate?: Date | null;
  /** Initial selection when uncontrolled. */
  defaultSelectedDate?: Date | null;
  /** Called when a day is chosen. */
  onSelectDate?: (date: Date) => void;
  /** Called when an event chip is pressed. */
  onEventClick?: (event: CalendarViewEvent) => void;
  /** First column: 1 is Monday (default), 0 is Sunday. */
  weekStartsOn?: 0 | 1;
  /** Chips shown per day before the rest fold into a "+N more" list. Defaults to 2. */
  maxEventsPerDay?: number;
  /** Earliest year in the year dropdown. Defaults to 50 years back. */
  minYear?: number;
  /** Latest year in the year dropdown. Defaults to 25 years ahead. */
  maxYear?: number;
  /** BCP 47 locale for month and weekday names. Defaults to "en-GB". */
  locale?: string;
  /** Marks the grid busy and shows placeholder bars instead of events. */
  loading?: boolean;
  /** Extra controls on the right of the header, for example a "New event" button. */
  headerActions?: ReactNode;
  classNames?: CalendarViewClassNames;
  className?: string;
}
