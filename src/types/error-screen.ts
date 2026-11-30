import type { HTMLAttributes, ReactNode } from "react";

/**
 * Which error the page explains. Each one fixes its illustration, badge,
 * wording and default buttons, so every product shows the same page for the
 * same failure.
 */
export type ErrorScreenVariant =
  | "not-found"
  | "server-error"
  | "forbidden"
  | "maintenance"
  | "offline"
  | "session-expired";

export interface ErrorScreenAction {
  /** Defaults to the variant's own wording for that button. */
  label?: ReactNode;
  /** Called on press. */
  onClick?: () => void;
  /** Renders a link instead, for a plain navigation. */
  href?: string;
}

export interface ErrorScreenNavItem {
  label: string;
  href: string;
}

export interface ErrorScreenClassNames {
  root?: string;
  header?: string;
  logo?: string;
  nav?: string;
  body?: string;
  message?: string;
  badge?: string;
  title?: string;
  description?: string;
  detail?: string;
  actions?: string;
  primaryButton?: string;
  secondaryButton?: string;
  illustration?: string;
  footer?: string;
}

export interface ErrorScreenProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Which error. Default `"server-error"`. */
  variant?: ErrorScreenVariant;
  /**
   * The root element. Default `"main"`, or `"section"` inside AppLayout's
   * `AppBody`, which already renders the page's one `<main>`.
   */
  as?: "main" | "section";
  /** Replaces the variant's badge, e.g. "Error 404". */
  badge?: ReactNode;
  /** Replaces the variant's headline. */
  title?: ReactNode;
  /** Replaces the variant's sentence under the headline. */
  description?: ReactNode;
  /** A reference for support, shown as "Ref: …". Meant for `server-error`. */
  reference?: string;
  /** A short note in a chip, e.g. "Back by 18:00 GMT" for `maintenance`. */
  note?: ReactNode;
  /** The filled button. Defaults to the variant's own (Go home, Try again, Sign in…). */
  primaryAction?: ErrorScreenAction;
  /** The outline button. Defaults to the variant's own; `null` removes it. */
  secondaryAction?: ErrorScreenAction | null;
  /** Logo URL in the header. Defaults to the brand's seal (see `BrandProvider`); `null` hides it. */
  logoSrc?: string | null;
  /** Alt text for the logo. Defaults to the brand name. */
  logoAlt?: string;
  /** The wordmark beside the seal. Defaults to the brand name; `null` shows the seal alone, named by `logoAlt`. */
  logoText?: string | null;
  /** Where the logo goes. Default "/". */
  logoHref?: string;
  /** Links in the header. Collapse behind a menu button on a phone. */
  navItems?: ErrorScreenNavItem[];
  /**
   * Omits the brand row (logo, wordmark and `navItems`). Set it when the
   * screen renders inside an app shell whose header already shows the brand.
   * Default false.
   */
  hideHeader?: boolean;
  /** Footer line. Default "© <year> <brand name>". */
  copyright?: ReactNode;
  /** Default "Need help?". */
  helpLabel?: ReactNode;
  /** Default "Contact helpdesk". */
  helpLinkLabel?: ReactNode;
  /** Where the help link goes. The help line is hidden without it. */
  helpHref?: string;
  /** Moves focus to the heading on mount so screen readers announce the error. Default true. */
  focusOnMount?: boolean;
  /** @deprecated The code is part of the badge now (`badge`, or the variant's own). Ignored. */
  code?: ReactNode;
  /** @deprecated Use `primaryAction`. Still honoured when `primaryAction` is not set. */
  primaryLabel?: ReactNode;
  /** @deprecated Use `primaryAction`. Still honoured when `primaryAction` is not set. */
  onPrimary?: () => void;
  /** @deprecated Use `secondaryAction`. Still honoured when `secondaryAction` is not set. */
  secondaryLabel?: ReactNode;
  /** @deprecated Use `secondaryAction`. Still honoured when `secondaryAction` is not set. */
  onSecondary?: () => void;
  /** @deprecated Use `variant="session-expired"` and its Sign in action. Becomes the secondary action when set. */
  onSignOut?: () => void;
  /** @deprecated Ignored. */
  signOutLabel?: ReactNode;
  /** @deprecated Every variant has its own illustration. Ignored. */
  backgroundImage?: string;
  /** Renders still: no entrance motion. */
  noAnimate?: boolean;
  /** Replaces both buttons with your own actions. */
  actions?: ReactNode;
  classNames?: ErrorScreenClassNames;
  className?: string;
}
