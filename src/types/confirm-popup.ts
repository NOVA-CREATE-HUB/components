import type { ReactNode } from "react";
import type { ModalAction } from "./modal";

export interface ConfirmPopupClassNames {
  overlay?: string;
  content?: string;
  header?: string;
  title?: string;
  description?: string;
  body?: string;
  footer?: string;
  close?: string;
}

/**
 * The props API: a centred confirmation over the page, with a dimmed and
 * blurred backdrop. Everything is a prop; there is nothing to compose.
 *
 * ```tsx
 * <ConfirmPopup
 *   trigger={<Button variant="destructive">Delete</Button>}
 *   title="Delete Ama Serwaa?"
 *   description="This removes the account and cannot be undone."
 *   destructive
 *   confirmLabel="Delete user"
 *   onConfirm={deleteUser}
 * />
 * ```
 */
export interface ConfirmPopupProps<TResult = void> {
  /** The question or statement. Required: it also names the dialog. */
  title: ReactNode;
  /** Supporting sentence under the title. */
  description?: ReactNode;
  /** Optional body between the description and the buttons, such as a reason field. */
  children?: ReactNode;
  /** The element that opens the popup (rendered as given, no wrapper). Omit it to control `open` yourself. */
  trigger?: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the popup opens or closes, by any route. */
  onOpenChange?: (open: boolean) => void;
  /** Makes the confirm button the destructive style. */
  destructive?: boolean;
  /** Confirm button text. Defaults to "Confirm". */
  confirmLabel?: ReactNode;
  /** Cancel button text. Defaults to "Cancel". Pass `null` for a popup with a single button. */
  cancelLabel?: ReactNode | null;
  /**
   * Runs when the confirm button is pressed. The popup closes afterwards; if
   * this returns a promise the button shows a loading state until it settles,
   * and the popup stays open if it rejects.
   */
  onConfirm?: () => void | Promise<TResult>;
  /** Runs when the cancel button is pressed. */
  onCancel?: () => void;
  /** Disables the confirm button, e.g. until a required field is filled. */
  confirmDisabled?: boolean;
  /** Replaces the confirm and cancel buttons with your own list of semantic actions. */
  actions?: ModalAction[];
  /** Show the close (x) button in the corner. Defaults to `true`. */
  showCloseButton?: boolean;
  classNames?: ConfirmPopupClassNames;
  className?: string;
}
