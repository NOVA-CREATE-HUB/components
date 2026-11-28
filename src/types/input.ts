import type { InputHTMLAttributes, ReactNode } from "react";

export interface InputClassNames {
  root?: string;
  /** The box around the input and its icons. Only rendered when an icon is given. */
  group?: string;
  leadingIcon?: string;
  trailingIcon?: string;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  /** Icon at the start of the field, drawn in the muted tone. */
  leadingIcon?: ReactNode;
  /** Icon or control at the end of the field, such as a password toggle or an info mark. */
  trailingIcon?: ReactNode;
  classNames?: InputClassNames;
  className?: string;
}
