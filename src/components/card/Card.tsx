import { forwardRef } from "react";
import type { CardProps, CardHeaderProps, CardTitleProps, CardActionsProps } from "../../types/card";
import { cn } from "../../utils/cn";
import "./styles/card.css";

export const Card = /* @__PURE__ */ forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, variant = "default", bordered, children, style, ...props },
  ref,
) {
  const resolved = bordered ? "bordered" : variant;

  return (
    <div
      ref={ref}
      className={cn(
        "nova-card",
        resolved === "panel" && "nova-card--panel",
        resolved === "bordered" && "nova-card--bordered",
        className,
      )}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
});

export const CardHeader = /* @__PURE__ */ forwardRef<HTMLDivElement, CardHeaderProps>(function CardHeader(
  { spacing = "default", className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "nova-card__header",
        spacing !== "default" && `nova-card__header--${spacing} nova-card__header--${spacing}`,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
});

export const CardTitle = /* @__PURE__ */ forwardRef<HTMLHeadingElement, CardTitleProps>(function CardTitle(
  { className, children, ...props },
  ref,
) {
  return (
    <h3
      ref={ref}
      className={cn("nova-card__title", className)}
      {...props}
    >
      {children}
    </h3>
  );
});

export const CardActions = /* @__PURE__ */ forwardRef<HTMLDivElement, CardActionsProps>(function CardActions(
  { className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn("nova-card__actions", className)}
      {...props}
    >
      {children}
    </div>
  );
});
