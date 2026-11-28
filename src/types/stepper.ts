import type {
  HTMLAttributes,
  LiHTMLAttributes,
  OlHTMLAttributes,
  ReactNode,
} from "react";

export type StepState = "complete" | "active" | "upcoming";

export interface StepperClassNames {
  root?: string;
}

/**
 * - `"default"`: numbered circles that turn into a check, joined by a solid line.
 * - `"workflow"`: for processes a record moves through (an appeal, an
 *   application, an approval). Each step is an icon marker on a dashed line
 *   with a title and a brief subtext under it; a completed step fills in the
 *   secondary colour and its subtext reads "Done".
 */
export type StepperVariant = "default" | "workflow";

/** Marker diameter: `sm` 32px, `md` 40px, `lg` 46px. Unset keeps each variant's own size. */
export type StepperSize = "sm" | "md" | "lg";

export interface StepperProps extends Omit<
  OlHTMLAttributes<HTMLOListElement>,
  "className"
> {
  value: number;
  /** Look of the stepper. Defaults to `"default"`. */
  variant?: StepperVariant;
  /** How big the markers and their text are. */
  size?: StepperSize;
  /** The lines joining the markers. Turn off for a row of separate steps. Default true. */
  connectors?: boolean;
  clickable?: boolean;
  onValueChange?: (value: number) => void;
  /** `workflow` only: subtext of a completed step. Absent by default: the filled marker already says it. */
  doneLabel?: ReactNode;
  classNames?: StepperClassNames;
  className?: string;
  children: ReactNode;
}

export interface StepClassNames {
  root?: string;
  button?: string;
  marker?: string;
  number?: string;
  check?: string;
  connector?: string;
  description?: string;
}

export interface StepInternalProps {
  __isLast?: boolean;
}

export interface StepProps
  extends Omit<LiHTMLAttributes<HTMLLIElement>, "className">,
    StepInternalProps {
  value: number;
  disabled?: boolean;
  /** `workflow` only: icon shown in the marker in place of the number. */
  icon?: ReactNode;
  /** Brief subtext under the label. In `workflow` it is dropped once the step is complete, unless a `doneLabel` is given. */
  description?: ReactNode;
  /** `workflow` only: replaces the stepper's `doneLabel` for this step. */
  doneLabel?: ReactNode;
  classNames?: StepClassNames;
  className?: string;
  children?: ReactNode;
}

export interface StepLabelClassNames {
  root?: string;
}

export interface StepLabelProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "className"> {
  classNames?: StepLabelClassNames;
  className?: string;
  children?: ReactNode;
}

export interface StepperContextValue {
  value: number;
  variant: StepperVariant;
  connectors: boolean;
  doneLabel: ReactNode;
  clickable: boolean;
  onValueChange?: (value: number) => void;
}
