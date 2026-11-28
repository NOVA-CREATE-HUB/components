import { AppHeaderAccessibility } from "@nova-create-hub/components";

/** Mounted once per layout, it floats at every screen size. Drag it to any corner or edge. */
export function AppHeaderFloatingAccessibilityExample() {
  return <AppHeaderAccessibility placement="floating" defaultAnchor="bottom-right" />;
}
