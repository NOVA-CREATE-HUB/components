import type { HTMLAttributes, ReactNode } from "react";
import type * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ButtonVariant } from "./button";

/** `default` is 500px, `wide` 1024px for a table or a document check, `max` fills the viewport. */
export type ModalSize = "default" | "wide" | "max";

export interface ModalContentClassNames {
  overlay?: string;
  content?: string;
  close?: string;
}

/** Confirmation before a modal holding unsaved input closes. */
export interface ModalCloseGuard {
  /**
   * Ask before the close button, Escape, the overlay or a `guarded` action
   * closes the modal. Set it while the form holds unsaved input.
   */
  preventClose?: boolean;
  /** Defaults to "Discard changes?". */
  preventCloseTitle?: ReactNode;
  /** Defaults to "The changes you made will be lost.". */
  preventCloseDescription?: ReactNode;
  /** The button that closes the modal. Defaults to "Discard". */
  preventCloseConfirmLabel?: ReactNode;
  /** The button that returns to the form. Defaults to "Keep editing". */
  preventCloseCancelLabel?: ReactNode;
}

/** The surface of the compound API. Prefer the props on `Modal`. */
export interface ModalContentProps extends DialogPrimitive.DialogContentProps, ModalCloseGuard {
  classNames?: ModalContentClassNames;
  showCloseButton?: boolean;
  /** Accessible name for Close; defaults to "Close". */
  closeLabel?: string;
  size?: ModalSize;
  /** Every modal sits on the same blurred backdrop. "blur" makes a lock that hides the page and lifts the modal above toasts; for session interrupts only. */
  backdrop?: "dim" | "blur";
}

/** What `useModal()` returns inside a modal. */
export interface ModalControls {
  /** Closes the modal, asking first when `preventClose` is set. */
  requestClose: () => void;
}

export interface ModalClassNames extends ModalContentClassNames {
  header?: string;
  title?: string;
  description?: string;
  body?: string;
  footer?: string;
}

/**
 * A modal: centred over the page on a dimmed backdrop, never anchored to
 * anything. Give it a `title` and the rest is props.
 */
export interface ModalProps extends ModalCloseGuard {
  /** Wide is 1024px; max fills the available viewport with a fixed gutter and scrolling body. */
  size?: ModalSize;
  /** Every modal sits on the same blurred backdrop. "blur" makes a lock that hides the page and lifts the modal above toasts; for session interrupts only. */
  backdrop?: "dim" | "blur";
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the modal opens or closes, by any route. */
  onOpenChange?: (open: boolean) => void;
  /** The heading. Setting it is what selects this props API. */
  title?: ReactNode;
  /** Supporting line under the title. */
  description?: ReactNode;
  /** Controls alongside the title, before the close button. */
  headerActions?: ReactNode;
  /** Interactive content below the heading and description. */
  headerContent?: ReactNode;
  /** The body: a form, a field, anything. Omit for a message-only modal. */
  children?: ReactNode;
  /** Semantic buttons, filling the footer row equally: one fills it, three take a third each. */
  actions?: ModalAction[];
  /** The circled X in the corner. Defaults to `true`. */
  showCloseButton?: boolean;
  /** Accessible name for Close; defaults to "Close". */
  closeLabel?: string;
  /** Runs as the modal closes; call `event.preventDefault()` to skip the default focus return to the opener. */
  onCloseAutoFocus?: DialogPrimitive.DialogContentProps["onCloseAutoFocus"];
  /** Overrides the initial focus while preserving the recorded opener for focus return. */
  onOpenAutoFocus?: DialogPrimitive.DialogContentProps["onOpenAutoFocus"];
  /** Names the modal when it has no `title`. */
  "aria-label"?: string;
  classNames?: ModalClassNames;
  className?: string;
}

export interface ModalHeaderClassNames {
  header?: string;
}

export interface ModalHeaderProps extends HTMLAttributes<HTMLDivElement> {
  classNames?: ModalHeaderClassNames;
}

export interface ModalTitleClassNames {
  title?: string;
}

export interface ModalTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  classNames?: ModalTitleClassNames;
}

export interface ModalDescriptionClassNames {
  description?: string;
}

export interface ModalDescriptionProps
  extends HTMLAttributes<HTMLParagraphElement> {
  classNames?: ModalDescriptionClassNames;
}

export interface ModalBodyClassNames {
  body?: string;
}

export interface ModalBodyProps extends HTMLAttributes<HTMLDivElement> {
  classNames?: ModalBodyClassNames;
}

export interface ModalFooterClassNames {
  footer?: string;
}

/**
 * One action button. The modal picks the styling from `variant`, so you pass
 * a name and what it does, never your own button: a destructive confirmation
 * is `{ label: "Delete", variant: "primary-destructive", onClick }`.
 */
export interface ModalAction {
  label: ReactNode;
  /** Button style. Defaults to `"primary"`; use `"outline"` for a cancel. */
  variant?: ButtonVariant;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Close the modal after `onClick` (default true). Set `false` to keep it open. */
  closes?: boolean;
  /** Close through the `preventClose` confirmation, as a Cancel does. Leave it off a Save. */
  guarded?: boolean;
}

export interface ModalFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** Semantic buttons, rendered in order and sharing the row equally. */
  actions?: ModalAction[];
  classNames?: ModalFooterClassNames;
}
