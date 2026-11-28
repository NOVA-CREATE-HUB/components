import { componentIdentity } from "../../utils/componentId";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { useEffect, useRef, useState } from "react";
import { ListIcon } from "@phosphor-icons/react/ssr";
import type {
  AppHeaderProps,
  AppHeaderActionsProps,
  AppHeaderBrandingProps,
} from "../../types/app-header";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";
import { useHasMounted } from "../../hooks/useHasMounted";
import { useSidebarOptional } from "../sidebar/SidebarContext";
import "../backdrop/styles/backdrop.css";
import "./styles/app-header.css";

/**
 * Recursively walks a children tree (descending into each element's own
 * props.children) and returns the first element whose component type carries
 * the given componentId. Used to pluck the header actions and the profile out
 * of AppHeader's children for the collapsed mobile layout, wherever they're
 * nested (e.g. inside AppHeaderActions).
 */
function findByComponentId(
  children: ReactNode,
  id: string,
): ReactElement<{ children?: ReactNode; fullscreen?: boolean }> | null {
  let found: ReactElement<{ children?: ReactNode; fullscreen?: boolean }> | null = null;

  Children.forEach(children, (child) => {
    if (found || !isValidElement<{ children?: ReactNode; fullscreen?: boolean }>(child)) return;

    const childId = componentIdentity(child.type);

    if (childId === id) {
      found = child;

      return;
    }

    found = findByComponentId(
      child.props.children,
      id,
    );
  });

  return found;
}

// The parts the collapsed mobile layout places on the right itself.
const MOBILE_ACTION_IDS = [
  "AppHeaderActions",
  "AppHeaderSearch",
  "AppSwitcher",
  "Launchpad",
  "AppHeaderNotifications",
  "AppHeaderFontSize",
  "ProfilePopover",
  "AppHeaderProfile",
] as const;

/**
 * The direct children the collapsed mobile layout keeps between the menu
 * button and the actions: the title, an app's own title wrapper and any
 * breadcrumb trail in it. Branding stays out of the phone bar, and a child
 * holding an action is already drawn on the right.
 */
function mobileTitleContent(children: ReactNode): ReactNode[] {
  return Children.toArray(children).filter((child) => {
    if (!isValidElement(child)) return true;

    if (componentIdentity(child.type) === "AppHeaderBranding") return false;

    return MOBILE_ACTION_IDS.every((id) => findByComponentId(child, id) === null);
  });
}

const AppHeaderBase = ({
  className,
  children,
  variant = "default",
  // Deprecated and no longer rendered; taken out so it never reaches the DOM.
  overflowLabel: _overflowLabel,
  ...props
}: AppHeaderProps) => {
  const sidebar = useSidebarOptional();
  // The mobile branch changes DOM structure (not just classNames), so it must
  // wait a render past mount — see useHasMounted — to avoid a hydration
  // mismatch against SSR/static-prerendered (always-desktop) markup.
  const hasMounted = useHasMounted();
  const rootRef = useRef<HTMLElement | null>(null);

  const { compact, contextVisible } = useHeaderScroll(
    variant === "plain",
    rootRef,
  );

  const headerClassNames = cn(
    "nova-app-header",
    variant === "plain" && "nova-app-header--plain",
    variant === "primary" && "nova-app-header--primary",
    compact && "nova-app-header--compact",
    contextVisible &&
      "nova-app-header--context-visible",
  );

  if (hasMounted && sidebar?.isMobile) {
    const actions = findByComponentId(children, "AppHeaderActions");
    const search = findByComponentId(children, "AppHeaderSearch");

    const appSwitcher =
      findByComponentId(children, "AppSwitcher") ??
      findByComponentId(children, "Launchpad");

    const notifications = findByComponentId(children, "AppHeaderNotifications");
    const fontSize = findByComponentId(children, "AppHeaderFontSize");

    const profile =
      findByComponentId(children, "ProfilePopover") ??
      findByComponentId(children, "AppHeaderProfile");

    const title = mobileTitleContent(children);

    return (
      <header
        ref={rootRef}
        className={cn(
          headerClassNames,
          "nova-app-header--mobile",
          className,
        )}
        {...props}
      >
        <button
          type="button"
          className="nova-app-header__menu-btn"
          aria-label="Open menu"
          aria-expanded={sidebar.open}
          aria-controls={sidebar.sidebarId}
          onClick={sidebar.toggle}
        >
          <ListIcon size={22} weight="duotone" aria-hidden />
        </button>
        {title.length > 0 ? (
          <div className="nova-app-header__mobile-title">
            {title}
          </div>
        ) : null}
        {/* Phones keep every action in the bar at a compact size. Search is
            one icon that opens a full-screen search. */}
        {actions ?? (
          <div className="nova-app-header__right">
            {search
              ? cloneElement(search, {
                  fullscreen: true,
                })
              : null}
            {fontSize}
            {appSwitcher}
            {notifications}
            {profile}
          </div>
        )}
      </header>
    );
  }

  return (
    <header ref={rootRef} className={cn(headerClassNames, className)} {...props}>
      {children}
    </header>
  );
};

const AppHeaderActionsBase = ({
  className,
  children,
  ...props
}: AppHeaderActionsProps) => {
  return (
    <div
      className={cn("nova-app-header__right", className)}
      {...props}
    >
      {children}
    </div>
  );
};

const AppHeaderBrandingBase = ({
  className,
  logo,
  title,
  subtitle,
  children,
}: AppHeaderBrandingProps) => {
  return (
    <div
      className={cn(
        "nova-app-header__branding",
        className,
      )}
    >
      {logo && (
        <span className="nova-app-header__branding-logo">
          {logo}
        </span>
      )}
      {children ?? (
        <span className="nova-app-header__branding-text">
          {title && (
            <span className="nova-app-header__branding-title">
              {title}
            </span>
          )}
          {title && subtitle && (
            <span
              className="nova-app-header__branding-sep"
              aria-hidden
            >
              -
            </span>
          )}
          {subtitle && (
            <span className="nova-app-header__branding-subtitle">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </div>
  );
};

export const AppHeader = /* @__PURE__ */ withComponentId(
  AppHeaderBase,
  "AppHeader",
);

export const AppHeaderActions = /* @__PURE__ */ withComponentId(
  AppHeaderActionsBase,
  "AppHeaderActions",
);

export const AppHeaderBranding = /* @__PURE__ */ withComponentId(
  AppHeaderBrandingBase,
  "AppHeaderBranding",
);

/**
 * Scroll state for the 2.4 shell. `compact` shrinks the plain header from
 * its tall resting height once scrolled past the very top; `contextVisible`
 * fades the page title context in later, only once scrolled deep enough to
 * have covered the page title itself (past the tall header plus its gap).
 * Listens in the capture phase so scrolls inside inner containers (e.g. the
 * layout body, which owns the page scroll in the default shell) are seen
 * too: those never reach window as bubbled events and leave window.scrollY
 * at 0. Initial state is "at top", so server and first-client renders agree.
 */
// Hysteresis: each state turns on past one depth and off only below a lower
// one. The gap is wider than the header's height change (100px to 68.5px), so
// the scroll offset that shifts when the header resizes cannot flip it back.
const COMPACT_ON_DEPTH = 40;

const COMPACT_OFF_DEPTH = 4;

const CONTEXT_ON_DEPTH = 64;

const CONTEXT_OFF_DEPTH = 32;

// After a flip, hold for longer than the 200ms height transition, then
// re-read the settled position once.
const HEADER_SCROLL_SETTLE_MS = 300;

function useHeaderScroll(
  enabled: boolean,
  rootRef: React.RefObject<HTMLElement | null>,
) {
  const [compact, setCompact] = useState(false);
  const [contextVisible, setContextVisible] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let compactNow = false;
    let contextNow = false;
    let lockedUntil = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const readDepth = () => {
      let depth = window.scrollY;
      let node = rootRef.current?.parentElement ?? null;

      while (node) {
        if (node.scrollTop > depth) depth = node.scrollTop;
        node = node.parentElement;
      }

      return depth;
    };

    const check = () => {
      const now = Date.now();

      if (now < lockedUntil) {
        // Mid-transition: re-check once the header has settled.
        if (settleTimer === undefined) {
          settleTimer = setTimeout(() => {
            settleTimer = undefined;
            check();
          }, lockedUntil - now);
        }

        return;
      }

      const depth = readDepth();

      const nextCompact = compactNow
        ? depth > COMPACT_OFF_DEPTH
        : depth > COMPACT_ON_DEPTH;

      const nextContext = contextNow
        ? depth >= CONTEXT_OFF_DEPTH
        : depth >= CONTEXT_ON_DEPTH;

      if (nextCompact === compactNow && nextContext === contextNow) return;
      compactNow = nextCompact;
      contextNow = nextContext;
      setCompact(nextCompact);
      setContextVisible(nextContext);
      lockedUntil = now + HEADER_SCROLL_SETTLE_MS;
    };

    check();
    window.addEventListener("scroll", check, { capture: true, passive: true });

    return () => {
      window.removeEventListener("scroll", check, { capture: true });
      clearTimeout(settleTimer);
    };
  }, [enabled, rootRef]);

  return { compact, contextVisible };
}
