import { ListIcon, XIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type {
  ErrorScreenAction,
  ErrorScreenProps,
  ErrorScreenVariant,
} from "../../types/error-screen";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { useInsideMainLandmark } from "../app-layout/main-landmark";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { ERROR_SCREEN_LABELS } from "./labels";
import { useBrand } from "../theme/BrandProvider";
import forbiddenArt from "./assets/illustrations/forbidden.png?no-inline";
import maintenanceArt from "./assets/illustrations/maintenance.png?no-inline";
import notFoundArt from "./assets/illustrations/not-found.png?no-inline";
import offlineArt from "./assets/illustrations/offline.png?no-inline";
import serverErrorArt from "./assets/illustrations/server-error.png?no-inline";
import sessionExpiredArt from "./assets/illustrations/session-expired.png?no-inline";
import "./styles/error-screen.css";

type BuiltIn = "home" | "reload";

interface VariantAction {
  label: string;
  /** What the button does when the app gives it nothing: go home, or reload. */
  builtIn?: BuiltIn;
}

interface VariantSpec {
  badge: string;
  title: string;
  description: string;
  art: string;
  primary: VariantAction;
  /** Shown only when the app supplies an action, unless it has a built-in one. */
  secondary?: VariantAction;
}

const VARIANTS: Record<ErrorScreenVariant, VariantSpec> = {
  "not-found": {
    badge: "Error 404",
    title: "Page not found",
    description: "This page does not exist or has moved.",
    art: notFoundArt,
    primary: { label: "Go home", builtIn: "home" },
    secondary: { label: "Search" },
  },
  "server-error": {
    badge: "Error 500",
    title: "Unexpected error",
    description: "The service returned an error. Try again later.",
    art: serverErrorArt,
    primary: { label: "Try again", builtIn: "reload" },
    secondary: { label: "Go home", builtIn: "home" },
  },
  forbidden: {
    badge: "Error 403",
    title: "Access denied",
    description: "Access to this page is restricted.",
    art: forbiddenArt,
    primary: { label: "Go to dashboard", builtIn: "home" },
    secondary: { label: "Request access" },
  },
  maintenance: {
    badge: "Error 503",
    title: "Down for maintenance",
    description: "We’ll be back shortly.",
    art: maintenanceArt,
    primary: { label: "Refresh", builtIn: "reload" },
    secondary: { label: "Service status" },
  },
  offline: {
    badge: "Network error",
    title: "You’re offline",
    description: "The connection failed. Try again.",
    art: offlineArt,
    primary: { label: "Try again", builtIn: "reload" },
  },
  "session-expired": {
    badge: "Signed out",
    title: "Session expired",
    description: "Sign in again to continue.",
    art: sessionExpiredArt,
    // A reload goes back through the app's sign-in guard.
    primary: { label: "Sign in", builtIn: "reload" },
  },
};

interface ResolvedAction {
  label: ReactNode;
  onClick?: () => void;
  href?: string;
}

/** The app's action over the variant's: the app's label and behaviour win, the variant fills the gaps. */
function resolveAction(
  given: ErrorScreenAction | undefined,
  fallback: VariantAction | undefined,
  homeHref: string,
): ResolvedAction | null {
  if (!given && !fallback) return null;

  const label = given?.label ?? fallback?.label;

  if (given?.onClick || given?.href) return { label, onClick: given.onClick, href: given.href };

  if (fallback?.builtIn === "home") return { label, href: homeHref };

  if (fallback?.builtIn === "reload") return { label, onClick: () => window.location.reload() };

  // No behaviour from the app and none built in: a button that does nothing is not shown.
  return null;
}

function ActionButton({
  action,
  emphasis,
  className,
}: {
  action: ResolvedAction;
  emphasis: "primary" | "secondary";
  className?: string;
}) {
  const classes = cn(
    "nova-error-screen__button",
    `nova-error-screen__button--${emphasis}`,
    className,
  );

  if (action.href) {
    return (
      <a className={classes} href={action.href} onClick={action.onClick}>
        {action.label}
      </a>
    );
  }

  return (
    <button type="button" className={classes} onClick={action.onClick}>
      {action.label}
    </button>
  );
}

/**
 * The one error page: not found, server error, access denied, maintenance,
 * offline and session expired. Each variant brings its illustration, badge,
 * wording and buttons, side by side on desktop and stacked on phones. Short
 * screens scroll when the message and controls need more space.
 */
export const ErrorScreen = /* @__PURE__ */ forwardRef<HTMLElement, ErrorScreenProps>(
  function ErrorScreen(
    {
      variant = "server-error",
      as,
      badge,
      title,
      description,
      reference,
      note,
      primaryAction,
      secondaryAction,
      logoSrc: logoSrcProp,
      logoAlt: logoAltProp,
      logoText: logoTextProp,
      logoHref = "/",
      navItems,
      hideHeader = false,
      copyright,
      helpLabel = "Need help?",
      helpLinkLabel = ERROR_SCREEN_LABELS.helpLink,
      helpHref,
      focusOnMount = true,
      code: _code,
      primaryLabel,
      onPrimary,
      secondaryLabel,
      onSecondary,
      onSignOut,
      signOutLabel: _signOutLabel,
      backgroundImage: _backgroundImage,
      noAnimate,
      actions,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const spec = VARIANTS[variant];
    const brand = useBrand();
    // Unset, the logo is the brand's seal, which has a variant for each theme. A logo the app supplies is shown as given.
    const builtInLogo = logoSrcProp === undefined;
    const logoSrc = builtInLogo ? brand.seal.light || null : logoSrcProp;
    const logoAlt = logoAltProp ?? brand.name;
    const logoText = logoTextProp === undefined ? brand.name : logoTextProp;
    // One main landmark per page: inside AppBody the screen is a labelled region of it.
    const insideMain = useInsideMainLandmark();
    const Root = as ?? (insideMain ? "section" : "main");
    const titleId = useId();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const headerRef = useRef<HTMLElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
      if (focusOnMount) headingRef.current?.focus({ preventScroll: true });
    }, [focusOnMount, variant]);

    useEffect(() => {
      if (!menuOpen || !headerRef.current) return;

      const observer = new ResizeObserver(() => {
        if (!menuButtonRef.current?.getClientRects().length) setMenuOpen(false);
      });

      observer.observe(headerRef.current);

      return () => observer.disconnect();
    }, [menuOpen]);

    // The pre-2.4.8 props still work when the new ones are not given.
    const legacyPrimary =
      primaryLabel !== undefined || onPrimary ? { label: primaryLabel, onClick: onPrimary } : undefined;

    const legacySecondary =
      secondaryLabel !== undefined || onSecondary || onSignOut
        ? { label: secondaryLabel ?? "Sign out", onClick: onSecondary ?? onSignOut }
        : undefined;

    const primary = resolveAction(primaryAction ?? legacyPrimary, spec.primary, logoHref);

    const secondary =
      secondaryAction === null
        ? null
        : resolveAction(secondaryAction ?? legacySecondary, spec.secondary, logoHref);

    const year = new Date().getFullYear();

    return (
      <Root
        ref={ref}
        aria-labelledby={titleId}
        data-variant={variant}
        className={cn("nova-error-screen", classNames?.root, className)}
        {...noAnimateProps(noAnimate)}
        {...props}
      >
        {/* Inside an app shell the shell's header already carries the brand. */}
        {hideHeader ? null : (
          <header ref={headerRef} className={cn("nova-error-screen__header", classNames?.header)}>
            {/* A brand with no logo still shows its name. */}
            {logoSrc || (builtInLogo && logoText) ? (
              <a href={logoHref} className="nova-error-screen__logo-link">
                {logoSrc ? (
                <img
                  className={cn(
                    "nova-error-screen__logo",
                    builtInLogo && "nova-error-screen__logo--light",
                    classNames?.logo,
                  )}
                  src={logoSrc}
                  alt={logoText ? "" : logoAlt}
                  draggable={false}
                />
                ) : null}
                {builtInLogo && logoSrc ? (
                  <img
                    className={cn("nova-error-screen__logo nova-error-screen__logo--dark", classNames?.logo)}
                    src={brand.seal.dark}
                    alt={logoText ? "" : logoAlt}
                    draggable={false}
                  />
                ) : null}
                {logoText ? (
                  <span className="nova-error-screen__wordmark">{logoText}</span>
                ) : null}
              </a>
            ) : (
              <span />
            )}
            {navItems && navItems.length > 0 ? (
              <>
                <nav aria-label="Main" className={cn("nova-error-screen__nav", classNames?.nav)}>
                  {navItems.map((item) => (
                    <a key={`${item.href}-${item.label}`} href={item.href} className="nova-error-screen__nav-link">
                      {item.label}
                    </a>
                  ))}
                </nav>
                <Popover open={menuOpen} onOpenChange={setMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      ref={menuButtonRef}
                      type="button"
                      className="nova-error-screen__menu-button"
                      aria-label={menuOpen ? "Close menu" : "Open menu"}
                    >
                      {menuOpen ? <XIcon size={24} aria-hidden /> : <ListIcon size={24} aria-hidden />}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    aria-label={ERROR_SCREEN_LABELS.navigation}
                    align="end"
                    sideOffset={8}
                    className="nova-error-screen__menu"
                    noAnimate={noAnimate}
                    onCloseAutoFocus={(event) => {
                      if (menuButtonRef.current?.getClientRects().length) return;

                      event.preventDefault();
                      headerRef.current?.querySelector<HTMLAnchorElement>(".nova-error-screen__nav-link")?.focus({ preventScroll: true });
                    }}
                  >
                    <nav aria-label="Main" className="nova-error-screen__menu-list">
                      {navItems.map((item) => (
                        <a key={`${item.href}-${item.label}`} href={item.href} className="nova-error-screen__menu-link" onClick={() => setMenuOpen(false)}>
                          {item.label}
                        </a>
                      ))}
                    </nav>
                  </PopoverContent>
                </Popover>
              </>
            ) : null}
          </header>
        )}

        <div className={cn("nova-error-screen__body", classNames?.body)}>
          <div className={cn("nova-error-screen__message", classNames?.message)}>
            <span className={cn("nova-error-screen__badge", classNames?.badge)}>
              {badge ?? spec.badge}
            </span>
            <h1
              ref={headingRef}
              id={titleId}
              tabIndex={-1}
              className={cn("nova-error-screen__title", classNames?.title)}
            >
              {title ?? spec.title}
            </h1>
            <p className={cn("nova-error-screen__description", classNames?.description)}>
              {description ?? spec.description}
            </p>
            {reference ? (
              <p className={cn("nova-error-screen__detail", classNames?.detail)}>
                {`Ref: ${reference}`}
              </p>
            ) : null}
            {note ? (
              <p
                className={cn(
                  "nova-error-screen__detail nova-error-screen__detail--note",
                  classNames?.detail,
                )}
              >
                {note}
              </p>
            ) : null}
            <div className={cn("nova-error-screen__actions", classNames?.actions)}>
              {actions ?? (
                <>
                  {primary ? (
                    <ActionButton
                      action={primary}
                      emphasis="primary"
                      className={classNames?.primaryButton}
                    />
                  ) : null}
                  {secondary ? (
                    <ActionButton
                      action={secondary}
                      emphasis="secondary"
                      className={classNames?.secondaryButton}
                    />
                  ) : null}
                </>
              )}
            </div>
          </div>

          <div className={cn("nova-error-screen__illustration", classNames?.illustration)}>
            <img src={spec.art} alt="" draggable={false} className="nova-error-screen__art" />
          </div>
        </div>

        <footer className={cn("nova-error-screen__footer", classNames?.footer)}>
          <p className="nova-error-screen__copyright">
            {copyright ?? `© ${year} ${brand.name}`}
          </p>
          {helpHref ? (
            <p className="nova-error-screen__help">
              <span>{helpLabel}</span>
              <a href={helpHref} className="nova-error-screen__help-link">
                {helpLinkLabel}
              </a>
            </p>
          ) : null}
        </footer>
      </Root>
    );
  },
);
