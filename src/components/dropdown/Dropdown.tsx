import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import * as Select from "@radix-ui/react-select";
import type { DropdownProps } from "../../types/dropdown";
import { noAnimateProps } from "../../utils/noAnimate";
import { cn } from "../../utils/cn";
import { inertOthers } from "../../utils/inertOthers";
import { FieldContext } from "../field/FieldContext";
import "../input/styles/input-tokens.css";
import "./styles/dropdown.css";
import { forwardRef, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { markFieldControl } from "../field/field-control-target";
import { useTableFilterReset } from "../../hooks/useTableFilterReset";

const EMPTY_VALUE = "__nova_dropdown_none__";

export const Dropdown = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLButtonElement, DropdownProps>(function Dropdown({
  value,
  onValueChange,
  options,
  placeholder = "Select...",
  clearable = false,
  disabled = false,
  invalid,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  onBlur,
  onFocus,
  formatOption,
  classNames,
  className,
  name,
  required,
  form,
  noAnimate,
}, ref) {
  const rootRef = useRef<HTMLDivElement>(null);
  const field = useContext(FieldContext);
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const resolvedInvalid = ariaInvalid ?? ((invalid ?? field?.invalid) || undefined);
  const isInvalid = resolvedInvalid !== undefined && resolvedInvalid !== false && resolvedInvalid !== "false";

  const describedBy = useMemo(() => {
    const sources = [
      ariaDescribedBy,
      field?.hasDescription ? field.descriptionId : undefined,
      field?.hasError ? field.errorId : undefined,
    ];

    return [...new Set(sources.flatMap((source) => source ? source.split(/\s+/) : []))].join(" ") || undefined;
  }, [ariaDescribedBy, field]);

  useLayoutEffect(() => {
    if (open && content?.isConnected) return inertOthers(content);
  }, [open, content]);

  // Controlled filters reset through their owning table.
  const handleFilterReset = useCallback(() => onValueChange(null), [
    onValueChange,
  ]);

  useTableFilterReset(rootRef, handleFilterReset, Boolean(name));

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const isPlaceholder = !selectedOption;

  const handleValueChange = useCallback((nextValue: string) => {
    onValueChange(nextValue === EMPTY_VALUE ? null : nextValue);
  }, [onValueChange]);

  const handlePointerDownOutside = useCallback((event: Event) => event.stopPropagation(), []);

  const valueDisplay = useMemo(
    () =>
      formatOption?.(
        selectedOption ?? null,
        isPlaceholder ? "empty" : "selected",
      ) ??
      selectedOption?.label ??
      placeholder,
    [formatOption, selectedOption, placeholder, isPlaceholder],
  );

  return (
    <Select.Root
      // Submit an empty value rather than the internal clearable sentinel.
      value={value ?? ""}
      onValueChange={handleValueChange}
      onOpenChange={setOpen}
      disabled={disabled}
      name={name}
      required={required}
      form={form}
    >
      <div
        ref={rootRef}
        className={cn("nova-dropdown", classNames?.root, className)}
      >
        <Select.Trigger
          ref={ref}
          id={id ?? field?.id}
          className={cn(
            "nova-dropdown__trigger",
            isPlaceholder && "nova-dropdown__trigger--placeholder",
            isInvalid && "nova-dropdown__trigger--invalid",
            classNames?.trigger,
          )}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={describedBy}
          aria-invalid={resolvedInvalid}
          onBlur={onBlur}
          onFocus={onFocus}
        >
          <Select.Value placeholder={placeholder}>{valueDisplay}</Select.Value>
          <Select.Icon
            className={cn("nova-dropdown__trigger-icon", classNames?.icon)}
            aria-hidden="true"
          >
            <CaretDownIcon size={16} aria-hidden />
          </Select.Icon>
        </Select.Trigger>
      </div>

      <Select.Portal>
        <Select.Content
          ref={setContent}
          className={cn("nova-dropdown__menu nova-float", classNames?.menu)}
          {...noAnimateProps(noAnimate)}
          position="popper"
          sideOffset={4}
          onPointerDownOutside={handlePointerDownOutside}
        >
          <Select.Viewport>
            {clearable ? (
              <Select.Item
                value={EMPTY_VALUE}
                // Radix cannot match its empty value to the clearable sentinel.
                data-state={isPlaceholder ? "checked" : undefined}
                className={cn("nova-dropdown__option", classNames?.option)}
              >
                <Select.ItemText>{placeholder}</Select.ItemText>
              </Select.Item>
            ) : null}
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={cn("nova-dropdown__option", classNames?.option)}
              >
                <Select.ItemText>
                  {formatOption
                    ? formatOption(
                        option,
                        option.value === value ? "selected" : "idle",
                      )
                    : option.label}
                </Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}));
