import { TrashIcon } from "@phosphor-icons/react/ssr";
import { forwardRef } from "react";
import type { RemoveButtonProps } from "../../types/remove-button";
import { cn } from "../../utils/cn";
import "./styles/remove-button.css";

/** The remove control of a list row: a trash icon with no hover fill that grows slightly on hover. */
export const RemoveButton = /* @__PURE__ */ forwardRef<HTMLButtonElement, RemoveButtonProps>(function RemoveButton(
  { label, className, type = "button", ...props },
  ref,
) {
  return (
    <button ref={ref} type={type} aria-label={label} className={cn("nova-remove-button", className)} {...props}>
      <TrashIcon size={16} aria-hidden className="nova-remove-button__icon" />
    </button>
  );
});
