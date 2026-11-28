import type { HTMLAttributes, ReactNode } from "react";

export interface LoginScreenClassNames {
  root?: string;
  frame?: string;
  image?: string;
  scrim?: string;
  headline?: string;
  title?: string;
  subtitle?: string;
  panel?: string;
  panelTitle?: string;
  panelDescription?: string;
  loginButton?: string;
  loader?: string;
  footnote?: string;
  help?: string;
  links?: string;
  pattern?: string;
  swipe?: string;
}

/** A link in the split panel's footer or its help line. */
export interface LoginScreenLink {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
}

/** The one layout. The glass variant was removed in 2.4.8. */
export type LoginScreenVariant = "split";

export interface LoginScreenProps<TResult = void> extends Omit<
  HTMLAttributes<HTMLElement>,
  "title"
> {
  /**
   * @deprecated There is one layout: the artwork on the left under the fixed
   * NOVA CREATE HUB logo, and a navy panel on the right with the Adinkra pattern, help
   * line and footer links. Ignored.
   */
  variant?: LoginScreenVariant;
  /** Large headline at the bottom left of the artwork. */
  title?: ReactNode;
  /** Line under the headline. */
  subtitle?: ReactNode;
  /** Background artwork URL. Without it the frame renders a plain dark surface. */
  backgroundImage?: string;
  /** Alt text for the artwork. Empty by default because it is decorative. */
  backgroundImageAlt?: string;
  /** Heading inside the panel. */
  panelTitle?: ReactNode;
  /** Paragraph under the panel heading. */
  panelDescription?: ReactNode;
  /** Label of the sign-in button. */
  loginLabel?: ReactNode;
  /** Small print under the button. */
  footnote?: ReactNode;
  /**
   * Called when the sign-in button is pressed. The button then shows the dots
   * loader until you unmount the screen (sign-in done) or, if you return a
   * promise, until that promise rejects.
   */
  onLogin?: () => void | Promise<TResult>;
  /** Controls the loader yourself. Leave it unset to let a press start it. */
  loading?: boolean;
  /** Colour of the three loader dots. Defaults to white. */
  loaderColor?: string;
  /** Screen-reader text announced while signing in. */
  loadingLabel?: string;
  /** Disables the sign-in button. */
  loginDisabled?: boolean;
  /**
   * Why the last sign-in failed, shown as an error toast each time it is set
   * and the button comes back. Needs the app's `Toaster`. `null` or unset shows nothing.
   */
  error?: string | null;
  /** Split only: the pattern laid over the navy panel. Defaults to the NOVA CREATE HUB Adinkra pattern; `null` hides it. */
  patternImage?: string | null;
  /** Split only: text before the help link. Default "Need help?". */
  helpLabel?: ReactNode;
  /** Split only: the swipe hint label shown under the hand on phones, also its accessible name. Default "Swipe up to sign in". */
  scrollLabel?: string;
  /** Split only: the help link, for example the Service Desk. Hidden when unset. */
  helpLink?: LoginScreenLink;
  /** Split only: footer links such as Security Notice, Accessibility, Privacy Policy. */
  links?: LoginScreenLink[];
  classNames?: LoginScreenClassNames;
  className?: string;
}
