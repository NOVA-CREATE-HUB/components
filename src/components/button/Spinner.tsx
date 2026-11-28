import type { ButtonSize } from "../../types/button";
import { cn } from "../../utils/cn";

interface SpinnerProps {
  size?: ButtonSize;
  className?: string;
}

export function Spinner({ size = "md", className }: SpinnerProps) {
  return (
    <span
      className={cn(
        "nova-button__spinner",
        `nova-button__spinner--${size} nova-button__spinner--${size}`,
        className,
      )}
      aria-hidden="true"
    />
  );
}
