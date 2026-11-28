import { CheckIcon, MinusIcon } from "@phosphor-icons/react/ssr";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { useId } from "react";
import { markFieldControl } from "../field/field-control-target";
import type { CheckboxProps } from "../../types/checkbox";
import { cn } from "../../utils/cn";
import "./styles/checkbox.css";

export const Checkbox = /* @__PURE__ */ markFieldControl(function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  disabled = false,
  required,
  name,
  value,
  id: idProp,
  "aria-label": ariaLabel,
  classNames,
  className,
}: CheckboxProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const Wrapper = label ? "label" : "span";
  // A mixed box (some of a group chosen) draws a dash, never the tick of a full choice.
  const Mark = checked === "indeterminate" ? MinusIcon : CheckIcon;

  return (
    <Wrapper
      className={cn(
        "nova-checkbox",
        disabled && "nova-checkbox--disabled",
        classNames?.root,
        className,
      )}
    >
      <CheckboxPrimitive.Root
        id={id}
        className={cn("nova-checkbox__control", classNames?.control)}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        required={required}
        name={name}
        value={value}
        aria-label={!label ? ariaLabel : undefined}
      >
        <CheckboxPrimitive.Indicator
          className={cn("nova-checkbox__indicator", classNames?.indicator)}
        >
          <Mark
            className={cn("nova-checkbox__icon", classNames?.icon)}
            size={14}
            aria-hidden weight="bold"
          />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label ? (
        <span className={cn("nova-checkbox__label", classNames?.label)}>
          {label}
        </span>
      ) : null}
    </Wrapper>
  );
});
