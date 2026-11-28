import * as DialogPrimitive from "@radix-ui/react-dialog";
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import { cn } from "../../utils/cn";
import "./styles/backdrop.css";

/**
 * The dimmed, blurred layer behind every modal surface. Internal: Modal, Popup,
 * Dialog and Sheet render it for you, and it is not exported from the package.
 */
export const Backdrop = /* @__PURE__ */ forwardRef<
  ElementRef<typeof DialogPrimitive.Overlay>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(function Backdrop({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      className={cn("nova-backdrop", className)}
      {...props}
    />
  );
});
