import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { catalogValue } from "../../utils/catalogValue";
import * as Popover from "@radix-ui/react-popover";
import * as FlagIcons from "country-flag-icons/react/3x2";
import { forwardRef, useCallback, useMemo, useRef, useState } from "react";
import { AsYouType, getExampleNumber, validatePhoneNumberLength } from "libphonenumber-js";
import type { CountryCode } from "libphonenumber-js";
import examples from "libphonenumber-js/mobile/examples";
import type { PhoneNumberInputProps } from "../../types/phone-number-input";
import { markFieldControl } from "../field/field-control-target";
import { useFieldControlProps } from "../field/useFieldControlProps";
import { cn } from "../../utils/cn";
import { isInsideDialog } from "../../utils/dialog-modality";
import { noAnimateProps } from "../../utils/noAnimate";
import { countries } from "../../utils/countries";
import "../input/styles/input-tokens.css";
import "./styles/phone-number-input.css";

type Country = (typeof countries)[number] & { code: CountryCode };

function FlagIcon({
  code,
  label,
  className,
}: {
  code: string;
  label: string;
  className?: string;
}) {
  const Flag = catalogValue(FlagIcons, code);

  if (!Flag) return null;

  return <Flag role="img" aria-label={label} className={className} />;
}

function matchCountry(fullNumber: string): Country | null {
  if (!fullNumber) return null;

  const sorted = [...countries].sort(
    (a, b) => b.dialCode.length - a.dialCode.length,
  );

  for (const c of sorted) {
    if (fullNumber.startsWith(c.dialCode)) return c;
  }

  return null;
}

/**
 * The national significant number: the digits after the country code, with the
 * trunk prefix a person types ("0" in Ghana and the UK, "8" in Russia) taken
 * off. Where the leading digit is part of the number (Italy's "06"), it stays.
 */
function nationalNumberOf(digits: string, countryCode: CountryCode): string {
  if (!digits) return "";
  const f = new AsYouType(countryCode);
  f.input(digits);

  return f.getNationalNumber();
}

/** Drops digits from the end until the number is no longer too long for the country. */
function clampToCountry(digits: string, countryCode: CountryCode): string {
  let next = digits;

  while (next && validatePhoneNumberLength(next, countryCode) === "TOO_LONG") {
    next = next.slice(0, -1);
  }

  return next;
}

/** What the person typed or pasted, as the national number the country allows. */
function sanitize(input: string, countryCode: CountryCode): string {
  return nationalNumberOf(clampToCountry(input.replace(/\D/g, ""), countryCode), countryCode);
}

/** The national number grouped the way the country writes it, without the trunk prefix. */
function formatNationalNumber(national: string, dialCode: string): string {
  if (!national) return "";
  const formatted = new AsYouType().input(`${dialCode}${national}`);

  return formatted.startsWith(dialCode) ? formatted.slice(dialCode.length).trim() : national;
}

/**
 * A mobile number of the country, written the way the box shows it, or "" when there is none. Where the dial code
 * already holds the area code (+1876 for Jamaica), the example's own copy of it is taken off, so following the hint
 * never types it twice.
 */
function examplePlaceholder(countryCode: CountryCode, dialCode: string): string {
  const example = getExampleNumber(countryCode, examples);

  if (!example) return "";

  const area = dialCode.replace(/\D/g, "").slice(example.countryCallingCode.length);
  const local = area && example.nationalNumber.startsWith(area) ? example.nationalNumber.slice(area.length) : example.nationalNumber;

  return formatNationalNumber(local, dialCode);
}

export const PhoneNumberInput = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<
  HTMLInputElement,
  PhoneNumberInputProps
>(function PhoneNumberInput(
  {
    invalid,
    disabled = false,
    classNames,
    className,
    value: controlledValue,
    onChange,
    defaultCountry = "GH",
    name,
    placeholder,
    noAnimate,
    id,
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedBy,
    "aria-labelledby": ariaLabelledBy,
    "aria-label": ariaLabel,
    ...props
  },
  ref,
) {
  const field = useFieldControlProps({ id, invalid, ariaInvalid, ariaDescribedBy });
  const isControlled = controlledValue !== undefined;
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const prefixRef = useRef<HTMLButtonElement>(null);

  const defaultCountryObj = useMemo(
    () => countries.find((c) => c.code === defaultCountry) ?? countries[0],
    [defaultCountry],
  );

  // The selected country is kept in state in both modes: an empty value has no
  // dial code to read it from, and several countries share one (+1, +44).
  const valueCountry = isControlled ? matchCountry(controlledValue ?? "") : null;

  const [internalCountry, setInternalCountry] = useState<Country>(
    valueCountry ?? defaultCountryObj,
  );

  // A value that carries a different dial code (a reset, a loaded record) wins.
  if (valueCountry && valueCountry.dialCode !== internalCountry.dialCode) {
    setInternalCountry(valueCountry);
  }

  const [internalNational, setInternalNational] = useState("");

  const country = internalCountry;
  const countryCode = country.code;

  const national = isControlled
    ? (() => {
        if (!controlledValue) return "";

        if (controlledValue.startsWith(country.dialCode)) {
          return controlledValue.slice(country.dialCode.length).replace(/\D/g, "");
        }

        return sanitize(controlledValue, countryCode);
      })()
    : internalNational;

  const displayLocal = useMemo(
    () => formatNationalNumber(national, country.dialCode),
    [national, country.dialCode],
  );

  const countryPlaceholder = useMemo(
    () => examplePlaceholder(countryCode, country.dialCode),
    [countryCode, country.dialCode],
  );

  const filtered = useMemo(() => {
    if (!search) return countries;
    const q = search.toLowerCase();

    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q),
    );
  }, [search]);

  const emit = useCallback(
    (nextNational: string, nextCountry: Country) => {
      if (!isControlled) {
        setInternalNational(nextNational);
      }

      const e164 = nextNational ? `${nextCountry.dialCode}${nextNational}` : "";
      onChange?.(e164, {
        countryCode: nextCountry.code,
        dialCode: nextCountry.dialCode,
        nationalNumber: nextNational,
        e164,
      });
    },
    [isControlled, onChange],
  );

  const handleCountrySelect = useCallback(
    (code: string) => {
      const next = countries.find((c) => c.code === code);

      if (!next) return;

      setInternalCountry(next);
      // The number may be longer than the new country allows.
      emit(sanitize(national, next.code), next);
      setOpen(false);
      setSearch("");
      inputRef.current?.focus();
    },
    [emit, national],
  );

  const handleNumberChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      emit(sanitize(e.target.value, countryCode), country);
    },
    [emit, countryCode, country],
  );

  const handleOpenChange = (next: boolean) => {
    if (disabled) return;

    if (next) setModal(isInsideDialog(prefixRef.current));
    setOpen(next);

    if (!next) setSearch("");
  };

  return (
    <div
      data-nova-field-composite=""
      className={cn(
        "nova-phone-number-input",
        field.isInvalid && "nova-phone-number-input--invalid",
        disabled && "nova-phone-number-input--disabled",
        classNames?.root,
        className,
      )}
      aria-invalid={field.ariaInvalid}
      {...props}
    >
      <Popover.Root open={open} modal={modal} onOpenChange={handleOpenChange}>
        <Popover.Trigger asChild>
          <button
            ref={prefixRef}
            type="button"
            disabled={disabled}
            className={cn(
              "nova-phone-number-input__prefix",
              classNames?.prefix,
            )}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            <FlagIcon
              code={country.code}
              label={`${country.name} flag`}
              className="nova-phone-number-input__flag"
            />
            <span className="nova-phone-number-input__dial">
              {country.dialCode}
            </span>
            <CaretDownIcon
              size={14}
              className={cn(
                "nova-phone-number-input__chevron",
                open && "nova-phone-number-input__chevron--open",
              )}
            />
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className={cn(
              "nova-phone-number-input__dropdown nova-float",
              classNames?.dropdown,
            )}
            {...noAnimateProps(noAnimate)}
            side="bottom"
            align="start"
            sideOffset={4}
            aria-label="Select a country"
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <div className="nova-phone-number-input__search">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                aria-label="Search country"
                className="nova-phone-number-input__search-input"
                autoFocus
              />
            </div>
            <div
              role="listbox"
              aria-label="Countries"
              className="nova-phone-number-input__list"
            >
              {filtered.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  role="option"
                  aria-selected={country.code === c.code}
                  className={cn(
                    "nova-phone-number-input__option",
                    country.code === c.code &&
                      "nova-phone-number-input__option--selected",
                  )}
                  onClick={() => handleCountrySelect(c.code)}
                >
                  <FlagIcon
                    code={c.code}
                    label={`${c.name} flag`}
                    className="nova-phone-number-input__option-flag"
                  />
                  <span className="nova-phone-number-input__option-name">
                    {c.name}
                  </span>
                  <span className="nova-phone-number-input__option-dial">
                    {c.dialCode}
                  </span>
                </button>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <input
        ref={ref}
        data-nova-field-main=""
        id={id}
        type="tel"
        aria-invalid={field.ariaInvalid}
        aria-describedby={field.describedBy}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        name={name}
        disabled={disabled}
        value={displayLocal}
        onChange={handleNumberChange}
        placeholder={(placeholder ?? countryPlaceholder) || undefined}
        className={cn("nova-phone-number-input__input", classNames?.input)}
      />
    </div>
  );
}));
