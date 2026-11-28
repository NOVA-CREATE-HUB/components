import * as TabsPrimitive from "@radix-ui/react-tabs";
import { forwardRef, useRef } from "react";
import type {
  TabsContentProps,
  TabsListProps,
  TabsProps,
  TabsTriggerProps,
} from "../../types/tabs";
import { cn } from "../../utils/cn";
import { useTabsLineIndicator } from "./hooks/useTabsLineIndicator";
import { useTabsOverflow } from "./hooks/useTabsOverflow";
import { TabsProvider, useTabsContext } from "./TabsContext";
import "./styles/tabs.css";

export const Tabs = /* @__PURE__ */ forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { variant = "flat-primary", classNames, className, children, ...props },
  ref,
) {
  return (
    <TabsProvider variant={variant}>
      <TabsPrimitive.Root
        ref={ref}
        className={cn(
          "nova-tabs",
          `nova-tabs--${variant} nova-tabs--${variant}`,
          classNames?.root,
          className,
        )}
        {...props}
      >
        {children}
      </TabsPrimitive.Root>
    </TabsProvider>
  );
});

export const TabsList = /* @__PURE__ */ forwardRef<HTMLDivElement, TabsListProps>(
  function TabsList({ classNames, className, children, ...props }, ref) {
    const { variant } = useTabsContext();
    const listRef = useRef<HTMLDivElement | null>(null);
    const isLineVariant = variant === "line" || variant === "pill" || variant === "flat" || variant === "flat-primary";

    const { style: indicatorStyle, visible: indicatorVisible } =
      useTabsLineIndicator(listRef, isLineVariant);

    useTabsOverflow(listRef);

    return (
      <TabsPrimitive.List
        ref={(node) => {
          listRef.current = node;

          if (ref instanceof Function) {
            ref(node);

            return;
          }

          if (ref) {
            ref.current = node;
          }
        }}
        className={cn(
          "nova-tabs__list",
          `nova-tabs__list--${variant} nova-tabs__list--${variant}`,
          classNames?.list,
          className,
        )}
        {...props}
      >
        {children}
        {isLineVariant ? (
          <span
            className={cn("nova-tabs__indicator", classNames?.indicator)}
            aria-hidden
            hidden={!indicatorVisible}
            style={indicatorStyle}
          />
        ) : null}
      </TabsPrimitive.List>
    );
  },
);

export const TabsTrigger = /* @__PURE__ */ forwardRef<HTMLButtonElement, TabsTriggerProps>(
  function TabsTrigger({ classNames, className, ...props }, ref) {
    return (
      <TabsPrimitive.Trigger
        ref={ref}
        className={cn("nova-tabs__trigger", classNames?.trigger, className)}
        {...props}
      />
    );
  },
);

export const TabsContent = /* @__PURE__ */ forwardRef<HTMLDivElement, TabsContentProps>(
  function TabsContent({ classNames, className, ...props }, ref) {
    return (
      <TabsPrimitive.Content
        ref={ref}
        className={cn("nova-tabs__content", classNames?.content, className)}
        {...props}
      />
    );
  },
);
