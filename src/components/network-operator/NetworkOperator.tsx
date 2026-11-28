import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import type {
  NetworkOperatorOption,
  NetworkOperatorProps,
} from "../../types/network-operator";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import "./styles/network-operator.css";

const DEFAULT_OPERATORS: NetworkOperatorOption[] = [
  {
    value: "mtn",
    label: "MTN",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/9/93/New-mtn-logo.jpg",
  },
  {
    value: "vodafone",
    label: "Vodafone",
    image: "https://img.icons8.com/fluent/1200/vodafone.jpg",
  },
  {
    value: "airteltigo",
    label: "AirtelTigo",
    image:
      "https://play-lh.googleusercontent.com/j3VSwmoKigmWqKmfMh0Z8EDLVfc8g3YJDsa1U0xk1qic5XRehqR9dEJZg_SDkgVOs2HYSqyIRcxUyJA598j-BQ",
  },
];

/**
 * @deprecated Standalone network-operator picker, superseded by the searchable
 * `Combobox` (build an operator list with `options`) — see the migration guide.
 */
export const NetworkOperator = /* @__PURE__ */ forwardRef<HTMLDivElement, NetworkOperatorProps>(
  function NetworkOperator(
    {
      invalid = false,
      disabled = false,
      value,
      defaultValue,
      onChange,
      placeholder = "Select operator",
      options = DEFAULT_OPERATORS,
      classNames,
      className,
      noAnimate,
      ...props
    },
    ref,
  ) {
    const [open, setOpen] = useState(false);
    const [internalValue, setInternalValue] = useState<string | null>(defaultValue ?? null);
    const selectedValue = value !== undefined ? value : internalValue;
    const selected = options.find((o) => o.value === selectedValue) ?? null;

    const handleSelect = (optValue: string) => {
      setInternalValue(optValue);
      onChange?.(optValue);
      setOpen(false);
    };

    const handleOpenChange = (next: boolean) => {
      if (disabled) return;
      setOpen(next);
    };

    return (
      <div
        ref={ref}
        className={cn(
          "nova-network-operator",
          invalid && "nova-network-operator--invalid",
          disabled && "nova-network-operator--disabled",
          classNames?.root,
          className,
        )}
        {...props}
      >
        <Popover.Root open={open} onOpenChange={handleOpenChange}>
          <Popover.Trigger asChild>
            <button
              type="button"
              disabled={disabled}
              className={cn(
                "nova-network-operator__trigger",
                classNames?.trigger,
              )}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-invalid={invalid || undefined}
            >
              {selected ? (
                <>
                  {selected.image ? (
                    <img
                      src={selected.image}
                      alt=""
                      className={cn(
                        "nova-network-operator__image",
                        classNames?.image,
                      )}
                    />
                  ) : null}
                  <span className="nova-network-operator__label">
                    {selected.label}
                  </span>
                </>
              ) : (
                <span className="nova-network-operator__placeholder">
                  {placeholder}
                </span>
              )}
              <CaretDownIcon size={14} aria-hidden className="nova-network-operator__chevron" />
            </button>
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              className={cn("nova-network-operator__menu nova-float", classNames?.menu)}
              {...noAnimateProps(noAnimate)}
              side="bottom"
              align="start"
              sideOffset={4}
              role="listbox"
              onOpenAutoFocus={(e) => e.preventDefault()}
            >
              {options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selectedValue === opt.value}
                  className={cn(
                    "nova-network-operator__option",
                    selectedValue === opt.value &&
                      "nova-network-operator__option--selected",
                    classNames?.option,
                  )}
                  onClick={() => handleSelect(opt.value)}
                >
                  {opt.image ? (
                    <img
                      src={opt.image}
                      alt=""
                      className={cn(
                        "nova-network-operator__image",
                        classNames?.image,
                      )}
                    />
                  ) : null}
                  <span className="nova-network-operator__option-label">
                    {opt.label}
                  </span>
                </button>
              ))}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
);
