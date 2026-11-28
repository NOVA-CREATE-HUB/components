import type { CSSProperties, ReactElement, ReactNode, RefObject } from "react";
import type { LaunchpadIconTile, LaunchpadIconTileProps } from "../components/launchpad/LaunchpadIconTile";
import type { SystemLaunchpadIcon, SystemLaunchpadIconProps } from "../components/launchpad/SystemLaunchpadIcon";

/** The directorate that owns a system. Tabs are built from the directorates present in `apps`. */
export interface LaunchpadDirectorate {
  /** Stable identifier, such as the directorate code */
  id: string;
  /** Full name, shown as the tab's tooltip */
  name: string;
  /** Short label for the tab strip, such as the code. Falls back to `name`. */
  shortName?: string;
}

export interface LaunchpadApp {
  /** Unique identifier for the app */
  id: string;
  /** Display name shown below the icon */
  name: string;
  /**
   * Icon tile — must be a `SystemLaunchpadIcon` (auto-generated initials
   * tile) or a `LaunchpadIconTile` (custom glyph on the same tile system).
   * This is a closed set on purpose: every app's icon renders on the shared
   * 9-gradient / 9-overlay tile system, so a raw image URL, emoji, or
   * arbitrary node can't be used to opt an app out of the design system's
   * visual language.
   */
  icon:
    | ReactElement<LaunchpadIconTileProps, typeof LaunchpadIconTile>
    | ReactElement<SystemLaunchpadIconProps, typeof SystemLaunchpadIcon>;
  /** URL to navigate to when the app is selected */
  href?: string;
  /** Custom click handler (called before navigation if href is set) */
  onClick?: (app: LaunchpadApp) => void;
  /** Whether the app is disabled */
  disabled?: boolean;
  /** Accessible explanation for an unavailable app, without a visible icon overlay. */
  disabledReason?: string;
  /**
   * A short text label on the tile, such as the reader's role in that system ("Approver", "3 roles"). For a count of
   * things waiting for the reader, use `count`.
   */
  badge?: string;
  /**
   * The directorate that owns the system. When any app carries one, the
   * Launchpad shows a tab per directorate present. Apps without one are
   * listed under "Other".
   */
  directorate?: LaunchpadDirectorate;
  /**
   * Alerts or actions waiting for the reader in this system. Shown as a
   * count on the tile, capped at "99+". Zero and undefined show nothing.
   */
  count?: number;
}

export interface LaunchpadProps {
  /**
   * Apps to display. The popover grid is capped at 9 (see design note on
   * the component); when `apps.length` exceeds the cap, the extras are not
   * rendered in the grid and a muted "See more" line appears under the
   * grid. Clicking that line, or the top-right expand button, opens a
   * scaled-up modal showing every app in `apps`, uncapped. On a phone
   * (640px and narrower) it instead grows the panel itself to show every
   * app, up to the height of the page, and scrolls from there.
   */
  apps: LaunchpadApp[];
  /** Shows a loading state (spinner only) in the panel instead of the grid */
  loading?: boolean;
  /** Controlled open state */
  open?: boolean;
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Called when an app is selected (from the grid or the "See all" expanded view) */
  onAppSelect?: (app: LaunchpadApp) => void;
  /** Replaces the built-in icon; triggerAsChild composes one whole button with its own name. */
  trigger?: ReactNode;
  /** Opens the popover or its existing expanded Modal. Fullscreen fills phones only; desktop retains the inset Modal. */
  presentation?: "popover" | "expanded" | "fullscreen";
  /** Composes one supplied trigger element, preserving its name, handlers and sizing. */
  triggerAsChild?: boolean;
  /** Omits the trigger for an expanded/fullscreen dialog controlled through open/onOpenChange. */
  hideTrigger?: boolean;
  /** Focus destination after dismissal, especially when the internal trigger is hidden. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** Additional CSS class for the root container */
  className?: string;
  /** Inline styles for the root container */
  style?: CSSProperties;
  /**
   * Shows the decorative brand strip along the bottom of the expanded
   * "See all" modal.
   * @default true
   */
  showBrandStrip?: boolean;
  /** Opens and closes the panel without the enter and exit motion. */
  noAnimate?: boolean;
  /**
   * Scopes the saved layout (tile order, folders and the systems already seen)
   * to one reader, so two people on one browser keep separate layouts. Pass
   * the signed-in user's id. The storage key itself is the library's.
   */
  userKey?: string;
}

export interface UseLaunchpadOptions {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface UseLaunchpadReturn {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  close: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  panelRef: React.RefObject<HTMLDivElement | null>;
}
