import { BellIcon } from "@phosphor-icons/react/ssr";
import { hasNotificationIcon } from "./notification-icon";
import { useId } from "react";
import type { AppHeaderNotificationGroupProps } from "../../types/app-header";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";

/** A labelled run of notifications ("Today", "Earlier") inside AppHeaderNotifications. */
function AppHeaderNotificationGroupBase({
  label,
  icon,
  children,
  className,
}: AppHeaderNotificationGroupProps) {
  const labelId = useId();
  const hasIcon = hasNotificationIcon(icon);

  return (
    <section
      aria-labelledby={labelId}
      className={cn("nova-notif-popover__group", className)}
    >
      <div className="nova-notif-popover__group-head">
        <span
          className="nova-notif-popover__group-icon"
          aria-hidden={hasIcon ? undefined : true}
        >
          {hasIcon ? icon : <BellIcon size={14} weight="duotone" aria-hidden />}
        </span>
        <h3 id={labelId} className="nova-notif-popover__group-label">
          {label}
        </h3>
      </div>
      <div className="nova-notif-popover__group-items">{children}</div>
    </section>
  );
}

export const AppHeaderNotificationGroup = /* @__PURE__ */ withComponentId(
  AppHeaderNotificationGroupBase,
  "AppHeaderNotificationGroup",
);
