import { Primitive } from "@radix-ui/react-primitive";
import { useCallback, useState, type MouseEvent } from "react";
import type { ConfirmPopupProps } from "../../types/confirm-popup";
import type { ModalAction } from "../../types/modal";
import { cn } from "../../utils/cn";
import { Modal } from "../modal/Modal";

/** A Modal confirmation that stays open while an async confirmation is pending or fails. */
export function ConfirmPopup<TResult>({
  title,
  description,
  children,
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  destructive = false,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  confirmDisabled = false,
  actions,
  showCloseButton = true,
  classNames,
  className,
}: ConfirmPopupProps<TResult>) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [pending, setPending] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!controlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );

  const confirm = useCallback(async () => {
    const result = onConfirm?.();

    if (result && result.then instanceof Function) {
      setPending(true);

      try {
        await result;
      } catch {
        // The caller reports the failure; preserve the confirmation for a retry.
        return;
      } finally {
        setPending(false);
      }
    }

    setOpen(false);
  }, [onConfirm, setOpen]);

  const show = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    if (!event.defaultPrevented) setOpen(true);
  }, [setOpen]);

  const defaultActions: ModalAction[] = [];

  if (cancelLabel !== null) {
    defaultActions.push({ label: cancelLabel, variant: "outline", onClick: onCancel });
  }

  defaultActions.push({
    label: confirmLabel,
    variant: destructive ? "primary-destructive" : "primary",
    disabled: confirmDisabled,
    loading: pending,
    onClick: () => { void confirm(); },
    closes: false,
  });

  return (
    <>
      {trigger ? (
        <Primitive.button asChild type="button" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
          {trigger}
        </Primitive.button>
      ) : null}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        actions={actions ?? defaultActions}
        showCloseButton={showCloseButton}
        className={cn("nova-confirm-popup", className)}
        classNames={{
          ...classNames,
          overlay: cn("nova-confirm-popup__overlay", classNames?.overlay),
        }}
      >
        {children}
      </Modal>
    </>
  );
}
