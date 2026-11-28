import type { ReactNode } from "react";

/** Whether a notification row or group was given an icon. `false` and empty text, as `isRisk && <Icon />` leaves, are none: the bell stands in. */
export function hasNotificationIcon(icon: ReactNode): boolean {
  return icon !== undefined && icon !== null && icon !== false && icon !== "";
}
