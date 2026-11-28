import type { AriaAttributes } from "react";

export interface DateSelectorClassNames {
  root?: string;
  trigger?: string;
  calendar?: string;
  calendarHeader?: string;
  calendarTitle?: string;
  calendarNav?: string;
  calendarWeekdays?: string;
  calendarWeekday?: string;
  calendarGrid?: string;
  calendarDay?: string;
  /** The calendar unit itself, inside the popover. */
  calendarBody?: string;
  /** The Cancel and Apply row. */
  footer?: string;
  /** @deprecated The month and year grids are gone: the header has month and year dropdowns. Ignored. */
  calendarMonthGrid?: string;
  /** @deprecated See `calendarMonthGrid`. Ignored. */
  calendarMonth?: string;
  /** @deprecated See `calendarMonthGrid`. Ignored. */
  calendarYearGrid?: string;
  /** @deprecated See `calendarMonthGrid`. Ignored. */
  calendarYear?: string;
}

export interface DateSelectorProps {
  /** Controlled selected date */
  value?: Date | null;
  /** Uncontrolled default date */
  defaultValue?: Date;
  /** Called when a date is selected (null when cleared) */
  onChange?: (date: Date | null) => void;
  /** Placeholder text shown when no date is selected */
  placeholder?: string;
  invalid?: boolean;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  disabled?: boolean;
  /** Minimum selectable date (inclusive) */
  min?: Date;
  /** Maximum selectable date (inclusive) */
  max?: Date;
  /** Earliest year in the header's year dropdown. Default 1980. */
  minYear?: number;
  /** Latest year in the header's year dropdown. Default the current year plus 10. */
  maxYear?: number;
  /** BCP 47 locale for the field text and the calendar. Default `"en-GB"`: `30 Nov 2026`. */
  locale?: string;
  /**
   * Pressing a day only marks it; Cancel and Apply decide. Turn it off to commit
   * on the first press and close, with no footer. Default true.
   */
  confirm?: boolean;
  cancelLabel?: string;
  applyLabel?: string;
  /** Intl.DateTimeFormat options for displaying the selected date. Default `{ day: "numeric", month: "short", year: "numeric" }`. */
  formatOptions?: Intl.DateTimeFormatOptions;
  classNames?: DateSelectorClassNames;
  /** Opens and closes the calendar without the enter and exit motion. */
  noAnimate?: boolean;
  className?: string;
  /**
   * Accessible name of the trigger. Once a date is picked it is joined with
   * the date, e.g. "Submitted from: 12 Oct 2026", so the field keeps its label
   * for screen readers.
   */
  "aria-label"?: string;
  /**
   * Ids of the element(s) labelling the trigger. The trigger's own text is
   * appended, so the name reads "Submitted from 12 Oct 2026". Wins over
   * `aria-label`.
   */
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Id of the trigger button. */
  id?: string;
  /** Form field name (for RHF integration) */
  name?: string;
  /** Called when the trigger loses focus */
  onBlur?: () => void;
}
