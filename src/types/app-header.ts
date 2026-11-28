import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { RoleSelect } from "../components/role-select/RoleSelect";
import type { RoleSelectProps } from "./role-select";
import type { AppUser } from "./profile-popover";

export interface AppHeaderProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: ReactNode;
  /**
   * Visual style.
   * - `"default"`: subtle rounded panel surface.
   * - `"plain"`: square edges, page surface, a single hairline along the bottom
   *   and ordinary text: the top bar of the default `AppLayout`, sitting beside
   *   a `Sidebar variant="primary"` rail.
   * - `"primary"`: square edges, primary background, on-primary text.
   */
  variant?: "default" | "plain" | "primary";
  /**
   * @deprecated No longer rendered. Phones keep every header action in the
   * bar at a compact size (search opens full screen), so there is no "More
   * actions" menu to name. Accepted for backward compatibility; no effect.
   */
  overflowLabel?: string;
}

export interface AppHeaderActionsProps {
  className?: string;
  children?: ReactNode;
}

export interface AppHeaderBrandingProps {
  className?: string;
  /** Inline logo node (e.g. an <img> or icon). */
  logo?: ReactNode;
  /** Main title text, rendered bold. */
  title?: ReactNode;
  /** Secondary text, rendered larger but not bold. */
  subtitle?: ReactNode;
  /** Custom content, overrides title/subtitle rendering. */
  children?: ReactNode;
}

export interface AppHeaderSearchItem {
  value: string;
  /** Rendered content — string or custom JSX. */
  label: ReactNode;
  onSelect?: () => void;
}

export interface AppHeaderSearchDataGroup {
  heading?: string;
  items: AppHeaderSearchItem[];
  loading?: boolean;
  loadingLabel?: string;
}

export interface AppHeaderSearchProps {
  className?: string;
  placeholder?: string;
  /** Data groups rendered as CommandGroup elements. Drive from tanstack query. */
  data?: AppHeaderSearchDataGroup[];
  /** Debounced search callback (300ms). */
  onSearch?: (value: string) => void;
  /** Show "no results" empty state. */
  showEmpty?: boolean;
  emptyLabel?: string;
  /** Accessible label for the search input. */
  label?: string;
  children?: ReactNode;
  /**
   * Collapse to an icon button that expands into the field on click.
   * The button swaps itself for the field — siblings (e.g. a title) are
   * untouched. Escape or the close button collapses and clears.
   */
  collapsible?: boolean;
  /** Controlled collapsed state (only with `collapsible`). */
  collapsed?: boolean;
  /** Uncontrolled initial collapsed state (default true). */
  defaultCollapsed?: boolean;
  /** Called when the collapsed state changes. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Accessible label for the expand button. Defaults to "Open search". */
  expandLabel?: string;
  /**
   * Groups shown under the field while nothing is typed (recent pages,
   * shortcuts). Hidden once the user types; `data` takes over from there.
   */
  suggestions?: AppHeaderSearchDataGroup[];
  /**
   * Render as an icon button that opens search over the whole screen: the
   * field pinned at the top, suggestions and results scrolling underneath.
   * AppHeader turns this on for phones; set it yourself to force it.
   */
  fullscreen?: boolean;
  /** Accessible label for the full-screen close button. Defaults to "Close search". */
  closeLabel?: string;
  /**
   * @deprecated No longer rendered. The expanded field collapses on blur or
   * Escape instead of a close button; this prop is accepted for backward
   * compatibility but has no effect.
   */
  collapseLabel?: string;
}

export interface AppHeaderNotificationFilter {
  value: string;
  label: ReactNode;
}

export interface AppHeaderNotificationsProps {
  className?: string;
  children?: ReactNode;
  /** Show loading skeleton state */
  loading?: boolean;
  /** Accessible label for the loading state */
  loadingLabel?: string;
  /**
   * Unread count shown on the bell's badge. Defaults to the number of
   * `AppHeaderNotificationItem` children marked `unread`; pass it when the
   * server knows a total larger than the items rendered.
   */
  count?: number;
  /** Show the unread badge on the bell (default true). Hidden while loading or at 0. */
  showBadge?: boolean;
  /** Heading at the top of the panel. Default: "All notifications". */
  title?: string;
  /** Panel width. A number is pixels. Default: 360px. */
  width?: number | string;
  /** Panel alignment against the bell. Default: "end". */
  align?: "start" | "center" | "end";
  /**
   * Your own filter tabs, for example All, Requests and Unread. With them the
   * panel renders the tabs and reports the choice; you pass the matching items
   * as children. Without them the panel offers All and Unread and filters the
   * items itself by `unread`.
   */
  filters?: AppHeaderNotificationFilter[];
  /** The active filter's value (controlled). */
  filter?: string;
  /** Called with the filter the user picks. */
  onFilterChange?: (value: string) => void;
  /** Adds a "Mark all as read" action beside the filters. */
  onMarkAllRead?: () => void;
  /** Label of the mark-all action. Default: "Mark all as read". */
  markAllReadLabel?: string;
  /**
   * Adds a search button to the title row. Pressing it swaps the row for a
   * focused search field. Called with the query once typing pauses, and with
   * "" when the search is closed.
   */
  onSearch?: (query: string) => void;
  /** Placeholder and accessible name of the search field. Default: "Search notifications". */
  searchLabel?: string;
  /**
   * More notifications exist than the ones passed. A `DotsLoader` is rendered
   * at the end of the list and `onLoadMore` is called as it scrolls into view.
   */
  hasMore?: boolean;
  /** Fetch the next page and pass the new items as children. Called when the loader scrolls into view. */
  onLoadMore?: () => void;
  /** A page is being fetched: `onLoadMore` is not called again until it clears. */
  loadingMore?: boolean;
  /** Accessible label for the loader at the end of the list. Default: "Loading more notifications". */
  loadingMoreLabel?: string;
  /** Opens and closes the panel without the enter and exit motion. */
  noAnimate?: boolean;
  /** Called with true when the panel opens and false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Empty-list sentence for the active filter. A search with no match keeps its own sentence.
   * Shown on any empty tab, so pass it only while the tab it describes is active.
   * Needs filters (tabs) or recognised items; ignored in a panel without tabs.
   */
  emptyLabel?: string;
  /**
   * Adds a "View all notifications" link pinned to the bottom of the panel, visible
   * however far the list scrolls. Called when it is pressed; the panel closes.
   * For an app with a full notifications page.
   */
  onViewAll?: () => void;
  /** The same link as an anchor to this URL, for an app that navigates by link. */
  viewAllHref?: string;
  /** Text of the view-all link. Default: "View all notifications". */
  viewAllLabel?: string;
}

export interface AppHeaderNotificationGroupProps {
  /** Group heading, for example "Today" or "Earlier". */
  label: ReactNode;
  /** Icon before the heading. Defaults to the notification bell. */
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export interface AppHeaderFontSizeClassNames {
  root?: string;
  content?: string;
  title?: string;
  option?: string;
}

export interface AppHeaderFontSizeProps {
  className?: string;
  classNames?: AppHeaderFontSizeClassNames;
  /** Accessible label for the trigger (default: "Accessibility") */
  label?: string;
  /** Heading shown at the top of the panel (default: "Accessibility") */
  title?: string;
  /** Opens and closes the popover without the enter and exit motion. */
  noAnimate?: boolean;
  /** Leaves out the Light, Dark and System tabs, for an app whose theme is pinned. */
  hideAppearance?: boolean;
  /**
   * Where the control sits. `"auto"` (default) keeps it in the header and floats it on a
   * phone. `"floating"` floats it at every screen size, inside or outside `AppHeader` and
   * `AppLayout`. `"header"` never floats. A floating button is dragged to one of six snap
   * points (the corners and the middle of the left and right edges), remembered on this device.
   */
  placement?: "auto" | "floating" | "header";
  /** Snap point a floating button starts at before the person moves it. Default: "bottom-right". */
  defaultAnchor?: FloatingAnchor;
}

/** A snap point of the floating accessibility button: a corner or the middle of the left or right edge. */
export type FloatingAnchor =
  | "top-left"
  | "top-right"
  | "left"
  | "right"
  | "bottom-left"
  | "bottom-right";

export interface AppHeaderNotificationItemClassNames {
  root?: string;
  icon?: string;
  dot?: string;
  body?: string;
  title?: string;
  text?: string;
  time?: string;
}

export interface AppHeaderNotificationItemProps extends Omit<
  // HTMLElement, not HTMLDivElement: a clickable row renders as a <button> and a
  // read-only one as a <div>, so the props have to fit both.
  HTMLAttributes<HTMLElement>,
  "onClick" | "title"
> {
  /** Bold heading of the card. Without it, `text` is the heading. */
  title?: ReactNode;
  /** Notification message, shown under the title and held to two lines */
  text: ReactNode;
  /** Relative/formatted time string (e.g. "2m ago") */
  time?: ReactNode;
  /** Icon before the message. Defaults to the notification bell, never an empty gap. */
  icon?: ReactNode;
  /** Shows the unread dot beside the time (default false) */
  unread?: boolean;
  /** Called when the row is clicked. Setting it renders the row as a real <button>, so Enter and Space work natively. */
  onClick?: () => void;
  classNames?: AppHeaderNotificationItemClassNames;
  className?: string;
}

// ── AppHeaderProfile (deprecated — use ProfilePopover directly) ──

/**
 * @deprecated Use `ProfilePopover` directly (pass `user`/`variant` for the same trigger).
 * `AppHeaderProfile` is kept as a thin wrapper for backward compatibility and receives no
 * further features, but it isn't going away — see the [migration guide](/docs/migration-v2).
 */
export interface AppHeaderProfileProps {
  user: AppUser;
  /** Extra composable content rendered below "Help & Support" — only a `RoleSelect` element is accepted */
  children?: ReactElement<RoleSelectProps, typeof RoleSelect>;
  className?: string;
  /**
   * Render variant for the header trigger row.
   * "full" shows avatar + name/role + chevron.
   * "avatar" shows only the avatar (no name/role/chevron).
   * Both open the same `ProfilePopover` menu on click.
   */
  variant?: "full" | "avatar";
  /**
   * @deprecated No longer rendered. `ProfilePopover`'s header now always shows a built-in
   * light/dark theme toggle when a `ThemeProvider` is present, and nothing when it isn't —
   * this prop is accepted for backward compatibility but has no effect.
   */
  headerAction?: ReactNode;
  /** Show shimmering skeleton placeholders instead of the avatar/name/role, in both the trigger and the opened popover */
  loading?: boolean;
  /** Accessible label announced while loading (default: "Loading profile") */
  loadingLabel?: string;
  /** Called when "My Profile" is clicked */
  onProfileClick?: () => void;
  /** Called when "Account Settings" is clicked */
  onSettingsClick?: () => void;
  /** Called when "Help & Support" is clicked */
  onHelpClick?: () => void;
  /** Called when "Sign Out" is clicked */
  onSignOut?: () => void;
}

export interface AppHeaderTitleClassNames {
  title?: string;
  page?: string;
  dot?: string;
  breadcrumbs?: string;
}

export interface AppHeaderTitleProps
  extends Omit<HTMLAttributes<HTMLHeadingElement>, "color"> {
  /** The system name shown in the header (e.g. "GRC"). */
  children: ReactNode;
  /**
   * Page name faded in beside the system name once scrolled deep enough
   * (`AQAIS · Page`), with `breadcrumbs` below it. Omit both to keep the
   * plain system title. Only rendered inside a `variant="plain"` header
   * that has scrolled; elsewhere the system name shows alone.
   */
  page?: ReactNode;
  /** Breadcrumb trail shown under the title once scrolled deep enough. */
  breadcrumbs?: ReactNode;
  classNames?: AppHeaderTitleClassNames;
  className?: string;
}
