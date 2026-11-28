import { XIcon } from "@phosphor-icons/react/ssr";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { forwardRef } from "react";
import type {
  DialogBodyProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogFooterProps,
  DialogHeaderProps,
  DialogOverlayProps,
  DialogTitleProps,
} from "../../types/dialog";
import { cn } from "../../utils/cn";
import {
  buildCloseAutoFocusHandler,
  createModalityAwareRoot,
  useDialogModality,
} from "../../utils/dialog-modality";
import { Backdrop } from "../backdrop/Backdrop";
import "./styles/dialog.css";

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const Dialog = createModalityAwareRoot("Dialog");

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogTrigger = DialogPrimitive.Trigger;

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogPortal = DialogPrimitive.Portal;

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogClose = DialogPrimitive.Close;

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogOverlay = /* @__PURE__ */ forwardRef<HTMLDivElement, DialogOverlayProps>(
  function DialogOverlay({ className, classNames, ...props }, ref) {
    return (
      <Backdrop
        ref={ref}
        className={cn("nova-dialog__overlay", classNames?.overlay, className)}
        {...props}
      />
    );
  },
);

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogContent = /* @__PURE__ */ forwardRef<HTMLDivElement, DialogContentProps>(
  function DialogContent(
    {
      className,
      classNames,
      children,
      showCloseButton = false,
      returnFocusTo,
      onCloseAutoFocus,
      ...props
    },
    ref,
  ) {
    const isModal = useDialogModality();

    return (
      <DialogPrimitive.Content
        ref={ref}
        className={cn("nova-dialog__content", classNames?.content, className)}
        onCloseAutoFocus={buildCloseAutoFocusHandler(
          returnFocusTo,
          onCloseAutoFocus,
        )}
        {...props}
        // After the spread on purpose: Radix ships no aria-modal, and a caller
        // must not be able to drop it. False modality omits it rather than lying.
        aria-modal={isModal ? true : undefined}
      >
        {children}
        {showCloseButton ? (
          <DialogPrimitive.Close
            type="button"
            className={cn("nova-dialog__close", classNames?.close)}
            aria-label="Close dialog"
          >
            <XIcon size={16} aria-hidden />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    );
  },
);

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogTitle = /* @__PURE__ */ forwardRef<HTMLHeadingElement, DialogTitleProps>(
  function DialogTitle({ className, classNames, ...props }, ref) {
    return (
      <DialogPrimitive.Title
        ref={ref}
        className={cn("nova-dialog__title", classNames?.title, className)}
        {...props}
      />
    );
  },
);

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogDescription = /* @__PURE__ */ forwardRef<
  HTMLParagraphElement,
  DialogDescriptionProps
>(function DialogDescription({ className, classNames, ...props }, ref) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn(
        "nova-dialog__description",
        classNames?.description,
        className,
      )}
      {...props}
    />
  );
});

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogHeader = /* @__PURE__ */ forwardRef<HTMLDivElement, DialogHeaderProps>(
  function DialogHeader({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-dialog__header", classNames?.header, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogBody = /* @__PURE__ */ forwardRef<HTMLDivElement, DialogBodyProps>(
  function DialogBody({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-dialog__body", classNames?.body, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

/** @deprecated Use `Modal`, which is always centred and driven by props. For a full form, send the user to a full page instead. */
export const DialogFooter = /* @__PURE__ */ forwardRef<HTMLDivElement, DialogFooterProps>(
  function DialogFooter({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-dialog__footer", classNames?.footer, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);
