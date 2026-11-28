import type { HTMLAttributes, ReactNode } from "react";
import type * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ButtonVariant } from "./button";

export type PopupSize = "default" | "max";

export interface PopupContentClassNames {
  overlay?: string;
  content?: string;
  close?: string;
}

/** Popover placement props from before the popup was always centred. All ignored. */
export interface PopupDeprecatedPlacement {
  /** @deprecated The popup is always centred. Ignored. */
  side?: "top" | "right" | "bottom" | "left";
  /** @deprecated The popup is always centred. Ignored. */
  align?: "start" | "center" | "end";
  /** @deprecated The popup is always centred. Ignored. */
  sideOffset?: number;
  /** @deprecated The popup is always centred. Ignored. */
  alignOffset?: number;
  /** @deprecated The popup is always centred. Ignored. */
  collisionPadding?: number | Partial<Record<"top" | "right" | "bottom" | "left", number>>;
  /** @deprecated The popup is always centred. Ignored. */
  avoidCollisions?: boolean;
  /** @deprecated The popup is always centred. Ignored. */
  sticky?: "partial" | "always";
  /** @deprecated The popup is always centred. Ignored. */
  hideWhenDetached?: boolean;
  /** @deprecated The popup is always centred. Ignored. */
  arrowPadding?: number;
  /** @deprecated The popup is always centred. Ignored. */
  collisionBoundary?: unknown;
}

/** The surface of the compound API. Prefer the props on `Popup`. */
export interface PopupContentProps
  extends DialogPrimitive.DialogContentProps,
    PopupDeprecatedPlacement {
  classNames?: PopupContentClassNames;
  showCloseButton?: boolean;
  size?: PopupSize;
}

export interface PopupClassNames extends PopupContentClassNames {
  header?: string;
  title?: string;
  description?: string;
  body?: string;
  footer?: string;
}

/**
 * A popup: centred over the page on a dimmed backdrop, never anchored to
 * anything. Give it a `title` and the rest is props.
 */
export interface PopupProps extends PopupDeprecatedPlacement {
  /** Max fills the available viewport with a fixed gutter and scrolling body. */
  size?: PopupSize;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the popup opens or closes, by any route. */
  onOpenChange?: (open: boolean) => void;
  /** The element that opens it. Optional: open it from state with `open` instead. */
  trigger?: ReactNode;
  /** The heading. Setting it is what selects this props API. */
  title?: ReactNode;
  /** Supporting line under the title. */
  description?: ReactNode;
  /** Controls alongside the title, before the close button. */
  headerActions?: ReactNode;
  /** Interactive content below the heading and description. */
  headerContent?: ReactNode;
  /** The body: a form, a field, anything. Omit for a message-only popup. */
  children?: ReactNode;
  /** Semantic buttons, filling the footer row equally: one fills it, three take a third each. */
  actions?: PopupAction[];
  /** The circled X in the corner. Defaults to `true`. */
  showCloseButton?: boolean;
  /** @deprecated Every popup is modal. Ignored. */
  modal?: boolean;
  /** Names the popup when it has no `title`. */
  "aria-label"?: string;
  classNames?: PopupClassNames;
  className?: string;
}

export interface PopupHeaderClassNames {
  header?: string;
}

export interface PopupHeaderProps extends HTMLAttributes<HTMLDivElement> {
  classNames?: PopupHeaderClassNames;
}

export interface PopupTitleClassNames {
  title?: string;
}

export interface PopupTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  classNames?: PopupTitleClassNames;
}

export interface PopupDescriptionClassNames {
  description?: string;
}

export interface PopupDescriptionProps
  extends HTMLAttributes<HTMLParagraphElement> {
  classNames?: PopupDescriptionClassNames;
}

export interface PopupBodyClassNames {
  body?: string;
}

export interface PopupBodyProps extends HTMLAttributes<HTMLDivElement> {
  classNames?: PopupBodyClassNames;
}

export interface PopupFooterClassNames {
  footer?: string;
}

/**
 * One action button. The popup picks the styling from `variant`, so you pass
 * a name and what it does, never your own button: a destructive confirmation
 * is `{ label: "Delete", variant: "primary-destructive", onClick }`.
 */
export interface PopupAction {
  label: ReactNode;
  /** Button style. Defaults to `"primary"`; use `"outline"` for a cancel. */
  variant?: ButtonVariant;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Close the popup after `onClick` (default true). Set `false` to keep it open. */
  closes?: boolean;
}

export interface PopupFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Semantic buttons, rendered in order and sharing the row equally. */
  actions?: PopupAction[];
  /** @deprecated The footer is always one row of equal-width buttons. Ignored. */
  layout?: "row";
  classNames?: PopupFooterClassNames;
}
