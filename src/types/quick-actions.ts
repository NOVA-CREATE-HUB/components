import type { HTMLAttributes, ReactNode } from "react";

export interface QuickActionItem {
  id: string;
  label: string;
  icon: ReactNode;
  description?: string;
  /** Renders the tile as a link instead of a button. */
  href?: string;
  external?: boolean;
  disabledReason?: string;
  disabled?: boolean;
}

export interface QuickActionCardClassNames {
  root?: string;
  icon?: string;
  label?: string;
  description?: string;
}

/** One quick-action tile: an icon over a label. A link when `href` is set, a button otherwise. */
export interface QuickActionCardProps {
  icon: ReactNode;
  label: ReactNode;
  description?: ReactNode;
  href?: string;
  external?: boolean;
  disabledReason?: string;
  onClick?: () => void;
  disabled?: boolean;
  classNames?: QuickActionCardClassNames;
  className?: string;
}

export interface QuickActionsClassNames {
  root?: string;
  header?: string;
  title?: string;
  customizeButton?: string;
  grid?: string;
  item?: string;
  itemIcon?: string;
  itemContent?: string;
  itemLabel?: string;
  itemDescription?: string;
  dialog?: string;
  dialogCheckbox?: string;
  empty?: string;
}

export interface QuickActionsProps extends HTMLAttributes<HTMLDivElement> {
  actions: QuickActionItem[];
  title?: string;
  customizable?: boolean;
  hiddenIds?: Set<string>;
  onToggleVisibility?: (id: string) => void;
  onAction?: (id: string) => void;
  customizeLabel?: string;
  emptyMessage?: string;
  classNames?: QuickActionsClassNames;
  className?: string;
}
