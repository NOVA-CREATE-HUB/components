import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XCircleIcon } from "@phosphor-icons/react/ssr";
import { forwardRef } from "react";
import type {
  SheetBodyProps,
  SheetContentProps,
  SheetDescriptionProps,
  SheetFooterProps,
  SheetHeaderProps,
  SheetOverlayProps,
  SheetSide,
  SheetTitleProps,
} from "../../types/sheet";
import { cn } from "../../utils/cn";
import { ButtonList } from "../button-list/ButtonList";
import { Backdrop } from "../backdrop/Backdrop";
import "./styles/sheet.css";

export const Sheet = DialogPrimitive.Root;

export const SheetTrigger = DialogPrimitive.Trigger;

export const SheetPortal = DialogPrimitive.Portal;

export const SheetClose = DialogPrimitive.Close;

function getSideClassName(side: SheetSide) {
  return `nova-sheet--${side}`;
}

export const SheetOverlay = /* @__PURE__ */ forwardRef<HTMLDivElement, SheetOverlayProps>(
  function SheetOverlay({ className, classNames, ...props }, ref) {
    return (
      <Backdrop
        ref={ref}
        className={cn("nova-sheet__overlay", classNames?.overlay, className)}
        {...props}
      />
    );
  },
);

export const SheetContent = /* @__PURE__ */ forwardRef<HTMLDivElement, SheetContentProps>(
  function SheetContent(
    {
      className,
      classNames,
      children,
      showCloseButton = false,
      side = "right",
      ...props
    },
    ref,
  ) {
    return (
      <DialogPrimitive.Content
        ref={ref}
        data-side={side}
        className={cn(
          "nova-sheet",
          getSideClassName(side),
          classNames?.content,
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <DialogPrimitive.Close
            type="button"
            className={cn("nova-sheet__close", classNames?.close)}
            aria-label="Close sheet"
          >
            <XCircleIcon size={24} weight="duotone" aria-hidden />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    );
  },
);

export const SheetHeader = /* @__PURE__ */ forwardRef<HTMLElement, SheetHeaderProps>(
  function SheetHeader({ className, classNames, ...props }, ref) {
    return (
      <header
        ref={ref}
        className={cn("nova-sheet__header", classNames?.header, className)}
        {...props}
      />
    );
  },
);

export const SheetTitle = /* @__PURE__ */ forwardRef<HTMLHeadingElement, SheetTitleProps>(
  function SheetTitle({ className, classNames, ...props }, ref) {
    return (
      <DialogPrimitive.Title
        ref={ref}
        className={cn("nova-sheet__title", classNames?.title, className)}
        {...props}
      />
    );
  },
);

export const SheetDescription = /* @__PURE__ */ forwardRef<
  HTMLParagraphElement,
  SheetDescriptionProps
>(function SheetDescription({ className, classNames, ...props }, ref) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn(
        "nova-sheet__description",
        classNames?.description,
        className,
      )}
      {...props}
    />
  );
});

export const SheetBody = /* @__PURE__ */ forwardRef<HTMLDivElement, SheetBodyProps>(
  function SheetBody({ className, classNames, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-sheet__body", classNames?.body, className)}
        {...props}
      />
    );
  },
);

export const SheetFooter = /* @__PURE__ */ forwardRef<HTMLElement, SheetFooterProps>(
  function SheetFooter({ actions, children, className, classNames, ...props }, ref) {
    return (
      <footer
        ref={ref}
        className={cn("nova-sheet__footer", classNames?.footer, className)}
        {...props}
      >
        {actions ? <ButtonList divider={false} actions={actions} /> : children}
      </footer>
    );
  },
);
