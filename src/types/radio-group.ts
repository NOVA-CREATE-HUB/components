import type { AriaAttributes, ReactNode } from "react";

export type RadioGroupVariant = "default" | "card";

export interface RadioGroupClassNames {
  root?: string;
}

export interface RadioClassNames {
  root?: string;
  control?: string;
  indicator?: string;
  content?: string;
  label?: string;
  description?: string;
}

export interface RadioGroupProps {
  id?: string;
  invalid?: boolean;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  orientation?: "horizontal" | "vertical";
  variant?: RadioGroupVariant;
  /** Names the group for assistive tech when no visible label is wired up. */
  "aria-label"?: string;
  /** Id of the element that names the group, usually its visible title. */
  "aria-labelledby"?: string;
  classNames?: RadioGroupClassNames;
  className?: string;
  children: ReactNode;
}

export interface RadioProps {
  value: string;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  classNames?: RadioClassNames;
  className?: string;
}
