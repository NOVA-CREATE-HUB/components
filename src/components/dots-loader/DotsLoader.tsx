import { forwardRef } from "react";
import type { DotsLoaderProps } from "../../types/dots-loader";
import { cn } from "../../utils/cn";
import "./styles/dots-loader.css";

/** Three dots that swell one after another in a continuous wave. */
export const DotsLoader = /* @__PURE__ */ forwardRef<HTMLSpanElement, DotsLoaderProps>(
  function DotsLoader(
    {
      color,
      size = "md",
      label = "Loading",
      classNames,
      className,
      style,
      ...props
    },
    ref,
  ) {
    return (
      <span
        ref={ref}
        role="status"
        className={cn(
          "nova-dots-loader",
          `nova-dots-loader--${size}`,
          classNames?.root,
          className,
        )}
        style={color ? { color, ...style } : style}
        {...props}
      >
        <span className="nova-dots-loader__dots" aria-hidden="true">
          <span className={cn("nova-dots-loader__dot", classNames?.dot)} />
          <span className={cn("nova-dots-loader__dot", classNames?.dot)} />
          <span className={cn("nova-dots-loader__dot", classNames?.dot)} />
        </span>
        <span className="nova-dots-loader__label">{label}</span>
      </span>
    );
  },
);
