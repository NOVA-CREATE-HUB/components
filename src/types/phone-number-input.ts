import type { HTMLAttributes } from "react";

export interface PhoneNumberInputClassNames {
  root?: string;
  prefix?: string;
  input?: string;
  dropdown?: string;
}

/** The parts behind the E.164 value, passed as `onChange`'s second argument. */
export interface PhoneNumberChangeDetails {
  /** ISO 3166 country code of the selected country, for example "GH". */
  countryCode: string;
  /** Dial code with the plus, for example "+233". */
  dialCode: string;
  /** Digits after the dial code, for example "241234567". */
  nationalNumber: string;
  /** The full number in E.164, the same string as the first argument. */
  e164: string;
}

export interface PhoneNumberInputProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "value" | "defaultValue"> {
  invalid?: boolean;
  disabled?: boolean;
  classNames?: PhoneNumberInputClassNames;
  value?: string;
  /** Called with the E.164 string, then its parts (country, dial code, national number). */
  onChange?: (value: string, details: PhoneNumberChangeDetails) => void;
  /** ISO country selected when no value says otherwise. Defaults to "GH" (Ghana). */
  defaultCountry?: string;
  name?: string;
  /**
   * Hint shown in the empty number box. Defaults to an example number of the
   * selected country ("23 123 4567" for Ghana), so it changes with the country.
   * Pass "" for none.
   */
  placeholder?: string;
  /** Opens and closes the country list without the enter and exit motion. */
  noAnimate?: boolean;
}
