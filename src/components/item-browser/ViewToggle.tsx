import { ListBulletsIcon, SquaresFourIcon } from "@phosphor-icons/react/ssr";
import { useRef, type KeyboardEvent } from "react";
import type { ItemView, ViewToggleProps } from "../../types/item-browser";
import { cn } from "../../utils/cn";
import "./styles/item-browser.css";

/**
 * The grid or list switch over a collection. It changes how the items are
 * laid out, not which region shows, so it is a radio group, not tabs: one tab
 * stop, and the arrow keys move and choose.
 */
export function ViewToggle({
  value,
  onValueChange,
  label,
  first = "grid",
  gridLabel = "Grid view",
  listLabel = "List view",
  className,
}: ViewToggleProps) {
  const buttons = useRef<Map<ItemView, HTMLButtonElement>>(new Map());
  const grid = { view: "grid" as const, name: gridLabel, icon: <SquaresFourIcon aria-hidden="true" /> };
  const list = { view: "list" as const, name: listLabel, icon: <ListBulletsIcon aria-hidden="true" /> };
  const options = first === "grid" ? [grid, list] : [list, grid];

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;

    event.preventDefault();

    const next = value === "grid" ? "list" : "grid";
    onValueChange(next);
    buttons.current.get(next)?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("nova-view-toggle", className)}
    >
      {options.map((option) => {
        const checked = option.view === value;

        return (
          <button
            key={option.view}
            ref={(node) => {
              if (node) buttons.current.set(option.view, node);
              else buttons.current.delete(option.view);
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.name}
            title={option.name}
            tabIndex={checked ? 0 : -1}
            className={cn("nova-view-toggle__option", checked && "nova-view-toggle__option--checked")}
            onClick={() => onValueChange(option.view)}
            onKeyDown={onKeyDown}
          >
            {option.icon}
          </button>
        );
      })}
    </div>
  );
}
