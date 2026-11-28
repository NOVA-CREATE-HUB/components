import * as PopoverPrimitive from "@radix-ui/react-popover";
import { forwardRef } from "react";
import type { PopoverContentProps } from "../../types/popover";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import "./styles/popover.css";

export const Popover = PopoverPrimitive.Root;

export const PopoverTrigger = PopoverPrimitive.Trigger;

export const PopoverPortal = PopoverPrimitive.Portal;

export const PopoverAnchor = PopoverPrimitive.Anchor;

export const PopoverClose = PopoverPrimitive.Close;

export const PopoverContent = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  PopoverContentProps
>(function PopoverContent(
  { className, classNames, noAnimate, children, ...props },
  ref,
) {
  return (
    <PopoverPrimitive.Content
      ref={ref}
      className={cn("nova-popover nova-float", classNames?.content, className)}
      {...noAnimateProps(noAnimate)}
      {...props}
    >
      {children}
    </PopoverPrimitive.Content>
  );
});
