import { DotsSixVerticalIcon } from "@phosphor-icons/react/ssr";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { forwardRef, useCallback, useMemo, useState } from "react";
import type {
  SortableHandleProps,
  SortableItemProps,
  SortableListProps,
  SortableProps,
} from "../../types/sortable";
import { cn } from "../../utils/cn";
import { reorderItems } from "./hooks/useSortableDragEnd";
import {
  SortableItemProvider,
  SortableProvider,
  useSortableContext,
  useSortableHandleRegistration,
  useSortableItemContext,
} from "./SortableContext";
import "./styles/sortable.css";

export const Sortable = /* @__PURE__ */ forwardRef<HTMLDivElement, SortableProps>(
  function Sortable(
    {
      items,
      onReorder,
      disabled = false,
      classNames,
      className,
      children,
    },
    ref,
  ) {
    const sensors = useSensors(
      useSensor(PointerSensor, {
        activationConstraint: { distance: 8 },
      }),
      useSensor(KeyboardSensor, {
        coordinateGetter: sortableKeyboardCoordinates,
      }),
    );

    const handleDragEnd = useCallback(
      (event: DragEndEvent) => {
        const nextItems = reorderItems(
          items,
          event.active.id,
          event.over?.id,
        );

        if (nextItems !== items) {
          onReorder(nextItems);
        }
      },
      [items, onReorder],
    );

    return (
      <SortableProvider items={items} disabled={disabled}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <div
            ref={ref}
            className={cn(
              "nova-sortable",
              disabled && "nova-sortable--disabled",
              classNames?.root,
              className,
            )}
          >
            {children}
          </div>
        </DndContext>
      </SortableProvider>
    );
  },
);

export const SortableList = /* @__PURE__ */ forwardRef<HTMLDivElement, SortableListProps>(
  function SortableList(
    { strategy = "vertical", classNames, className, children },
    ref,
  ) {
    const { items } = useSortableContext();

    const sortingStrategy = useMemo(
      () =>
        strategy === "horizontal"
          ? horizontalListSortingStrategy
          : verticalListSortingStrategy,
      [strategy],
    );

    return (
      <SortableContext items={items} strategy={sortingStrategy}>
        <div
          ref={ref}
          className={cn(
            "nova-sortable__list",
            strategy === "horizontal" && "nova-sortable__list--horizontal",
            classNames?.list,
            className,
          )}
        >
          {children}
        </div>
      </SortableContext>
    );
  },
);

export const SortableItem = /* @__PURE__ */ forwardRef<HTMLDivElement, SortableItemProps>(
  function SortableItem(
    { id, disabled: disabledProp = false, classNames, className, children },
    ref,
  ) {
    const { disabled: contextDisabled } = useSortableContext();
    const disabled = contextDisabled || disabledProp;
    const [handleCount, setHandleCount] = useState(0);

    const registerHandle = useMemo(
      () => () => {
        setHandleCount((count) => count + 1);

        return () => {
          setHandleCount((count) => Math.max(0, count - 1));
        };
      },
      [],
    );

    const {
      attributes,
      listeners,
      setNodeRef,
      setActivatorNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({
      id,
      disabled,
    });

    const hasHandle = handleCount > 0;

    const style = useMemo(
      () => ({
        transform: CSS.Transform.toString(transform),
        transition,
      }),
      [transform, transition],
    );

    const itemContext = useMemo(
      () => ({
        disabled,
        hasHandle,
        registerHandle,
        setNodeRef,
        setActivatorNodeRef,
        attributes,
        listeners: disabled ? undefined : listeners,
        style,
        isDragging,
      }),
      [
        disabled,
        hasHandle,
        registerHandle,
        setNodeRef,
        setActivatorNodeRef,
        attributes,
        listeners,
        style,
        isDragging,
      ],
    );

    return (
      <SortableItemProvider value={itemContext}>
        <SortableItemRoot
          ref={ref}
          classNames={classNames}
          className={className}
        >
          {children}
        </SortableItemRoot>
      </SortableItemProvider>
    );
  },
);

const SortableItemRoot = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Pick<SortableItemProps, "classNames" | "className" | "children">
>(function SortableItemRoot({ classNames, className, children }, ref) {
  const {
    disabled,
    hasHandle,
    setNodeRef,
    attributes,
    listeners,
    style,
    isDragging,
  } = useSortableItemContext();

  // With a handle the handle is the control: the row stays plain, so its own buttons stay reachable.
  return (
    <div
      ref={(node) => {
        setNodeRef(node);

        if (ref instanceof Function) {
          ref(node);

          return;
        }

        if (ref) {
          ref.current = node;
        }
      }}
      className={cn(
        "nova-sortable__item",
        isDragging && "nova-sortable__item--dragging",
        disabled && "nova-sortable__item--disabled",
        !hasHandle && !disabled && "nova-sortable__item--draggable",
        classNames?.item,
        className,
      )}
      style={style}
      {...(!hasHandle ? attributes : undefined)}
      {...(!hasHandle && !disabled ? listeners : undefined)}
    >
      {children}
    </div>
  );
});

export const SortableHandle = /* @__PURE__ */ forwardRef<HTMLButtonElement, SortableHandleProps>(
  function SortableHandle(
    { classNames, className, children, disabled: disabledProp, ...props },
    ref,
  ) {
    const {
      disabled: contextDisabled,
      isDragging,
      setActivatorNodeRef,
      attributes,
      listeners,
    } = useSortableItemContext();

    useSortableHandleRegistration();
    const disabled = contextDisabled || disabledProp;

    return (
      <button
        ref={(node) => {
          setActivatorNodeRef(node);

          if (ref instanceof Function) {
            ref(node);

            return;
          }

          if (ref) {
            ref.current = node;
          }
        }}
        type="button"
        aria-roledescription={attributes["aria-roledescription"]}
        aria-describedby={attributes["aria-describedby"]}
        className={cn(
          "nova-sortable__handle",
          isDragging && "nova-sortable__handle--dragging",
          classNames?.handle,
          className,
        )}
        aria-grabbed={isDragging}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        {...(!disabled ? listeners : undefined)}
        {...props}
      >
        {children ?? <DotsSixVerticalIcon size={16} aria-hidden />}
      </button>
    );
  },
);
