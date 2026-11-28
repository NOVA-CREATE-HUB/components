import { forwardRef } from "react";
import { markFieldControl } from "../field/field-control-target";
import type { ButtonProps } from "../../types/button";
import { cn } from "../../utils/cn";
import { Spinner } from "./Spinner";
import "./styles/button.css";

export const Button = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      size = "md",
      loading = false,
      loadingLabel = "Loading",
      disabled,
      className,
      classNames,
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "nova-button",
          `nova-button--${variant} nova-button--${variant}`,
          `nova-button--${size} nova-button--${size}`,
          loading && "nova-button--loading",
          classNames?.root,
          className,
        )}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        {...props}
      >
        {loading ? (
          <>
            <Spinner size={size} className={classNames?.spinner} />
            <span className="nova-button__sr-only">{loadingLabel}</span>
          </>
        ) : null}
        <span
          className={cn("nova-button__label", classNames?.label)}
          aria-hidden={loading || undefined}
        >
          {children}
        </span>
      </button>
    );
  },
));
