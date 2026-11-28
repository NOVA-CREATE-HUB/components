import { BellIcon } from "@phosphor-icons/react/ssr";
import { hasNotificationIcon } from "./notification-icon";
import { composeRefs } from "../../hooks/useComposedRefs";
import { forwardRef } from "react";
import type { AppHeaderNotificationItemProps } from "../../types/app-header";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";

const AppHeaderNotificationItemBase = /* @__PURE__ */ forwardRef<
  HTMLDivElement | HTMLButtonElement,
  AppHeaderNotificationItemProps
>(function AppHeaderNotificationItem(
  { title, text, time, icon, unread = false, onClick, classNames, className, ...props },
  ref,
) {
  const rootClassName = cn(
    "nova-notif-popover__item",
    unread
      ? "nova-notif-popover__item--unread"
      : "nova-notif-popover__item--read",
    onClick && "nova-notif-popover__item--clickable",
    classNames?.root,
    className,
  );

  // Without a title the message is the heading, so a one-line notification
  // still reads as a card with a bold first line.
  const heading = title ?? text;
  const message = title ? text : null;
  const hasIcon = hasNotificationIcon(icon);

  const body = (
    <div className="nova-notif-popover__item-main">
      <span
        className={cn("nova-notif-popover__item-icon", classNames?.icon)}
        aria-hidden={hasIcon ? undefined : true}
      >
        {hasIcon ? icon : <BellIcon size={16} weight="duotone" aria-hidden />}
      </span>
      <div className={cn("nova-notif-popover__item-body", classNames?.body)}>
        <div className="nova-notif-popover__item-head">
          <div className={cn("nova-notif-popover__item-title", classNames?.title)}>
            {heading}
          </div>
          {time || unread ? (
            <div className="nova-notif-popover__item-meta">
              {time ? (
                <span className={cn("nova-notif-popover__body-time", classNames?.time)}>
                  {time}
                </span>
              ) : null}
              {unread ? (
                <span className={cn("nova-notif-popover__dot", classNames?.dot)}>
                  <span className="nova-notif-popover__sr-only">Unread</span>
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        {message ? (
          <div className={cn("nova-notif-popover__body-text", classNames?.text)}>
            {message}
          </div>
        ) : null}
      </div>
    </div>
  );

  // A clickable row is a real <button>: the native element brings the role, focus order and keys.
  if (onClick) {
    return (
      <button
        type="button"
        ref={composeRefs(ref)}
        className={rootClassName}
        onClick={onClick}
        {...props}
      >
        {body}
      </button>
    );
  }

  return (
    <div ref={composeRefs(ref)} className={rootClassName} {...props}>
      {body}
    </div>
  );
});

export const AppHeaderNotificationItem = /* @__PURE__ */ withComponentId(
  AppHeaderNotificationItemBase,
  "AppHeaderNotificationItem",
);
