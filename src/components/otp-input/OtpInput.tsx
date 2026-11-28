import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { OtpInputProps } from "../../types/otp-input";
import { markFieldControl } from "../field/field-control-target";
import { useFieldControlProps } from "../field/useFieldControlProps";
import { cn } from "../../utils/cn";
import "./styles/otp-input.css";

export const OtpInput = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLInputElement, OtpInputProps>(
  function OtpInput(
    {
      invalid,
      disabled = false,
      classNames,
      className,
      length = 6,
      value: controlledValue,
      onChange,
      onComplete,
      onBlur,
      id,
      name,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedby,
      ...props
    },
    ref,
  ) {
    const field = useFieldControlProps({ id, invalid, ariaInvalid, ariaDescribedBy: ariaDescribedby });

    const [internalValue, setInternalValue] = useState<string[]>(
      Array(length).fill(""),
    );

    const value =
      controlledValue !== undefined
        ? (controlledValue + "").padEnd(length, "").slice(0, length).split("")
        : internalValue;

    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useImperativeHandle(
      ref,
      () => {
        const input = inputRefs.current[0];

        if (!input) throw new Error("OTP input ref was read before mounting.");

        return input;
      },
      [],
    );

    const setValue = useCallback(
      (newDigits: string[]) => {
        if (controlledValue === undefined) {
          setInternalValue(newDigits);
        }

        const joined = newDigits.join("");
        onChange?.(joined);

        if (joined.length === length) {
          onComplete?.(joined);
        }
      },
      [controlledValue, onChange, onComplete, length],
    );

    const handleChange = useCallback(
      (index: number, char: string) => {
        if (disabled) return;

        if (char.length > 1) return;

        const digit = char.replace(/[^0-9a-zA-Z]/g, "").slice(0, 1);

        if (!digit && char) return;

        const newDigits = [...value];

        if (digit) {
          newDigits[index] = digit;
          setValue(newDigits);

          if (index < length - 1) {
            inputRefs.current[index + 1]?.focus();
          }
        }
      },
      [disabled, value, length, setValue],
    );

    const handleKeyDown = useCallback(
      (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (disabled) return;

        if (e.key === "Backspace") {
          e.preventDefault();
          const newDigits = [...value];

          if (newDigits[index]) {
            newDigits[index] = "";
            setValue(newDigits);
          } else if (index > 0) {
            newDigits[index - 1] = "";
            setValue(newDigits);
            inputRefs.current[index - 1]?.focus();
          }
        }

        if (e.key === "ArrowLeft" && index > 0) {
          e.preventDefault();
          inputRefs.current[index - 1]?.focus();
        }

        if (e.key === "ArrowRight" && index < length - 1) {
          e.preventDefault();
          inputRefs.current[index + 1]?.focus();
        }

        // Typing the same character that's already in the slot: React won't
        // fire onChange (DOM value equals prop value), so advance focus here.
        if (
          e.key.length === 1 &&
          /[0-9a-zA-Z]/.test(e.key) &&
          value[index] === e.key &&
          index < length - 1
        ) {
          e.preventDefault();
          inputRefs.current[index + 1]?.focus();
        }
      },
      [disabled, value, length, setValue],
    );

    const handlePaste = useCallback(
      (index: number, e: React.ClipboardEvent) => {
        e.preventDefault();

        if (disabled) return;

        const pasted = e.clipboardData
          .getData("text")
          .replace(/[^0-9a-zA-Z]/g, "")
          .slice(0, length);

        const newDigits = [...value];

        for (let i = 0; i < pasted.length; i++) {
          newDigits[i] = pasted[i];
        }

        setValue(newDigits);

        const focusIndex = Math.min(pasted.length, length - 1);
        inputRefs.current[focusIndex]?.focus();
      },
      [disabled, value, length, setValue],
    );

    const containerRef = useRef<HTMLDivElement>(null);

    const handleContainerBlur = useCallback(
      (e: React.FocusEvent<HTMLDivElement>) => {
        if (!(e.relatedTarget instanceof Node) || !containerRef.current?.contains(e.relatedTarget)) {
          if (!(e.target instanceof HTMLInputElement)) return;
          onBlur?.({ ...e, currentTarget: e.target, target: e.target });
        }
      },
      [onBlur],
    );

    const invalidBool = field.isInvalid;

    return (
      <div
        ref={containerRef}
        role="group"
        aria-invalid={invalidBool || undefined}
        aria-describedby={field.describedBy}
        className={cn(
          "nova-otp-input",
          invalidBool && "nova-otp-input--invalid",
          disabled && "nova-otp-input--disabled",
          classNames?.root,
          className,
        )}
        onBlur={handleContainerBlur}
        {...props}
      >
        {Array.from({ length }, (_, i) => (
          <input
            key={i}
            id={i === 0 ? id : undefined}
            ref={(el) => {
              inputRefs.current[i] = el;
            }}
            type="text"
            inputMode="text"
            autoComplete="one-time-code"
            name={i === 0 ? name : undefined}
            disabled={disabled}
            aria-invalid={invalidBool || undefined}
            aria-describedby={field.describedBy}
            maxLength={1}
            value={value[i] || ""}
            className={cn(
              "nova-input",
              "nova-otp-input__slot",
              invalidBool && "nova-input--invalid",
              disabled && "nova-input--disabled",
              classNames?.slot,
            )}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
    );
  },
));
