import type { HTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";

export interface FieldClassNames {
  root?: string;
  label?: string;
  description?: string;
  error?: string;
  control?: string;
  optional?: string;
  required?: string;
}

export interface FieldProps extends HTMLAttributes<HTMLDivElement> {
  invalid?: boolean;
  classNames?: FieldClassNames;
  className?: string;
  children?: ReactNode;
}

export interface FieldLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** Marks the field as not required. `true` shows "(Optional)"; pass a node to say it another way. */
  optional?: boolean | ReactNode;
  /** Marks the field as required with a star after the label. */
  required?: boolean;
  classNames?: Pick<FieldClassNames, "label" | "optional" | "required">;
  className?: string;
  children?: ReactNode;
}

export interface FieldDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  classNames?: Pick<FieldClassNames, "description">;
  className?: string;
  children?: ReactNode;
}

export interface FieldErrorProps extends HTMLAttributes<HTMLParagraphElement> {
  classNames?: Pick<FieldClassNames, "error">;
  className?: string;
  children?: ReactNode;
}

export interface FieldControlProps {
  classNames?: Pick<FieldClassNames, "control">;
  className?: string;
  children?: ReactNode;
}

export interface FieldContextValue {
  id: string;
  labelId?: string;
  descriptionId: string;
  errorId: string;
  invalid: boolean;
  hasDescription: boolean;
  hasError: boolean;
  setLabelId: (value: string | undefined) => void;
  setHasDescription: (value: boolean) => void;
  setHasError: (value: boolean) => void;
}
