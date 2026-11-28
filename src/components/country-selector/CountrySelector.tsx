import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useMemo, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import type { CountrySelectorProps } from "../../types/country-selector";
import { cn } from "../../utils/cn";
import { isInsideDialog } from "../../utils/dialog-modality";
import { noAnimateProps } from "../../utils/noAnimate";
import { countries, getFlagEmoji } from "../../utils/countries";
import "../input/styles/input-tokens.css";
import "./styles/country-selector.css";

/**
 * @deprecated Standalone country/dial-code picker, superseded by the searchable
 * `Combobox` (build a country list with `options`) for general country selection,
 * or `PhoneNumberInput`'s own built-in country picker for phone-number use cases —
 * see the [migration guide](/docs/migration-v2). Kept exported and fully working;
 * it receives no further features or design updates.
 */
export const CountrySelector = /* @__PURE__ */ forwardRef<HTMLDivElement, CountrySelectorProps>(
  function CountrySelector(
    {
      invalid = false,
      disabled = false,
      value,
      defaultValue = "GH",
      onChange,
      placeholder = "Select country",
      classNames,
      className,
      noAnimate,
      ...props
    },
    ref,
  ) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [internalValue, setInternalValue] = useState(defaultValue);
    const [modal, setModal] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const selectedCode = value !== undefined ? value : internalValue;

    const selectedCountry = useMemo(
      () => countries.find((c) => c.code === selectedCode) ?? null,
      [selectedCode],
    );

    const filtered = useMemo(() => {
      if (!search) return countries;
      const q = search.toLowerCase();

      return countries.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q),
      );
    }, [search]);

    const handleSelect = (code: string) => {
      setInternalValue(code);
      onChange?.(code);
      setOpen(false);
      setSearch("");
    };

    const handleOpenChange = (next: boolean) => {
      if (disabled) return;

      if (next) setModal(isInsideDialog(triggerRef.current));
      setOpen(next);

      if (!next) setSearch("");
    };

    return (
      <div
        ref={ref}
        className={cn(
          "nova-country-selector",
          invalid && "nova-country-selector--invalid",
          disabled && "nova-country-selector--disabled",
          classNames?.root,
          className,
        )}
        {...props}
      >
        <Popover.Root open={open} modal={modal} onOpenChange={handleOpenChange}>
          <Popover.Trigger asChild>
            <button
              ref={triggerRef}
              type="button"
              disabled={disabled}
              className={cn("nova-country-selector__trigger", classNames?.trigger)}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-invalid={invalid || undefined}
            >
              {selectedCountry ? (
                <>
                  <span className={cn("nova-country-selector__flag", classNames?.flag)}>
                    {getFlagEmoji(selectedCountry.code)}
                  </span>
                  <span className={cn("nova-country-selector__name", classNames?.name)}>
                    {selectedCountry.name}
                  </span>
                </>
              ) : (
                <span className="nova-country-selector__placeholder">{placeholder}</span>
              )}
              <CaretDownIcon size={14} aria-hidden className="nova-country-selector__chevron" />
            </button>
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content
              className={cn("nova-country-selector__menu nova-float", classNames?.menu)}
              {...noAnimateProps(noAnimate)}
              side="bottom"
              align="start"
              sideOffset={4}
              role="listbox"
              onOpenAutoFocus={(e) => e.preventDefault()}
            >
              <div className="nova-country-selector__search">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search country..."
                  className={cn("nova-country-selector__search-input", classNames?.search)}
                  autoFocus
                />
              </div>
              <div className="nova-country-selector__list">
                {filtered.map((country) => (
                  <button
                    key={country.code}
                    type="button"
                    role="option"
                    aria-selected={selectedCode === country.code}
                    className={cn(
                      "nova-country-selector__option",
                      selectedCode === country.code && "nova-country-selector__option--selected",
                      classNames?.option,
                    )}
                    onClick={() => handleSelect(country.code)}
                  >
                    <span className="nova-country-selector__option-flag">
                      {getFlagEmoji(country.code)}
                    </span>
                    <span className="nova-country-selector__option-name">{country.name}</span>
                  </button>
                ))}
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
);
