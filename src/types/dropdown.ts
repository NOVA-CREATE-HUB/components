import type { AriaAttributes, FocusEventHandler, ReactNode } from "react";
import type { AccessibleName } from "./accessible-name";

export interface DropdownOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface DropdownClassNames {
  root?: string;
  trigger?: string;
  icon?: string;
  menu?: string;
  option?: string;
}

interface DropdownBaseProps {
  value: string | null;
  onValueChange: (value: string | null) => void;
  options: DropdownOption[];
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
  formatOption?: (option: DropdownOption | null, state: "selected" | "idle" | "empty") => ReactNode;
  classNames?: DropdownClassNames;
  className?: string;
  /** Opens and closes the menu without the enter and exit motion. */
  noAnimate?: boolean;
  /**
   * Native form field name for form submission and table filter reset.
   */
  name?: string;
  required?: boolean;
  form?: string;
}

/**
 * Field supplies the visible label; standalone controls supply an ARIA name.
 */
export type DropdownProps = DropdownBaseProps &
  (AccessibleName | { "aria-label"?: never; "aria-labelledby"?: never });
