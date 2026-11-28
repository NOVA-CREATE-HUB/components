import { forwardRef } from "react";
import type { ButtonVariant } from "../../types/button";
import type { ButtonListAction, ButtonListProps } from "../../types/button-list";
import { cn } from "../../utils/cn";
import { Button } from "../button/Button";
import "./styles/button-list.css";

/** Variants that carry the decision; they sit at the end of the row, on the right. */
const EMPHASIS: readonly ButtonVariant[] = ["primary", "primary-destructive", "destructive", "success"];

function isEmphasis(variant: ButtonVariant): boolean {
  return EMPHASIS.includes(variant);
}

/**
 * Each action with its variant, in row order. Without variants the last action
 * is primary and the rest secondary. With them, dismissive actions (cancel,
 * back) come first and the emphasised one last, whatever order they were given.
 */
function ordered(actions: ButtonListAction[]): { action: ButtonListAction; variant: ButtonVariant }[] {
  const semantic = actions.some((action) => action.variant !== undefined);

  if (!semantic) {
    return actions.map((action, index) => ({
      action,
      variant: index === actions.length - 1 ? "primary" : "secondary",
    }));
  }

  const withVariants = actions.map((action) => ({ action, variant: action.variant ?? "secondary" }));

  return [
    ...withVariants.filter((entry) => !isEmphasis(entry.variant)),
    ...withVariants.filter((entry) => isEmphasis(entry.variant)),
  ];
}

/**
 * A row of actions as data. Every button sits in the same wrapper, so in
 * `fill` they share the row exactly equally, whatever their variant or label.
 */
export const ButtonList = /* @__PURE__ */ forwardRef<HTMLDivElement, ButtonListProps>(
  function ButtonList(
    { actions, divider = true, align = "fill", size = "md", classNames, className, ...props },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          "nova-button-list",
          `nova-button-list--${align} nova-button-list--${align}`,
          divider && "nova-button-list--divider",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {ordered(actions).map(({ action, variant }, index) => {
          const button = (
            <Button
              type={action.type ?? "button"}
              size={size}
              variant={variant}
              disabled={action.disabled}
              loading={action.loading}
              onClick={action.onClick}
              className={cn("nova-button-list__button", classNames?.button)}
            >
              {action.leadingIcon ? (
                <span className="nova-button-list__icon" aria-hidden="true">
                  {action.leadingIcon}
                </span>
              ) : null}
              {action.label}
              {action.trailingIcon ? (
                <span className="nova-button-list__icon" aria-hidden="true">
                  {action.trailingIcon}
                </span>
              ) : null}
            </Button>
          );

          return (
            // The order is the identity: actions have no id of their own.
            <span key={index} className={cn("nova-button-list__item", classNames?.item)}>
              {action.wrap ? action.wrap(button) : button}
            </span>
          );
        })}
      </div>
    );
  },
);
