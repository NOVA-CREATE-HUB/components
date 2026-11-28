import type * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ReactNode } from "react";

export type TabsVariant = "default" | "pill" | "line" | "flat" | "flat-primary";

export interface TabsClassNames {
  root?: string;
}

export interface TabsListClassNames {
  list?: string;
  indicator?: string;
}

export interface TabsTriggerClassNames {
  trigger?: string;
}

export interface TabsContentClassNames {
  content?: string;
}

export interface TabsProps extends Omit<TabsPrimitive.TabsProps, "className"> {
  /**
   * Visual style. Defaults to `"flat-primary"`, the newest: a soft bar with a
   * primary-coloured active pill. Pass `"flat"` for the white pill, or
   * `"default"` for the original enclosed tab bar.
   */
  variant?: TabsVariant;
  classNames?: TabsClassNames;
  className?: string;
  children: ReactNode;
}

export interface TabsListProps extends Omit<
  TabsPrimitive.TabsListProps,
  "className"
> {
  classNames?: TabsListClassNames;
  className?: string;
}

export interface TabsTriggerProps extends Omit<
  TabsPrimitive.TabsTriggerProps,
  "className"
> {
  classNames?: TabsTriggerClassNames;
  className?: string;
}

export interface TabsContentProps extends Omit<
  TabsPrimitive.TabsContentProps,
  "className"
> {
  classNames?: TabsContentClassNames;
  className?: string;
}
