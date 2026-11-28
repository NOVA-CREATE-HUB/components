import { forwardRef } from "react";
import type { AppHeaderProfileProps } from "../../types/app-header";
import type { ProfilePopoverItem } from "../../types/profile-popover";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";
import {
  CaretDownIcon,
  GearIcon,
  QuestionIcon,
  UserIcon,
} from "@phosphor-icons/react/ssr";
import { Avatar } from "../avatar/Avatar";
import { ProfilePopover } from "../profile-popover/ProfilePopover";

/**
 * @deprecated Use `ProfilePopover` directly (pass `user`/`variant` for the same trigger) — see
 * the [migration guide](/docs/migration-v2). Kept as a thin wrapper for backward compatibility;
 * `headerAction` no longer has any effect since `ProfilePopover`'s theme toggle is automatic now.
 */
const AppHeaderProfileBase = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  AppHeaderProfileProps
>(function AppHeaderProfile(
  {
    user,
    children,
    className,
    variant = "full",
    loading = false,
    loadingLabel = "Loading profile",
    onProfileClick,
    onSettingsClick,
    onHelpClick,
    onSignOut,
  },
  ref,
) {
  const isAvatarOnly = variant === "avatar";

  const trigger = (
    <div
      ref={ref}
      className={cn(
        "nova-app-header__profile",
        isAvatarOnly && "nova-app-header__profile--avatar",
        className,
      )}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <span
          className="nova-skeleton nova-app-header__skeleton-avatar"
          aria-hidden
        />
      ) : (
        <Avatar
          name={user.name}
          src={user.avatar}
          size={32}
          backgroundVar="--nova-profile-avatar-bg"
          aria-hidden={isAvatarOnly ? undefined : true}
        />
      )}
      {!isAvatarOnly &&
        (loading ? (
          <span
            className="nova-app-header__user-info nova-app-header__user-info--loading"
            aria-hidden
          >
            <span className="nova-skeleton nova-app-header__skeleton-name" />
            <span className="nova-skeleton nova-app-header__skeleton-role" />
          </span>
        ) : (
          <>
            <div className="nova-app-header__user-info">
              <span className="nova-app-header__user-name">{user.name}</span>
              <span className="nova-app-header__user-role">{user.role}</span>
            </div>
            <CaretDownIcon size={16} weight="duotone" aria-hidden />
          </>
        ))}
      {loading ? (
        <span className="nova-app-header__sr-only" role="status">
          {loadingLabel}
        </span>
      ) : null}
    </div>
  );

  const items: ProfilePopoverItem[] = [
    {
      icon: <UserIcon size={20} weight="duotone" aria-hidden />,
      label: "My Profile",
      onClick: onProfileClick,
    },
    {
      icon: <GearIcon size={20} weight="duotone" aria-hidden />,
      label: "Account Settings",
      onClick: onSettingsClick,
    },
    {
      icon: <QuestionIcon size={20} weight="duotone" aria-hidden />,
      label: "Help & Support",
      onClick: onHelpClick,
    },
  ];

  return (
    <ProfilePopover
      trigger={trigger}
      fullName={user.name}
      email={user.email}
      profilePhoto={user.avatar}
      items={items}
      onSignOut={onSignOut}
      loading={loading}
      loadingLabel={loadingLabel}
      side="top"
      align="end"
      sideOffset={8}
    >
      {children}
    </ProfilePopover>
  );
});

export const AppHeaderProfile = /* @__PURE__ */ withComponentId(
  AppHeaderProfileBase,
  "AppHeaderProfile",
);
