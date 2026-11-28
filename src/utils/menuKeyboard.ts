import type { KeyboardEvent } from "react";

/**
 * Keyboard behaviour of a `role="menu"` list, per the WAI-ARIA menu pattern.
 * Every `role="menuitem"` inside carries `tabIndex={-1}`: arrows move focus
 * between them, Home and End jump to the ends, Tab closes the menu.
 */

const ITEM_SELECTOR = '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)';

function menuItems(menu: HTMLElement): HTMLElement[] {
  return Array.from(menu.querySelectorAll<HTMLElement>(ITEM_SELECTOR));
}

/**
 * Focuses the menu's first item. Takes the event target of Radix's
 * `onOpenAutoFocus`, which is the menu. Returns false when it has none.
 */
export function focusFirstMenuItem(menu: EventTarget | null): boolean {
  const first = menu instanceof HTMLElement ? menuItems(menu)[0] : undefined;

  first?.focus();

  return Boolean(first);
}

/**
 * The menu's `onKeyDown`. `onClose` runs on Tab, so focus goes back to the
 * trigger instead of leaving the page. Keys pressed in a nested, portaled
 * surface bubble through React but are not inside the menu, so they are left
 * alone.
 */
export function handleMenuKeyDown(event: KeyboardEvent<HTMLElement>, onClose?: () => void): void {
  const menu = event.currentTarget;

  if (!(event.target instanceof Node) || !menu.contains(event.target)) return;

  if (event.key === "Tab") {
    if (onClose) {
      event.preventDefault();
      onClose();
    }

    return;
  }

  const items = menuItems(menu);

  if (items.length === 0) return;

  const current = items.findIndex((item) => item === document.activeElement);
  let next: number;

  switch (event.key) {
    case "ArrowDown":
      next = current < 0 ? 0 : (current + 1) % items.length;
      break;
    case "ArrowUp":
      next = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = items.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  items[next]?.focus();
}
