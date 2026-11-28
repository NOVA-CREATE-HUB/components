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
import type { CalendarDisplayView } from "../../types/calendar-display";
import type { DateSelectorProps } from "../../types/date-selector";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { triggerNameProps } from "../../utils/triggerName";
import { ButtonList } from "../button-list/ButtonList";
import { CalendarDisplay } from "../calendar-display/CalendarDisplay";
import "../input/styles/input-tokens.css";
import "./styles/date-selector.css";

/** Day, short month, year: `30 Nov 2026` in the default `en-GB` locale, as ApprovalChain writes dates. */
const DEFAULT_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isDateInRange(date: Date, min?: Date, max?: Date): boolean {
  if (min && date < startOfDay(min)) return false;

  if (max && date > startOfDay(max)) return false;

  return true;
}

export const DateSelector = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLDivElement, DateSelectorProps>(
  function DateSelector(
    {
      value: controlledValue,
      defaultValue,
      onChange,
      placeholder = "Select date",
      invalid: invalidProp,
      disabled = false,
      min,
      max,
      minYear,
      maxYear,
      locale = "en-GB",
      confirm = true,
      cancelLabel = "Cancel",
      applyLabel = "Apply",
      formatOptions,
      classNames,
      className,
      name,
      onBlur,
      noAnimate,
      id,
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

    const [internalValue, setInternalValue] = useState<Date | null>(
      defaultValue ?? null,
    );

    const selected = isControlled ? (controlledValue ?? null) : internalValue;
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState<Date | null>(null);

    const today = useMemo(() => startOfDay(new Date()), []);

    const [view, setView] = useState<CalendarDisplayView>(() => ({
      year: (selected ?? today).getFullYear(),
      month: (selected ?? today).getMonth(),
    }));

    const displayText = useMemo(() => {
      if (!selected) return "";

      return selected.toLocaleDateString(locale, formatOptions ?? DEFAULT_FORMAT);
    }, [selected, formatOptions, locale]);

    const commit = useCallback(
      (date: Date | null) => {
        if (!isControlled) setInternalValue(date);

        onChange?.(date);
      },
      [isControlled, onChange],
    );

    const handleSelect = useCallback(
      (day: Date) => {
        if (disabled || !isDateInRange(day, min, max)) return;

        const normalized = startOfDay(day);

        if (confirm) {
          setPending(normalized);

          return;
        }

        commit(normalized);
        setOpen(false);
      },
      [disabled, min, max, confirm, commit],
    );

    const handleApply = useCallback(() => {
      if (pending) commit(pending);

      setOpen(false);
    }, [pending, commit]);

    const handleOpenChange = useCallback(
      (next: boolean) => {
        if (disabled) return;
        setOpen(next);

        if (next) {
          setPending(selected);
          const anchor = selected ?? today;
          setView({ year: anchor.getFullYear(), month: anchor.getMonth() });
        } else {
          onBlur?.();
        }
      },
      [disabled, onBlur, selected, today],
    );

    return (
      <div
        ref={ref}
        className={cn(
          "nova-date-selector",
          invalid && "nova-date-selector--invalid",
          disabled && "nova-date-selector--disabled",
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
                "nova-date-selector__trigger",
                !selected && "nova-date-selector__trigger--placeholder",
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
                className="nova-date-selector__trigger-icon"
                aria-hidden
              />
              <span id={textId} className="nova-date-selector__trigger-text">
                {selected ? displayText : placeholder}
              </span>
            </button>
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              className={cn(
                "nova-date-selector__calendar",
                classNames?.calendar,
              )}
              {...noAnimateProps(noAnimate)}
              side="bottom"
              align="start"
              sideOffset={4}
              collisionPadding={8}
              aria-label="Date picker"
            >
              <CalendarDisplay
                view={view}
                onViewChange={setView}
                selected={confirm ? pending : selected}
                onSelect={handleSelect}
                today={today}
                min={min}
                max={max}
                minYear={minYear}
                maxYear={maxYear}
                locale={locale}
                classNames={{
                  root: classNames?.calendarBody,
                  header: classNames?.calendarHeader,
                  nav: classNames?.calendarNav,
                  title: classNames?.calendarTitle,
                  weekdays: classNames?.calendarWeekdays,
                  weekday: classNames?.calendarWeekday,
                  grid: classNames?.calendarGrid,
                  day: classNames?.calendarDay,
                }}
              />

              {confirm ? (
                <ButtonList
                  className={cn("nova-date-selector__footer", classNames?.footer)}
                  actions={[
                    { label: cancelLabel, onClick: () => setOpen(false) },
                    { label: applyLabel, onClick: handleApply, disabled: !pending },
                  ]}
                />
              ) : null}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
));
