import { useFieldControlProps } from "../field/useFieldControlProps";
import { markFieldControl } from "../field/field-control-target";
import { ClockIcon } from "@phosphor-icons/react/ssr";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import * as Popover from "@radix-ui/react-popover";
import type {
  TimeSelectorClassNames,
  TimeSelectorMeridiem,
  TimeSelectorProps,
  TimeValue,
} from "../../types/time-selector";
import { Button } from "../button";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { triggerNameProps } from "../../utils/triggerName";
import "../input/styles/input-tokens.css";
import "./styles/time-selector.css";

const HOURS_PER_HALF_DAY = 12;

const HOURS_PER_DAY = 24;

const MINUTES_PER_HOUR = 60;

const DIAL_POSITIONS = 12;

const DEGREES_PER_POSITION = 360 / DIAL_POSITIONS;

const DIAL_START_ANGLE = -90;

const DIAL_OUTER_RADIUS = 40;

const DIAL_INNER_RADIUS = 22;

const MINUTES_PER_DIAL_STEP = 5;

/** How long the wheel must stop moving before its resting option is committed. */
const WHEEL_SETTLE_MS = 120;

/** How long imperative scrolls suppress the settle handler for. */
const WHEEL_SUPPRESS_MS = 260;

interface WheelOption {
  value: number;
  label: string;
}

interface DialNumber {
  value: number;
  label: string;
  index: number;
  radius: number;
  /** True for the 24-hour scale's inner 00–11 ring. */
  inner?: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function clampInt(n: number, min: number, max: number): number {
  if (Number.isNaN(n)) return min;

  return Math.min(max, Math.max(min, n));
}

function toMeridiem(hours24: number): TimeSelectorMeridiem {
  return hours24 < HOURS_PER_HALF_DAY ? "AM" : "PM";
}

function to12Hour(hours24: number): number {
  const mod = hours24 % HOURS_PER_HALF_DAY;

  return mod === 0 ? HOURS_PER_HALF_DAY : mod;
}

function to24Hour(hours12: number, meridiem: TimeSelectorMeridiem): number {
  const base = hours12 % HOURS_PER_HALF_DAY;

  return meridiem === "AM" ? base : base + HOURS_PER_HALF_DAY;
}

function isSameTime(a: TimeValue | null, b: TimeValue | null): boolean {
  if (a === null || b === null) return a === b;

  return a.hours === b.hours && a.minutes === b.minutes;
}

/** Position of a dial number, as percentages of the square dial's box. */
function dialPosition(index: number, radius: number) {
  const angle = ((DIAL_START_ANGLE + index * DEGREES_PER_POSITION) * Math.PI) / 180;

  return {
    left: `${50 + radius * Math.cos(angle)}%`,
    top: `${50 + radius * Math.sin(angle)}%`,
  };
}

/* ─────────────────────────── Wheel column ─────────────────────────── */

interface TimeWheelProps {
  options: WheelOption[];
  value: number;
  onSelect: (value: number) => void;
  label: string;
  classNames?: TimeSelectorClassNames;
}

function TimeWheel({ options, value, onSelect, label, classNames }: TimeWheelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const suppressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const suppressed = useRef(false);
  const fromScroll = useRef(false);

  const activeIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value],
  );

  const scrollToIndex = useCallback((index: number, behavior: ScrollBehavior) => {
    const list = listRef.current;

    if (!list || index < 0) return;
    const item = list.children[index];

    if (!(item instanceof HTMLElement)) return;

    const listBox = list.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();

    const delta =
      itemBox.top + itemBox.height / 2 - (listBox.top + listBox.height / 2);

    if (Math.abs(delta) < 1) return;

    suppressed.current = true;
    clearTimeout(suppressTimer.current);
    suppressTimer.current = setTimeout(() => {
      suppressed.current = false;
    }, WHEEL_SUPPRESS_MS);

    list.scrollTo({ top: list.scrollTop + delta, behavior });
  }, []);

  // Keep the resting option centred when the value changes from anywhere other
  // than the user's own scrolling (mount, option click, controlled update).
  useEffect(() => {
    if (fromScroll.current) {
      fromScroll.current = false;

      return;
    }

    scrollToIndex(activeIndex, "auto");
  }, [activeIndex, scrollToIndex]);

  useEffect(
    () => () => {
      clearTimeout(settleTimer.current);
      clearTimeout(suppressTimer.current);
    },
    [],
  );

  const handleScroll = useCallback(() => {
    if (suppressed.current) return;
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const list = listRef.current;

      if (!list) return;

      const middle = list.scrollTop + list.clientHeight / 2;
      let nearest = -1;
      let nearestDistance = Number.POSITIVE_INFINITY;

      Array.from(list.children).forEach((child, index) => {
        if (!(child instanceof HTMLElement)) return;
        const distance = Math.abs(child.offsetTop + child.offsetHeight / 2 - middle);

        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = index;
        }
      });

      const option = options[nearest];

      if (option && option.value !== value) {
        fromScroll.current = true;
        onSelect(option.value);
      }
    }, WHEEL_SETTLE_MS);
  }, [onSelect, options, value]);

  return (
    <div
      ref={listRef}
      className={cn("nova-time-selector__wheel", classNames?.wheel)}
      role="listbox"
      aria-label={label}
      tabIndex={-1}
      onScroll={handleScroll}
    >
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={cn(
              "nova-time-selector__wheel-option",
              selected &&
                "nova-time-selector__wheel-option--selected",
              classNames?.wheelOption,
            )}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ──────────────────────────── Clock dial ──────────────────────────── */

interface ClockDialProps {
  numbers: DialNumber[];
  activeValue: number;
  onSelect: (value: number) => void;
  label: string;
  classNames?: TimeSelectorClassNames;
}

function ClockDial({ numbers, activeValue, onSelect, label, classNames }: ClockDialProps) {
  const active = useMemo(
    () => numbers.find((number) => number.value === activeValue),
    [numbers, activeValue],
  );

  // Two rings only happen on the 24-hour scale, which needs a roomier face.
  const isDualRing = useMemo(() => numbers.some((number) => number.inner), [numbers]);

  const handStyle = useMemo(() => {
    if (!active) return undefined;

    return {
      width: `${active.radius}%`,
      transform: `rotate(${DIAL_START_ANGLE + active.index * DEGREES_PER_POSITION}deg)`,
    };
  }, [active]);

  return (
    <div
      className={cn(
        "nova-time-selector__dial",
        isDualRing && "nova-time-selector__dial--dual",
        classNames?.dial,
      )}
      role="listbox"
      aria-label={label}
    >
      {handStyle ? (
        <span
          className={cn(
            "nova-time-selector__dial-hand",
            classNames?.dialHand,
          )}
          style={handStyle}
          aria-hidden
        />
      ) : null}

      {numbers.map((number) => {
        const selected = number.value === activeValue;

        return (
          <button
            key={number.value}
            type="button"
            role="option"
            aria-selected={selected}
            aria-label={number.label}
            style={dialPosition(number.index, number.radius)}
            className={cn(
              "nova-time-selector__dial-number",
              number.inner &&
                "nova-time-selector__dial-number--inner",
              selected &&
                "nova-time-selector__dial-number--selected",
              classNames?.dialNumber,
            )}
            onClick={() => onSelect(number.value)}
          >
            {number.label}
          </button>
        );
      })}
    </div>
  );
}

/* ─────────────────────────── TimeSelector ─────────────────────────── */

export const TimeSelector = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLDivElement, TimeSelectorProps>(
  function TimeSelector(
    {
      variant = "wheel",
      value: controlledValue,
      defaultValue,
      onChange,
      placeholder = "Select time",
      hourCycle = 24,
      timeZone = "Africa/Accra",
      minuteStep = 1,
      title = "Select time",
      cancelLabel = "Cancel",
      confirmLabel,
      formatOptions,
      invalid: invalidProp,
      disabled = false,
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

    const [internalValue, setInternalValue] = useState<TimeValue | null>(
      defaultValue ?? null,
    );

    const selected = isControlled ? (controlledValue ?? null) : internalValue;

    const [open, setOpen] = useState(false);

    const [pending, setPending] = useState<TimeValue>(
      () => selected ?? { hours: 0, minutes: 0 },
    );

    const [dialMode, setDialMode] = useState<"hour" | "minute">("hour");
    const [hourDraft, setHourDraft] = useState<string | null>(null);
    const [minuteDraft, setMinuteDraft] = useState<string | null>(null);

    const is12Hour = hourCycle === 12;
    const meridiem = toMeridiem(pending.hours);
    const displayHours = is12Hour ? to12Hour(pending.hours) : pending.hours;

    const resolvedConfirmLabel =
      confirmLabel ?? (variant === "clock" ? "Apply" : "Save");

    /* ── Trigger text ── */

    const displayText = useMemo(() => {
      if (!selected) return "";

      const options: Intl.DateTimeFormatOptions = {
        hourCycle: is12Hour ? "h12" : "h23",
        timeZone,
        ...(formatOptions ?? { hour: "2-digit", minute: "2-digit" }),
      };

      const zone = options.timeZone ?? timeZone;
      options.timeZone = zone;
      const wallTime = Date.UTC(2000, 0, 1, selected.hours, selected.minutes);
      let date = new Date(wallTime);

      const zoneClock = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      });

      // TimeValue is a wall clock, not an instant; changing zones must not shift its hours.
      for (let attempt = 0; attempt < 2; attempt++) {
        const parts = new Map(zoneClock.formatToParts(date).map(({ type, value }) => [type, Number(value)]));

        const displayed = Date.UTC(parts.get("year") ?? 2000, (parts.get("month") ?? 1) - 1,
          parts.get("day") ?? 1, parts.get("hour") ?? 0, parts.get("minute") ?? 0);

        const difference = displayed - wallTime;

        if (difference === 0) break;
        date = new Date(date.getTime() - difference);
      }

      return date.toLocaleTimeString("en-US", options);
    }, [selected, formatOptions, is12Hour, timeZone]);

    /* ── Wheel options ── */

    const hourOptions = useMemo<WheelOption[]>(() => {
      if (is12Hour) {
        return Array.from({ length: HOURS_PER_HALF_DAY }, (_, i) => {
          const hour = i + 1;

          return { value: hour, label: pad2(hour) };
        });
      }

      return Array.from({ length: HOURS_PER_DAY }, (_, hour) => ({
        value: hour,
        label: pad2(hour),
      }));
    }, [is12Hour]);

    const minuteOptions = useMemo<WheelOption[]>(() => {
      const step = clampInt(minuteStep, 1, MINUTES_PER_HOUR);
      const count = Math.ceil(MINUTES_PER_HOUR / step);

      return Array.from({ length: count }, (_, i) => {
        const minute = i * step;

        return { value: minute, label: pad2(minute) };
      });
    }, [minuteStep]);

    /* ── Dial numbers ── */

    const dialNumbers = useMemo<DialNumber[]>(() => {
      if (dialMode === "minute") {
        return Array.from({ length: DIAL_POSITIONS }, (_, index) => {
          const minute = index * MINUTES_PER_DIAL_STEP;

          return {
            value: minute,
            label: pad2(minute),
            index,
            radius: DIAL_OUTER_RADIUS,
          };
        });
      }

      if (is12Hour) {
        // 12 sits at the top, then 1 through 11 clockwise.
        return Array.from({ length: DIAL_POSITIONS }, (_, index) => {
          const hour = index === 0 ? HOURS_PER_HALF_DAY : index;

          return {
            value: hour,
            label: pad2(hour),
            index,
            radius: DIAL_OUTER_RADIUS,
          };
        });
      }

      // 24-hour: 12–23 on the outer ring, 00–11 on the inner ring.
      const outer = Array.from({ length: DIAL_POSITIONS }, (_, index) => {
        const hour = HOURS_PER_HALF_DAY + index;

        return { value: hour, label: pad2(hour), index, radius: DIAL_OUTER_RADIUS };
      });

      const inner = Array.from({ length: DIAL_POSITIONS }, (_, index) => ({
        value: index,
        label: pad2(index),
        index,
        radius: DIAL_INNER_RADIUS,
        inner: true,
      }));

      return [...outer, ...inner];
    }, [dialMode, is12Hour]);

    const dialActiveValue = dialMode === "minute" ? pending.minutes : displayHours;

    /* ── Pending edits ── */

    const setPendingHours = useCallback((hours: number) => {
      setPending((prev) => ({ ...prev, hours }));
    }, []);

    const handleWheelHour = useCallback(
      (hour: number) => {
        setPendingHours(is12Hour ? to24Hour(hour, toMeridiem(pending.hours)) : hour);
      },
      [is12Hour, pending.hours, setPendingHours],
    );

    const handleWheelMinute = useCallback((minutes: number) => {
      setPending((prev) => ({ ...prev, minutes }));
    }, []);

    const handleMeridiem = useCallback(
      (next: TimeSelectorMeridiem) => {
        setPendingHours(to24Hour(to12Hour(pending.hours), next));
      },
      [pending.hours, setPendingHours],
    );

    // The meridiem column is a wheel like the others, so it speaks in numbers:
    // 0 = AM, 1 = PM.
    const meridiemOptions = useMemo<WheelOption[]>(
      () => [
        { value: 0, label: "AM" },
        { value: 1, label: "PM" },
      ],
      [],
    );

    const handleMeridiemWheel = useCallback(
      (next: number) => {
        handleMeridiem(next === 0 ? "AM" : "PM");
      },
      [handleMeridiem],
    );

    const handleDialSelect = useCallback(
      (next: number) => {
        if (dialMode === "minute") {
          setPending((prev) => ({ ...prev, minutes: next }));

          return;
        }

        setPendingHours(is12Hour ? to24Hour(next, meridiem) : next);
        // Hours picked — move on to minutes, the way analog pickers do.
        setDialMode("minute");
      },
      [dialMode, is12Hour, meridiem, setPendingHours],
    );

    /* ── Typed hour / minute fields ── */

    const commitHourDraft = useCallback(
      (raw: string) => {
        const parsed = Number.parseInt(raw, 10);

        if (Number.isNaN(parsed)) return;

        if (is12Hour) {
          setPendingHours(to24Hour(clampInt(parsed, 1, HOURS_PER_HALF_DAY), meridiem));
        } else {
          setPendingHours(clampInt(parsed, 0, HOURS_PER_DAY - 1));
        }
      },
      [is12Hour, meridiem, setPendingHours],
    );

    const commitMinuteDraft = useCallback((raw: string) => {
      const parsed = Number.parseInt(raw, 10);

      if (Number.isNaN(parsed)) return;
      setPending((prev) => ({
        ...prev,
        minutes: clampInt(parsed, 0, MINUTES_PER_HOUR - 1),
      }));
    }, []);

    const handleHourInput = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
        setHourDraft(digits);
        commitHourDraft(digits);
      },
      [commitHourDraft],
    );

    const handleMinuteInput = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
        setMinuteDraft(digits);
        commitMinuteDraft(digits);
      },
      [commitMinuteDraft],
    );

    /* ── Open / confirm / cancel ── */

    const handleOpenChange = useCallback(
      (next: boolean) => {
        if (disabled) return;
        setOpen(next);

        if (next) {
          setPending(selected ?? { hours: 0, minutes: 0 });
          setDialMode("hour");
          setHourDraft(null);
          setMinuteDraft(null);
        } else {
          onBlur?.();
        }
      },
      [disabled, onBlur, selected],
    );

    const handleConfirm = useCallback(() => {
      if (!isControlled) setInternalValue(pending);

      if (!isSameTime(pending, selected)) onChange?.(pending);
      setOpen(false);
      onBlur?.();
    }, [isControlled, onBlur, onChange, pending, selected]);

    const handleCancel = useCallback(() => {
      setOpen(false);
      onBlur?.();
    }, [onBlur]);

    return (
      <div
        ref={ref}
        className={cn(
          "nova-time-selector",
          `nova-time-selector--${variant}`,
          invalid && "nova-time-selector--invalid",
          disabled && "nova-time-selector--disabled",
          classNames?.root,
          className,
        )}
      >
        {/* Modal, so the picker holds its own scroll lock: inside a Modal or
            Sheet the dialog's lock would otherwise swallow wheel and touch
            scrolling on the portaled wheels. */}
        <Popover.Root modal open={open} onOpenChange={handleOpenChange}>
          <Popover.Trigger asChild>
            <button
              type="button"
              disabled={disabled}
              className={cn(
                "nova-time-selector__trigger",
                !selected &&
                  "nova-time-selector__trigger--placeholder",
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
              <ClockIcon
                size={16}
                className={cn(
                  "nova-time-selector__trigger-icon",
                  classNames?.triggerIcon,
                )}
                aria-hidden
              />
              <span
                id={textId}
                className={cn(
                  "nova-time-selector__trigger-text",
                  classNames?.triggerText,
                )}
              >
                {selected ? displayText : placeholder}
              </span>
            </button>
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              className={cn(
                "nova-time-selector__panel",
                // The panel is portalled out of the root, so it carries its
                // own variant modifier.
                `nova-time-selector__panel--${variant}`,
                classNames?.panel,
              )}
              {...noAnimateProps(noAnimate)}
              side="bottom"
              align="start"
              sideOffset={4}
              aria-label="Time picker"
            >
              <div
                className={cn(
                  "nova-time-selector__title",
                  classNames?.title,
                )}
              >
                {title}
              </div>

              {variant === "wheel" ? (
                <div
                  className={cn(
                    "nova-time-selector__wheels",
                    classNames?.wheels,
                  )}
                >
                  <TimeWheel
                    options={hourOptions}
                    value={displayHours}
                    onSelect={handleWheelHour}
                    label="Hour"
                    classNames={classNames}
                  />
                  <span
                    className="nova-time-selector__separator"
                    aria-hidden
                  >
                    :
                  </span>
                  <TimeWheel
                    options={minuteOptions}
                    value={pending.minutes}
                    onSelect={handleWheelMinute}
                    label="Minute"
                    classNames={classNames}
                  />
                  {is12Hour ? (
                    <TimeWheel
                      options={meridiemOptions}
                      value={meridiem === "AM" ? 0 : 1}
                      onSelect={handleMeridiemWheel}
                      label="AM or PM"
                      classNames={classNames}
                    />
                  ) : null}
                  <span
                    className="nova-time-selector__wheel-band"
                    aria-hidden
                  />
                </div>
              ) : (
                <>
                  <div
                    className={cn(
                      "nova-time-selector__fields",
                      classNames?.fields,
                    )}
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Hour"
                      value={hourDraft ?? pad2(displayHours)}
                      onChange={handleHourInput}
                      onFocus={() => setDialMode("hour")}
                      onBlur={() => setHourDraft(null)}
                      className={cn(
                        "nova-time-selector__field",
                        dialMode === "hour" &&
                          "nova-time-selector__field--active",
                        classNames?.field,
                      )}
                    />
                    <span
                      className="nova-time-selector__separator"
                      aria-hidden
                    >
                      :
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Minute"
                      value={minuteDraft ?? pad2(pending.minutes)}
                      onChange={handleMinuteInput}
                      onFocus={() => setDialMode("minute")}
                      onBlur={() => setMinuteDraft(null)}
                      className={cn(
                        "nova-time-selector__field",
                        dialMode === "minute" &&
                          "nova-time-selector__field--active",
                        classNames?.field,
                      )}
                    />

                    {is12Hour ? (
                      <div
                        className={cn(
                          "nova-time-selector__meridiem",
                          classNames?.meridiem,
                        )}
                        role="radiogroup"
                        aria-label="AM or PM"
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={meridiem === "AM"}
                          onClick={() => handleMeridiem("AM")}
                          className={cn(
                            "nova-time-selector__meridiem-option",
                            meridiem === "AM" &&
                              "nova-time-selector__meridiem-option--selected",
                            classNames?.meridiemOption,
                          )}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={meridiem === "PM"}
                          onClick={() => handleMeridiem("PM")}
                          className={cn(
                            "nova-time-selector__meridiem-option",
                            meridiem === "PM" &&
                              "nova-time-selector__meridiem-option--selected",
                            classNames?.meridiemOption,
                          )}
                        >
                          PM
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <ClockDial
                    numbers={dialNumbers}
                    activeValue={dialActiveValue}
                    onSelect={handleDialSelect}
                    label={dialMode === "minute" ? "Select minute" : "Select hour"}
                    classNames={classNames}
                  />
                </>
              )}

              <div
                className={cn(
                  "nova-time-selector__footer",
                  classNames?.footer,
                )}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(classNames?.cancelButton)}
                  onClick={handleCancel}
                >
                  {cancelLabel}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className={cn(classNames?.confirmButton)}
                  onClick={handleConfirm}
                >
                  {resolvedConfirmLabel}
                </Button>
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
));
