import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XCircleIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import type {
  PopupBodyProps,
  PopupContentProps,
  PopupDescriptionProps,
  PopupFooterProps,
  PopupHeaderProps,
  PopupProps,
  PopupTitleProps,
} from "../../types/popup";
import { cn } from "../../utils/cn";
import { ButtonList } from "../button-list/ButtonList";
import { Backdrop } from "../backdrop/Backdrop";
import "./styles/popup.css";

const PLACEMENT_PROPS = [
  "side",
  "align",
  "sideOffset",
  "alignOffset",
  "collisionPadding",
  "avoidCollisions",
  "sticky",
  "hideWhenDetached",
  "arrowPadding",
  "collisionBoundary",
] as const;

/** Drops the popover placement props that no longer mean anything, so they never reach the DOM. */
function withoutPlacement<T extends object>(props: T): T {
  const rest = { ...props };

  for (const key of PLACEMENT_PROPS) {
    if (key in rest) {
      // SAFETY: the in check establishes that this placement key belongs to the copied props.
      delete rest[key as keyof T];
    }
  }

  return rest;
}

/**
 * A popup: centred over the page on a dimmed backdrop, never anchored to
 * anything. With a `title` it is driven by props alone; without one it is the
 * root of the compound parts (`PopupContent`, `PopupHeader`, ...), which are
 * deprecated in favour of the props.
 */
export function Popup({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title,
  description,
  headerActions,
  headerContent,
  children,
  actions,
  showCloseButton = true,
  size = "default",
  classNames,
  className,
  "aria-label": ariaLabel,
  modal: _modal,
  ...placement
}: PopupProps) {
  void placement;

  // Without a title it is the compound root: its children are the trigger and the content.
  if (title === undefined) {
    return (
      <DialogPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
        {children}
      </DialogPrimitive.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <PopupContent
        aria-label={ariaLabel}
        // An explicit name beats the title's own label.
        {...(ariaLabel ? { "aria-labelledby": undefined } : {})}
        // No description: tell Radix not to expect one.
        {...(description ? {} : { "aria-describedby": undefined })}
        showCloseButton={showCloseButton}
        size={size}
        className={className}
        classNames={classNames}
      >
        <PopupHeader classNames={{ header: classNames?.header }}>
          <PopupTitle classNames={{ title: classNames?.title }}>{title}</PopupTitle>
          {headerActions ? <div className="nova-popup__header-actions">{headerActions}</div> : null}
          {description ? (
            <PopupDescription classNames={{ description: classNames?.description }}>
              {description}
            </PopupDescription>
          ) : null}
          {headerContent}
        </PopupHeader>
        {children ? <PopupBody classNames={{ body: classNames?.body }}>{children}</PopupBody> : null}
        {actions && actions.length > 0 ? (
          <PopupFooter actions={actions} classNames={{ footer: classNames?.footer }} />
        ) : null}
      </PopupContent>
    </DialogPrimitive.Root>
  );
}

export const PopupTrigger = DialogPrimitive.Trigger;

export const PopupPortal = DialogPrimitive.Portal;

export const PopupClose = DialogPrimitive.Close;

/** @deprecated The popup is always centred, so there is nothing to anchor to. Renders its children, if any. */
export const PopupAnchor = /* @__PURE__ */ forwardRef<
  ElementRef<"span">,
  ComponentPropsWithoutRef<"span"> & { virtualRef?: unknown; asChild?: boolean }
>(function PopupAnchor({ children }, _ref) {
  return <>{children}</>;
});

/** The compound surface. Prefer the props on `Popup`. */
export const PopupContent = /* @__PURE__ */ forwardRef<HTMLDivElement, PopupContentProps>(
  function PopupContent(
    {
      className,
      classNames,
      children,
      showCloseButton = false,
      size = "default",
      onOpenAutoFocus,
      onCloseAutoFocus,
      ...props
    },
    ref,
  ) {
    // A popup opened from state has no trigger for focus to go back to, so
    // remember whatever had focus when it opened and return to that.
    const opener = useRef<HTMLElement | null>(null);

    return (
      <DialogPrimitive.Portal>
        <Backdrop
          className={cn("nova-popup__overlay", classNames?.overlay)}
        />
        <DialogPrimitive.Content
          ref={ref}
          className={cn("nova-popup", size === "max" && "nova-popup--max", classNames?.content, className)}
          onOpenAutoFocus={(event) => {
            opener.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
            onOpenAutoFocus?.(event);
          }}
          onCloseAutoFocus={(event) => {
            onCloseAutoFocus?.(event);

            if (!event.defaultPrevented && opener.current?.isConnected) {
              event.preventDefault();
              opener.current.focus();
            }
          }}
          {...withoutPlacement(props)}
          aria-modal="true"
        >
          {children}
          {showCloseButton ? (
            <DialogPrimitive.Close
              type="button"
              className={cn("nova-popup__close", classNames?.close)}
              aria-label="Close"
            >
              <XCircleIcon size={24} aria-hidden />
            </DialogPrimitive.Close>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    );
  },
);

export const PopupHeader = /* @__PURE__ */ forwardRef<HTMLDivElement, PopupHeaderProps>(
  function PopupHeader({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-popup__header", classNames?.header, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

export const PopupTitle = /* @__PURE__ */ forwardRef<HTMLHeadingElement, PopupTitleProps>(
  function PopupTitle({ className, classNames, ...props }, ref) {
    return (
      <DialogPrimitive.Title asChild>
        <h3
          ref={ref}
          className={cn("nova-popup__title", classNames?.title, className)}
          {...props}
        />
      </DialogPrimitive.Title>
    );
  },
);

export const PopupDescription = /* @__PURE__ */ forwardRef<
  HTMLParagraphElement,
  PopupDescriptionProps
>(function PopupDescription({ className, classNames, ...props }, ref) {
  return (
    <DialogPrimitive.Description asChild>
      <p
        ref={ref}
        className={cn(
          "nova-popup__description",
          classNames?.description,
          className,
        )}
        {...props}
      />
    </DialogPrimitive.Description>
  );
});

export const PopupBody = /* @__PURE__ */ forwardRef<HTMLDivElement, PopupBodyProps>(
  function PopupBody({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-popup__body", classNames?.body, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

export const PopupFooter = /* @__PURE__ */ forwardRef<HTMLDivElement, PopupFooterProps>(
  function PopupFooter(
    // `layout` is deprecated and ignored: the footer is always one row.
    { className, classNames, actions, layout: _layout, children, ...props },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          "nova-popup__footer",
          classNames?.footer,
          className,
        )}
        {...props}
      >
        {actions && actions.length > 0 ? (
          <ButtonList
            divider={false}
            className="nova-popup__actions"
            actions={actions.map((action) => ({
              label: action.label,
              variant: action.variant ?? "primary",
              disabled: action.disabled,
              loading: action.loading,
              onClick: action.onClick,
              wrap:
                action.closes === false
                  ? undefined
                  : (button) => <DialogPrimitive.Close asChild>{button}</DialogPrimitive.Close>,
            }))}
          />
        ) : null}
        {children}
      </div>
    );
  },
);
