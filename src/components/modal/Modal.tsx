import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XCircleIcon } from "@phosphor-icons/react/ssr";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import type {
  ModalAction,
  ModalBodyProps,
  ModalContentProps,
  ModalControls,
  ModalDescriptionProps,
  ModalFooterProps,
  ModalHeaderProps,
  ModalProps,
  ModalTitleProps,
} from "../../types/modal";
import { cn } from "../../utils/cn";
import { ButtonList } from "../button-list/ButtonList";
import { Backdrop } from "../backdrop/Backdrop";
import "./styles/modal.css";

const ModalControlsContext = createContext<ModalControls | null>(null);

/** The unsaved-changes confirmation sits on the alert layer, above the form it guards. */
const CONFIRM_CLASS_NAMES = {
  overlay: "nova-modal__overlay--confirm",
  content: "nova-modal--confirm",
};

/**
 * Controls for the surrounding modal. `requestClose()` closes it and asks
 * first when `preventClose` is set, so a custom Cancel gets the same check
 * as the close button.
 */
export function useModal(): ModalControls {
  const controls = useContext(ModalControlsContext);

  if (!controls) throw new Error("useModal() must be called inside a modal");

  return controls;
}

/**
 * On a lock (`backdrop="blur"`) nothing dismisses the modal except its own
 * controls. A caller handler still runs and decides; without one the
 * dismissal is cancelled here.
 */
function lockedDismiss<T extends Event>(
  locked: boolean,
  handler: ((event: T) => void) | undefined,
): ((event: T) => void) | undefined {
  if (!locked) return handler;

  return (event) => {
    if (handler) {
      handler(event);
    } else {
      event.preventDefault();
    }
  };
}

/** Locks open right now. The page attribute stays until the last one closes. */
let openLocks = 0;

/** Rendered only inside an open lock, so a closed one never marks the page. */
function LockMarker() {
  useEffect(() => {
    openLocks += 1;
    document.documentElement.setAttribute("data-nova-lock", "");

    return () => {
      openLocks -= 1;

      if (openLocks === 0) {
        document.documentElement.removeAttribute("data-nova-lock");
      }
    };
  }, []);

  return null;
}

/**
 * A modal: centred over the page on a dimmed backdrop, never anchored to
 * anything. With a `title` it is driven by props alone; without one it is the
 * root of the compound parts (`ModalContent`, `ModalHeader`, ...).
 */
export function Modal({
  open,
  defaultOpen,
  onOpenChange,
  title,
  description,
  headerActions,
  headerContent,
  children,
  actions,
  showCloseButton = true,
  closeLabel,
  size = "default",
  backdrop = "dim",
  classNames,
  className,
  "aria-label": ariaLabel,
  onCloseAutoFocus,
  onOpenAutoFocus,
  preventClose,
  preventCloseTitle,
  preventCloseDescription,
  preventCloseConfirmLabel,
  preventCloseCancelLabel,
}: ModalProps) {
  // Without a title it is the compound root for the content parts.
  if (title === undefined) {
    return (
      <DialogPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        {children}
      </DialogPrimitive.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <ModalContent
        aria-label={ariaLabel}
        // An explicit name beats the title's own label.
        {...(ariaLabel ? { "aria-labelledby": undefined } : {})}
        // No description: tell Radix not to expect one.
        {...(description ? {} : { "aria-describedby": undefined })}
        showCloseButton={showCloseButton}
        closeLabel={closeLabel}
        size={size}
        backdrop={backdrop}
        className={className}
        classNames={classNames}
        onCloseAutoFocus={onCloseAutoFocus}
        onOpenAutoFocus={onOpenAutoFocus}
        preventClose={preventClose}
        preventCloseTitle={preventCloseTitle}
        preventCloseDescription={preventCloseDescription}
        preventCloseConfirmLabel={preventCloseConfirmLabel}
        preventCloseCancelLabel={preventCloseCancelLabel}
      >
        <ModalHeader classNames={{ header: classNames?.header }}>
          <ModalTitle classNames={{ title: classNames?.title }}>{title}</ModalTitle>
          {headerActions ? <div className="nova-modal__header-actions">{headerActions}</div> : null}
          {description ? (
            <ModalDescription classNames={{ description: classNames?.description }}>
              {description}
            </ModalDescription>
          ) : null}
          {headerContent}
        </ModalHeader>
        {children ? <ModalBody classNames={{ body: classNames?.body }}>{children}</ModalBody> : null}
        {actions && actions.length > 0 ? (
          <ModalFooter actions={actions} classNames={{ footer: classNames?.footer }} />
        ) : null}
      </ModalContent>
    </DialogPrimitive.Root>
  );
}

export const ModalPortal = DialogPrimitive.Portal;

export const ModalClose = DialogPrimitive.Close;

/** The compound surface. Prefer the props on `Modal`. */
export const ModalContent = /* @__PURE__ */ forwardRef<HTMLDivElement, ModalContentProps>(
  function ModalContent(
    {
      className,
      classNames,
      children,
      showCloseButton = false,
      closeLabel = "Close",
      size = "default",
      backdrop = "dim",
      onOpenAutoFocus,
      onCloseAutoFocus,
      onEscapeKeyDown,
      onPointerDownOutside,
      onInteractOutside,
      preventClose = false,
      preventCloseTitle = "Discard changes?",
      preventCloseDescription = "The changes you made will be lost.",
      preventCloseConfirmLabel = "Discard",
      preventCloseCancelLabel = "Keep editing",
      ...props
    },
    ref,
  ) {
    // A modal opened from state has no trigger for focus to go back to, so
    // remember whatever had focus when it opened and return to that.
    const opener = useRef<HTMLElement | null>(null);
    const locked = backdrop === "blur";
    const outsideHandled = Boolean(onPointerDownOutside || onInteractOutside);

    // Every close goes through a hidden Close, so the open state stays the caller's.
    const closer = useRef<HTMLButtonElement>(null);
    const [confirming, setConfirming] = useState(false);

    const close = useCallback(() => closer.current?.click(), []);

    const requestClose = useCallback(() => {
      if (preventClose) {
        setConfirming(true);
      } else {
        close();
      }
    }, [close, preventClose]);

    const discard = useCallback(() => {
      setConfirming(false);
      close();
    }, [close]);

    const controls = useMemo<ModalControls>(() => ({ requestClose }), [requestClose]);

    // A caller handler runs first; if it lets the close through, the guard asks.
    const guard = useCallback(
      <T extends Event>(handler: ((event: T) => void) | undefined) =>
        (event: T) => {
          handler?.(event);

          if (preventClose && !event.defaultPrevented) {
            event.preventDefault();
            setConfirming(true);
          }
        },
      [preventClose],
    );

    const confirmActions = useMemo<ModalAction[]>(
      () => [
        { label: preventCloseCancelLabel, variant: "outline" },
        { label: preventCloseConfirmLabel, variant: "primary-destructive", closes: false, onClick: discard },
      ],
      [discard, preventCloseCancelLabel, preventCloseConfirmLabel],
    );

    return (
      <DialogPrimitive.Portal>
        <Backdrop
          className={cn(
            "nova-modal__overlay",
            backdrop === "blur" && "nova-modal__overlay--blur",
            classNames?.overlay,
          )}
        />
        <DialogPrimitive.Content
          ref={ref}
          className={cn(
            "nova-modal",
            size === "wide" && "nova-modal--wide",
            size === "max" && "nova-modal--max",
            backdrop === "blur" && "nova-modal--lock",
            classNames?.content,
            className,
          )}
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
          onEscapeKeyDown={guard(lockedDismiss(locked, onEscapeKeyDown))}
          onPointerDownOutside={lockedDismiss(locked && !outsideHandled, onPointerDownOutside)}
          onInteractOutside={guard(lockedDismiss(locked && !outsideHandled, onInteractOutside))}
          {...props}
          aria-modal="true"
        >
          {locked ? <LockMarker /> : null}
          <ModalControlsContext.Provider value={controls}>{children}</ModalControlsContext.Provider>
          {showCloseButton ? (
            <button
              type="button"
              className={cn("nova-modal__close", classNames?.close)}
              aria-label={closeLabel}
              onClick={requestClose}
            >
              <XCircleIcon size={24} aria-hidden />
            </button>
          ) : null}
          <DialogPrimitive.Close ref={closer} hidden tabIndex={-1} />
          {preventClose ? (
            <Modal
              open={confirming}
              onOpenChange={setConfirming}
              title={preventCloseTitle}
              description={preventCloseDescription}
              actions={confirmActions}
              classNames={CONFIRM_CLASS_NAMES}
            />
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    );
  },
);

export const ModalHeader = /* @__PURE__ */ forwardRef<HTMLDivElement, ModalHeaderProps>(
  function ModalHeader({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-modal__header", classNames?.header, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

export const ModalTitle = /* @__PURE__ */ forwardRef<HTMLHeadingElement, ModalTitleProps>(
  function ModalTitle({ className, classNames, ...props }, ref) {
    return (
      <DialogPrimitive.Title asChild>
        <h3
          ref={ref}
          className={cn("nova-modal__title", classNames?.title, className)}
          {...props}
        />
      </DialogPrimitive.Title>
    );
  },
);

export const ModalDescription = /* @__PURE__ */ forwardRef<
  HTMLParagraphElement,
  ModalDescriptionProps
>(function ModalDescription({ className, classNames, ...props }, ref) {
  return (
    <DialogPrimitive.Description asChild>
      <p
        ref={ref}
        className={cn(
          "nova-modal__description",
          classNames?.description,
          className,
        )}
        {...props}
      />
    </DialogPrimitive.Description>
  );
});

export const ModalBody = /* @__PURE__ */ forwardRef<HTMLDivElement, ModalBodyProps>(
  function ModalBody({ className, classNames, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-modal__body", classNames?.body, className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

export const ModalFooter = /* @__PURE__ */ forwardRef<HTMLDivElement, ModalFooterProps>(
  function ModalFooter({ className, classNames, actions, children, ...props }, ref) {
    const controls = useContext(ModalControlsContext);

    const buttons = useMemo(
      () =>
        actions?.map((action) => {
          // A guarded action asks before closing, so it closes through the modal.
          const guarded = action.guarded && action.closes !== false && controls;

          return {
            label: action.label,
            variant: action.variant ?? "primary",
            disabled: action.disabled,
            loading: action.loading,
            onClick: guarded
              ? () => {
                  action.onClick?.();
                  controls.requestClose();
                }
              : action.onClick,
            wrap:
              action.closes === false || guarded
                ? undefined
                : (button: ReactElement) => <DialogPrimitive.Close asChild>{button}</DialogPrimitive.Close>,
          };
        }),
      [actions, controls],
    );

    return (
      <div
        ref={ref}
        className={cn(
          "nova-modal__footer",
          classNames?.footer,
          className,
        )}
        {...props}
      >
        {buttons && buttons.length > 0 ? (
          <ButtonList divider={false} className="nova-modal__actions" actions={buttons} />
        ) : null}
        {children}
      </div>
    );
  },
);
