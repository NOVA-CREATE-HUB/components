import type { HTMLAttributes } from "react";

export interface CalendarDisplayClassNames {
  root?: string;
  header?: string;
  nav?: string;
  title?: string;
  weekdays?: string;
  weekday?: string;
  grid?: string;
  day?: string;
}

/** The month on show. `month` is 0 to 11, as in `Date`. */
export interface CalendarDisplayView {
  year: number;
  month: number;
}

export interface CalendarDisplayRange {
  start: Date | null;
  end: Date | null;
}

export interface CalendarDisplayProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** The month on show. The calendar never changes it itself: it asks through `onViewChange`. */
  view: CalendarDisplayView;
  onViewChange: (view: CalendarDisplayView) => void;
  /** One chosen day, drawn as the solid cell. */
  selected?: Date | null;
  /** A chosen span: both ends solid, the days between tinted and joined. */
  range?: CalendarDisplayRange;
  /** A day was pressed. Days outside the month and out of `min`/`max` are not pressable. */
  onSelect?: (day: Date) => void;
  /** Today, for the dot under it. Defaults to the real today. */
  today?: Date;
  min?: Date;
  max?: Date;
  /** First year in the year dropdown. Default 1980. */
  minYear?: number;
  /** Last year in the year dropdown. Default the current year plus 10. */
  maxYear?: number;
  /** BCP 47 locale for month and day names. Default `"en-GB"`. Weeks start on Monday. */
  locale?: string;
  /** The previous-month arrow. Turn it off on a right-hand calendar. Default true. */
  showPrev?: boolean;
  /** The next-month arrow. Turn it off on a left-hand calendar. Default true. */
  showNext?: boolean;
  disabled?: boolean;
  classNames?: CalendarDisplayClassNames;
}
