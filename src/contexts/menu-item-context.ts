import { createContext, useContext } from "react";

/**
 * True inside a `role="menu"` the library draws, such as the profile menu. A
 * control composed into it (RoleSelect) renders its trigger as a menuitem,
 * since a menu owns only items. Internal: not exported from the package.
 */
export const MenuItemContext = /* @__PURE__ */ createContext(false);

export function useInMenu(): boolean {
  return useContext(MenuItemContext);
}
