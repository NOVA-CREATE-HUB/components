import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import type { RadioGroupProps } from "../../types/radio-group";
import { markFieldControl } from "../field/field-control-target";
import { useFieldControlProps } from "../field/useFieldControlProps";
import { cn } from "../../utils/cn";
import { RadioGroupProvider } from "./RadioGroupContext";
import "./styles/radio-group.css";

export const RadioGroup = /* @__PURE__ */ markFieldControl(function RadioGroup({
  id,
  invalid,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
  required,
  orientation = "vertical",
  variant = "default",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  classNames,
  className,
  children,
}: RadioGroupProps) {
  const field = useFieldControlProps({ id, invalid, ariaInvalid, ariaDescribedBy });

  return (
    <RadioGroupProvider variant={variant}>
      <RadioGroupPrimitive.Root
        id={id}
        className={cn(
          "nova-radio-group",
          variant === "card" && "nova-radio-group--card",
          disabled && "nova-radio-group--disabled",
          classNames?.root,
          className,
        )}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        name={name}
        disabled={disabled}
        required={required}
        orientation={orientation}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : field.labelId)}
        aria-invalid={field.ariaInvalid}
        aria-describedby={field.describedBy}
      >
        {children}
      </RadioGroupPrimitive.Root>
    </RadioGroupProvider>
  );
});
