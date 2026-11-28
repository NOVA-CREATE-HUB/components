import type { HTMLAttributes, ReactNode } from "react";

/**
 * - `"default"`: the card surface, no border, on the lightest shadow.
 * - `"panel"`: a tinted background, no border, on the same shadow: the panel
 *   other components (such as `MetricCards`) sit their items on.
 * - `"bordered"`: the previous look, a 1px border and no shadow.
 */
export type CardVariant = "default" | "panel" | "bordered";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Surface treatment. Defaults to `"default"`. */
  variant?: CardVariant;
  /** Shorthand for `variant="bordered"`. */
  bordered?: boolean;
  children?: ReactNode;
}

/** Space under a card header: 16px, 12px, or none when the content below sets its own. */
export type CardHeaderSpacing = "default" | "compact" | "none";

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  /** Space between the header and the card body (default `"default"`, 16px). */
  spacing?: CardHeaderSpacing;
  children?: ReactNode;
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children?: ReactNode;
}

export interface CardActionsProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}
