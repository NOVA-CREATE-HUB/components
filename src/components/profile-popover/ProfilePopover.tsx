import { CaretDownIcon, GearIcon, QuestionIcon, SignOutIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { composeRefs } from "../../hooks/useComposedRefs";
import { forwardRef, useId, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Avatar } from "../avatar/Avatar";
import { Modal } from "../modal/Modal";
import { MenuItemContext } from "../../contexts/menu-item-context";
import { focusFirstMenuItem, handleMenuKeyDown } from "../../utils/menuKeyboard";
import type {
  ProfilePopoverItem,
  ProfilePopoverProps,
} from "../../types/profile-popover";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { withComponentId } from "../../utils/componentId";
import "./styles/profile-popover.css";

const ProfilePopoverBase = /* @__PURE__ */ forwardRef<HTMLElement, ProfilePopoverProps>(
  function ProfilePopover(
    {
      fullName,
      email,
      profilePhoto,
      user,
      variant = "full",
      trigger,
      triggerClassName,
      items,
      onMyProfile,
      onAccountSettings,
      onHelpAndSupport,
      onSignOut,
      noConfirmSignOut = false,
      children,
      side = "top",
      align = "start",
      sideOffset = 8,
      className,
      noAnimate,
      loading = false,
      loadingLabel = "Loading profile",
    },
    ref,
  ) {
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const nameId = useId();
    const emailId = useId();

    const resolvedFullName = fullName ?? user?.name ?? "";
    const resolvedEmail = email ?? user?.email;
    const resolvedPhoto = profilePhoto ?? user?.avatar;
    const isAvatarOnly = variant === "avatar";

    const defaultItems: ProfilePopoverItem[] = [
      {
        icon: <UserIcon size={20} aria-hidden />,
        label: "My Profile",
        onClick: onMyProfile,
      },
      {
        icon: <GearIcon size={20} aria-hidden />,
        label: "Account Settings",
        onClick: onAccountSettings,
      },
      {
        icon: <QuestionIcon size={20} aria-hidden />,
        label: "Help and Support",
        onClick: onHelpAndSupport,
      },
    ];

    const resolvedItems = items ?? defaultItems;

    // Choosing an item closes the menu, as a menu does.
    const handleItemClick = (onClick: (() => void) | undefined) => {
      setPopoverOpen(false);
      onClick?.();
    };

    const closeMenu = () => setPopoverOpen(false);

    const handleSignOutClick = () => {
      if (noConfirmSignOut) {
        setPopoverOpen(false);
        onSignOut?.();

        return;
      }

      setPopoverOpen(false);
      setConfirmSignOutOpen(true);
    };

    // The Sign Out row unmounts with the popover, so Radix has nowhere to return focus.
    const handleConfirmCloseAutoFocus = (event: Event) => {
      const triggerElement = triggerRef.current;

      if (triggerElement?.isConnected) {
        event.preventDefault();
        triggerElement.focus();
      }
    };

    const handleConfirmSignOut = () => {
      setConfirmSignOutOpen(false);
      onSignOut?.();
    };

    const headerStyleTrigger = user ? (
      // A real <button>, not a <div>. Radix's Trigger asChild spreads
      // type="button", aria-haspopup and aria-expanded onto whatever it wraps,
      // and those attributes are invalid on a div - axe reports
      // aria-allowed-attr, and a keyboard user cannot reach it at all.
      <button
        type="button"
        ref={composeRefs(ref)}
        className={cn(
          "nova-app-header__profile",
          isAvatarOnly && "nova-app-header__profile--avatar",
          triggerClassName,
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
            // The name beside it already names the button; the avatar alone
            // names it only when it is all the trigger shows.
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
              {/* <span>, not <div>: a button's content model is phrasing content. */}
              <span className="nova-app-header__user-info">
                <span className="nova-app-header__user-name">{user.name}</span>
                <span
                  className="nova-app-header__user-role"
                  title={user.role}
                >
                  {user.role}
                </span>
              </span>
              <CaretDownIcon
                className="nova-app-header__profile-chevron"
                size={16}
                aria-hidden
              />
            </>
          ))}
        {loading ? (
          <span className="nova-app-header__sr-only" role="status">
            {loadingLabel}
          </span>
        ) : null}
      </button>
    ) : (
      <button
        ref={composeRefs(ref)}
        type="button"
        className={cn("nova-profile-menu__trigger", triggerClassName)}
      >
        {loading ? (
          <span
            className="nova-skeleton nova-profile-menu__skeleton-avatar"
            aria-hidden
          />
        ) : (
          <Avatar
            name={resolvedFullName}
            src={resolvedPhoto}
            size="md"
            backgroundVar="--nova-profile-avatar-bg"
            aria-hidden
          />
        )}
        <div
          className={cn(
            "nova-profile-menu__trigger-info",
            loading && "nova-profile-menu__trigger-info--loading",
          )}
        >
          {loading ? (
            <>
              <span className="nova-skeleton nova-profile-menu__skeleton-name" />
              <span className="nova-skeleton nova-profile-menu__skeleton-email" />
            </>
          ) : (
            <>
              <span className="nova-profile-menu__trigger-name">
                {resolvedFullName}
              </span>
              {resolvedEmail && (
                <span className="nova-profile-menu__trigger-email">
                  {resolvedEmail}
                </span>
              )}
            </>
          )}
        </div>
      </button>
    );

    const hasItems = resolvedItems.length > 0;
    const hasContent = loading || hasItems || Boolean(children);

    return (
      <Popover.Root open={popoverOpen} onOpenChange={setPopoverOpen}>
        <Popover.Trigger asChild ref={triggerRef} aria-haspopup="menu">
          {trigger ?? headerStyleTrigger}
        </Popover.Trigger>

        <Popover.Portal>
          {/* A menu owns only items and separators. The header is shown, not
              announced: the name labels the menu and the email describes it. */}
          <Popover.Content
            className={cn("nova-profile-menu nova-float", className)}
            {...noAnimateProps(noAnimate)}
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={8}
            role="menu"
            aria-label={loading ? loadingLabel : undefined}
            aria-labelledby={loading || !resolvedFullName ? undefined : nameId}
            aria-describedby={!loading && resolvedEmail ? emailId : undefined}
            aria-busy={loading || undefined}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              focusFirstMenuItem(event.currentTarget);
            }}
            onKeyDown={(event) => handleMenuKeyDown(event, closeMenu)}
          >
            <div className="nova-profile-menu__header" aria-hidden>
              {loading ? (
                <span className="nova-skeleton nova-profile-menu__skeleton-avatar nova-profile-menu__skeleton-avatar--lg" />
              ) : (
                <Avatar
                  name={resolvedFullName}
                  src={resolvedPhoto}
                  size="lg"
                  backgroundVar="--nova-profile-avatar-bg"
                  aria-hidden
                />
              )}
              <div
                className={cn(
                  "nova-profile-menu__header-info",
                  loading && "nova-profile-menu__header-info--loading",
                )}
              >
                {loading ? (
                  <>
                    <span className="nova-skeleton nova-profile-menu__skeleton-name" />
                    <span className="nova-skeleton nova-profile-menu__skeleton-email" />
                  </>
                ) : (
                  <>
                    <span id={nameId} className="nova-profile-menu__name">
                      {resolvedFullName}
                    </span>
                    {resolvedEmail && (
                      <span id={emailId} className="nova-profile-menu__email">
                        {resolvedEmail}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            {hasContent && <div className="nova-profile-menu__divider" aria-hidden />}

            {loading ? (
              <div className="nova-profile-menu__items" aria-hidden>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="nova-profile-menu__skeleton-item">
                    <span className="nova-skeleton nova-profile-menu__skeleton-item-icon" />
                    <span className="nova-skeleton nova-profile-menu__skeleton-item-label" />
                  </div>
                ))}
              </div>
            ) : hasContent ? (
              <div className="nova-profile-menu__content">
                {hasItems && (
                  <div className="nova-profile-menu__items">
                    {resolvedItems.map((item, index) => (
                      <button
                        key={index}
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        className={cn(
                          "nova-profile-menu__item",
                          item.danger && "nova-profile-menu__item--danger",
                        )}
                        onClick={() => handleItemClick(item.onClick)}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                <MenuItemContext.Provider value>
                  <div className="nova-profile-menu__items">{children}</div>
                </MenuItemContext.Provider>
              </div>
            ) : null}

            <div role="separator" className="nova-profile-menu__divider" />
            <div className="nova-profile-menu__items nova-profile-menu__items--signout">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                className="nova-profile-menu__item nova-profile-menu__item--danger"
                onClick={handleSignOutClick}
              >
                <SignOutIcon size={20} aria-hidden />
                <span>Sign Out</span>
              </button>
            </div>
          </Popover.Content>
        </Popover.Portal>

        <Modal
          open={confirmSignOutOpen}
          onOpenChange={(open) => {
            if (!open) setConfirmSignOutOpen(false);
          }}
          title="Confirm Sign Out"
          description="The current session will end."
          onCloseAutoFocus={handleConfirmCloseAutoFocus}
          actions={[
            { label: "Cancel", variant: "outline" },
            { label: "Sign Out", variant: "primary-destructive", onClick: handleConfirmSignOut },
          ]}
        />
      </Popover.Root>
    );
  },
);

export const ProfilePopover = /* @__PURE__ */ withComponentId(
  ProfilePopoverBase,
  "ProfilePopover",
);
