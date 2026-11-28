import { MagnifyingGlassIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import { Command as CommandPrimitive } from "cmdk";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  CommandDialogProps,
  CommandEmptyProps,
  CommandGroupProps,
  CommandInputProps,
  CommandItemProps,
  CommandListProps,
  CommandLoadingProps,
  CommandProps,
  CommandSeparatorProps,
  CommandShortcutProps,
} from "../../types/command";
import { cn } from "../../utils/cn";
import "../input/styles/input-tokens.css";
import {
  CommandDialogProvider,
  useCommandDialog,
} from "./CommandDialogContext";
import {
  CommandPopoverProvider,
  useCommandPopover,
} from "./CommandPopoverContext";
import { useCommandShortcut } from "./hooks/useCommandShortcut";
import { formatCommandShortcutLabels } from "./hooks/parseCommandShortcut";
import "../backdrop/styles/backdrop.css";
import "./styles/command.css";

export { useCommandDialog } from "./CommandDialogContext";

export { useCommandShortcut } from "./hooks/useCommandShortcut";

export type { UseCommandShortcutOptions } from "./hooks/useCommandShortcut";

export {
  formatCommandShortcutLabels,
  matchesCommandShortcut,
  parseCommandShortcut,
} from "./hooks/parseCommandShortcut";

export type { ParsedCommandShortcut } from "./hooks/parseCommandShortcut";

function resolveInputShortcut(
  shortcut: boolean | string | false | undefined,
  contextShortcut?: string,
) {
  if (shortcut === false) {
    return undefined;
  }

  if (shortcut === true) {
    return "mod+k";
  }

  if (shortcut !== undefined) {
    return shortcut;
  }

  return contextShortcut;
}

export const Command = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandProps>(
  function Command(
    { classNames, className, children, presentation = "popover", backdrop, ...props },
    ref,
  ) {
    const [open, setOpen] = useState(false);
    const inputWrapperRef = useRef<HTMLDivElement | null>(null);
    const blurTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

    const cancelPendingClose = useCallback(() => {
      clearTimeout(blurTimeoutRef.current);
    }, []);

    useEffect(() => {
      const timeout = blurTimeoutRef.current;

      return () => clearTimeout(timeout);
    }, []);

    const popoverLabel = props["aria-label"] ?? props.label ?? "Results";

    // Static: no popover context, so CommandInput and CommandList render in
    // flow, exactly as they do inside CommandDialog.
    if (presentation === "static") {
      return (
        <CommandPrimitive
          ref={ref}
          className={cn("nova-command", classNames?.root, className)}
          {...props}
        >
          {children}
        </CommandPrimitive>
      );
    }

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
        <CommandPopoverProvider
          value={{
            isInline: true,
            open,
            setOpen,
            inputWrapperRef,
            blurTimeoutRef,
            cancelPendingClose,
            label: popoverLabel,
            backdrop,
          }}
        >
          <CommandPrimitive
            ref={ref}
            className={cn("nova-command", classNames?.root, className)}
            {...props}
          >
            {children}
          </CommandPrimitive>
        </CommandPopoverProvider>
      </PopoverPrimitive.Root>
    );
  },
);

export const CommandDialog = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandDialogProps>(
  function CommandDialog(
    {
      classNames,
      className,
      overlayClassName,
      contentClassName,
      shortcut,
      open: openProp,
      defaultOpen,
      onOpenChange,
      children,
      ...props
    },
    ref,
  ) {
    const hasShortcut = shortcut !== undefined && shortcut !== false;

    const shortcutValue =
      shortcut === true
        ? "mod+k"
        : shortcut !== undefined && shortcut !== false
          ? shortcut
          : "mod+k";

    const isControlled = openProp !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
    const resolvedOpen = isControlled ? openProp : internalOpen;

    const handleOpenChange = useCallback(
      (nextOpen: boolean) => {
        if (!isControlled) {
          setInternalOpen(nextOpen);
        }

        onOpenChange?.(nextOpen);
      },
      [isControlled, onOpenChange],
    );

    const toggleOpen = useCallback(() => {
      handleOpenChange(!resolvedOpen);
    }, [handleOpenChange, resolvedOpen]);

    useCommandShortcut(toggleOpen, {
      shortcut: shortcutValue,
      enabled: hasShortcut,
    });

    const dialogOpenProps = hasShortcut
      ? { open: resolvedOpen, onOpenChange: handleOpenChange }
      : { open: openProp, defaultOpen, onOpenChange };

    return (
      <CommandPrimitive.Dialog
        ref={ref}
        className={cn(
          "nova-command",
          "nova-command--dialog",
          classNames?.dialog,
          className,
        )}
        overlayClassName={cn(
          "nova-backdrop nova-command-dialog__overlay",
          classNames?.overlay,
          overlayClassName,
        )}
        contentClassName={cn(
          "nova-command-dialog__content",
          classNames?.content,
          contentClassName,
        )}
        {...dialogOpenProps}
        {...props}
      >
        {hasShortcut ? (
          <CommandDialogProvider inputShortcut={shortcutValue}>
            {children}
          </CommandDialogProvider>
        ) : (
          children
        )}
      </CommandPrimitive.Dialog>
    );
  },
);

export const CommandInput = /* @__PURE__ */ forwardRef<HTMLInputElement, CommandInputProps>(
  function CommandInput({ classNames, className, shortcut, leading, ...props }, ref) {
    const popover = useCommandPopover();
    const dialogContext = useCommandDialog();

    const resolvedShortcut = resolveInputShortcut(
      shortcut,
      dialogContext?.inputShortcut,
    );

    const inputRef = useRef<HTMLInputElement | null>(null);
    const [hasValue, setHasValue] = useState(false);
    // A controlled value cleared by its owner never fires `input`, so the clear
    // button follows the value itself when there is one.
    const showClear = props.value === undefined ? hasValue : String(props.value).length > 0;

    const shortcutLabels = useMemo(
      () =>
        resolvedShortcut ? formatCommandShortcutLabels(resolvedShortcut) : [],
      [resolvedShortcut],
    );

    const handleFocus = useCallback(() => {
      if (popover?.isInline) {
        popover.cancelPendingClose();
        popover.setOpen(true);
      }
    }, [popover]);

    const handleBlur = useCallback(() => {
      if (popover?.isInline && popover.blurTimeoutRef) {
        popover.blurTimeoutRef.current = setTimeout(() => {
          popover.setOpen(false);
        }, 150);
      }
    }, [popover]);

    const input = (
      <>
        {leading ?? (
          <MagnifyingGlassIcon
            className="nova-command__input-icon"
            aria-hidden="true"
            size={16}
          />
        )}
        <CommandPrimitive.Input
          ref={(node) => {
            inputRef.current = node;

            if (ref instanceof Function) ref(node);
            else if (ref) ref.current = node;
          }}
          className={cn("nova-command__input", classNames?.input, className)}
          onInput={(e) => {
            setHasValue(e.currentTarget.value.length > 0);

            // The inline list opens on focus, but a pick, Escape or an outside
            // click closes it while the field keeps focus. Typing reopens it.
            if (popover?.isInline && !popover.open) {
              popover.cancelPendingClose();
              popover.setOpen(true);
            }
          }}
          {...props}
        />
        {showClear && (
          <div
            className="nova-command__input-clear"
            onClick={() => {
              if (inputRef.current) {
                inputRef.current.value = "";
                inputRef.current.dispatchEvent(new Event("input", { bubbles: true }));
                inputRef.current.focus();
                setHasValue(false);
              }
            }}
            aria-label="Clear search"
          >
            <XCircleIcon size={16} aria-hidden />
          </div>
        )}
        {!showClear && shortcutLabels.length > 0 ? (
          <kbd className="nova-command__input-shortcut" aria-hidden="true">
            {shortcutLabels.map((label, index) => (
              <span
                key={`${label}-${index}`}
                className="nova-command__shortcut-key"
              >
                {label}
              </span>
            ))}
          </kbd>
        ) : null}
      </>
    );

    if (popover?.isInline) {
      return (
        <PopoverPrimitive.Anchor asChild>
          <div
            ref={popover.inputWrapperRef}
            className={cn(
              "nova-command__input-wrapper",
              classNames?.wrapper,
            )}
            onFocus={handleFocus}
            onBlur={handleBlur}
          >
            {input}
          </div>
        </PopoverPrimitive.Anchor>
      );
    }

    return (
      <div
        className={cn("nova-command__input-wrapper", classNames?.wrapper)}
      >
        {input}
      </div>
    );
  },
);

export const CommandList = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandListProps>(
  function CommandList({ classNames, className, children, ...props }, ref) {
    const popover = useCommandPopover();

    if (popover?.isInline && !popover.open) {
      // Closed: only the list renders, so the input's aria-controls still
      // resolves (DS-05) without Radix mounting its focus guards and an
      // unnamed dialog. Hidden, as the closed popover was.
      return (
        <CommandPrimitive.List
          ref={ref}
          className={cn(
            "nova-command__list",
            classNames?.list,
            className,
          )}
          {...props}
          hidden
        >
          {children}
        </CommandPrimitive.List>
      );
    }

    if (popover?.isInline) {
      return (
        <PopoverPrimitive.Content
            className="nova-command__popover"
            sideOffset={4}
            align="start"
            aria-label={popover.label}
            data-testid="command-popover"
            data-backdrop={popover.backdrop ? "" : undefined}
            onOpenAutoFocus={(e) => e.preventDefault()}
            onPointerDown={() => popover.cancelPendingClose()}
            onPointerDownOutside={() => {
              popover.setOpen(false);
            }}
          >
            <CommandPrimitive.List
              ref={ref}
              className={cn(
                "nova-command__list",
                classNames?.list,
                className,
              )}
              {...props}
            >
              {children}
            </CommandPrimitive.List>
          </PopoverPrimitive.Content>
      );
    }

    return (
      <CommandPrimitive.List
        ref={ref}
        className={cn("nova-command__list", classNames?.list, className)}
        {...props}
      >
        {children}
      </CommandPrimitive.List>
    );
  },
);

export const CommandEmpty = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandEmptyProps>(
  function CommandEmpty({ classNames, className, children, ...props }, ref) {
    return (
      <CommandPrimitive.Empty
        ref={ref}
        className={cn("nova-command__empty", classNames?.empty, className)}
        {...props}
      >
        {children}
      </CommandPrimitive.Empty>
    );
  },
);

export const CommandGroup = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandGroupProps>(
  function CommandGroup(
    {
      classNames,
      className,
      children,
      loading = false,
      loadingLabel = "Loading...",
      ...props
    },
    ref,
  ) {
    return (
      <CommandPrimitive.Group
        ref={ref}
        className={cn("nova-command__group", classNames?.group, className)}
        {...props}
      >
        {loading ? (
          <div
            className={cn(
              "nova-command__group-loading",
              classNames?.groupLoading,
            )}
            role="status"
            aria-label={loadingLabel}
          >
            {[1, 2, 3].map((i) => (
              <div key={i} className="nova-command__skeleton">
                <div className="nova-command__skeleton-line" />
              </div>
            ))}
          </div>
        ) : (
          children
        )}
      </CommandPrimitive.Group>
    );
  },
);

export const CommandItem = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandItemProps>(
  function CommandItem({ classNames, className, children, ...props }, ref) {
    return (
      <CommandPrimitive.Item
        ref={ref}
        className={cn("nova-command__item", classNames?.item, className)}
        {...props}
      >
        {children}
      </CommandPrimitive.Item>
    );
  },
);

export const CommandShortcut = /* @__PURE__ */ forwardRef<HTMLElement, CommandShortcutProps>(
  function CommandShortcut({ classNames, className, children }, ref) {
    return (
      <kbd
        ref={ref}
        className={cn("nova-command__shortcut", classNames?.shortcut, className)}
      >
        {children}
      </kbd>
    );
  },
);

export const CommandSeparator = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  CommandSeparatorProps
>(function CommandSeparator({ classNames, className, ...props }, ref) {
  return (
    <CommandPrimitive.Separator
      ref={ref}
      className={cn("nova-command__separator", classNames?.separator, className)}
      {...props}
    />
  );
});

export const CommandLoading = /* @__PURE__ */ forwardRef<HTMLDivElement, CommandLoadingProps>(
  function CommandLoading({ classNames, className, children, ...props }, ref) {
    return (
      <CommandPrimitive.Loading
        ref={ref}
        className={cn("nova-command__loading", classNames?.loading, className)}
        {...props}
      >
        {children}
      </CommandPrimitive.Loading>
    );
  },
);
