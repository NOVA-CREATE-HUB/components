import { forwardRef } from "react";
import { markFieldControl } from "../field/field-control-target";
import { useFieldControlProps } from "../field/useFieldControlProps";
import type { InputProps } from "../../types/input";
import { cn } from "../../utils/cn";
import "./styles/input-tokens.css";
import "./styles/input.css";

export const Input = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, leadingIcon, trailingIcon, classNames, className, disabled, "aria-invalid": ariaInvalid, "aria-describedby": ariaDescribedBy, ...props },
  ref,
) {
  const field = useFieldControlProps({ id: props.id, invalid, ariaInvalid, ariaDescribedBy });

  const input = (
    <input
      ref={ref}
      disabled={disabled}
      aria-invalid={field.ariaInvalid}
      aria-describedby={field.describedBy}
      className={cn(
        "nova-input",
        field.isInvalid && "nova-input--invalid",
        disabled && "nova-input--disabled",
        classNames?.root,
        className,
      )}
      {...props}
    />
  );

  if (!leadingIcon && !trailingIcon) return input;

  return (
    <div className={cn("nova-input-group", classNames?.group)}>
      {leadingIcon ? (
        <span
          className={cn("nova-input__icon", classNames?.leadingIcon)}
          aria-hidden="true"
        >
          {leadingIcon}
        </span>
      ) : null}
      {input}
      {trailingIcon ? (
        <span className={cn("nova-input__icon nova-input__icon--trailing", classNames?.trailingIcon)}>
          {trailingIcon}
        </span>
      ) : null}
    </div>
  );
}));
