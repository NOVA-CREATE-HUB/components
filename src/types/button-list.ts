import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { ButtonSize, ButtonVariant } from "./button";

export interface ButtonListClassNames {
  root?: string;
  item?: string;
  button?: string;
}

export interface ButtonListAction {
  label: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Icon before the label. */
  leadingIcon?: ReactNode;
  /** Icon after the label. */
  trailingIcon?: ReactNode;
  /** Use `"submit"` for the action that submits a surrounding form. Defaults to `"button"`. */
  type?: "button" | "submit";
  /**
   * The button's style. Give any action a variant and the row orders itself:
   * dismissive actions (`outline`, `ghost`, `secondary`) first, the emphasised
   * one (`primary`, `success`, `destructive`, `primary-destructive`) last.
   * Leave every variant out and the last action is primary, the rest secondary.
   */
  variant?: ButtonVariant;
  /** Wraps the rendered button, e.g. in a dialog's close trigger. */
  wrap?: (button: ReactElement) => ReactNode;
}

export interface ButtonListProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * The buttons. Without variants the last is primary and the rest secondary;
   * with variants, dismissive actions come first and the emphasised one last.
   */
  actions: ButtonListAction[];
  /** The rule above the row. On unless turned off. */
  divider?: boolean;
  /** `"fill"` shares the row equally; `"end"` keeps content width and pushes right. Default `"fill"`. */
  align?: "fill" | "end";
  size?: ButtonSize;
  classNames?: ButtonListClassNames;
}
