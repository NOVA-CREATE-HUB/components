import type { HTMLAttributes } from "react";

export interface DateRangeSelectorClassNames {
  root?: string;
  trigger?: string;
  calendar?: string;
  calendarHeader?: string;
  calendarNav?: string;
  calendarTitle?: string;
  calendarWeekdays?: string;
  calendarWeekday?: string;
  calendarGrid?: string;
  calendarDay?: string;
  calendarFooter?: string;
  applyButton?: string;
  cancelButton?: string;
  presets?: string;
  presetItem?: string;
  rangeSummary?: string;
}

export interface DateRangeValue {
  start: Date | null;
  end: Date | null;
}

export interface DateRangePreset {
  /** Rail label, e.g. "Today", "Last 7 days", "All time". */
  label: string;
  /** Computed on click — evaluated lazily so "Today"-relative presets stay accurate. */
  getRange: () => DateRangeValue;
}

export interface DateRangeSelectorProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "value" | "defaultValue"> {
  value?: DateRangeValue;
  defaultValue?: DateRangeValue;
  onChange?: (range: DateRangeValue) => void;
  placeholder?: string;
  /** Intl.DateTimeFormat options for each end of the range. Default `{ day: "numeric", month: "short", year: "numeric" }`. */
  formatOptions?: Intl.DateTimeFormatOptions;
  /** BCP 47 locale used to format the field label and day names. Default `"en-GB"`: `30 Nov 2026`. */
  locale?: string;
  /** Joins the two ends of the range in the field and the summary. Default `" to "`: `1 Nov 2026 to 22 Nov 2026`. */
  separator?: string;
  invalid?: boolean;
  disabled?: boolean;
  min?: Date;
  max?: Date;
  /** Earliest year offered in the year dropdowns. Defaults to 1980. */
  minYear?: number;
  /** Latest year offered in the year dropdowns. Defaults to the current year plus 10. */
  maxYear?: number;
  /** Optional left-rail quick-select presets (Today, Last 7 days, ...). */
  presets?: DateRangePreset[];
  cancelLabel?: string;
  applyLabel?: string;
  classNames?: DateRangeSelectorClassNames;
  /** Opens and closes the calendar without the enter and exit motion. */
  noAnimate?: boolean;
  className?: string;
  /**
   * Accessible name of the trigger, which goes to the trigger button rather
   * than the root. Once a range is picked it is joined with the range, so
   * "Submitted" reads "Submitted: " and then the range the trigger shows.
   */
  "aria-label"?: string;
  /**
   * Ids of the element(s) labelling the trigger. The trigger's own text is
   * appended to the name. Wins over `aria-label`.
   */
  "aria-labelledby"?: string;
  /** Goes to the trigger button. */
  "aria-describedby"?: string;
  /** Id of the trigger button. */
  id?: string;
  /** Form field name, set as `data-name` on the trigger. */
  name?: string;
}
