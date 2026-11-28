import { z } from "zod";
import { composeRefs } from "../../hooks/useComposedRefs";
import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon,
  CaretDownIcon,
  ListIcon,
  XIcon,
} from "@phosphor-icons/react/ssr";
import { getRouterAdapter } from "../../adapters/registry";
import { useHasMounted } from "../../hooks/useHasMounted";
import { Tooltip } from "../tooltip/Tooltip";
import sidebarBrandImage from "./assets/sidebar-image.png?no-inline";
import sidebarBrandLogo from "../nova-logo/assets/lockup-dark.png?no-inline";
import type {
  SidebarBadgeProps,
  SidebarBrandProps,
  SidebarCollapseProps,
  SidebarContentProps,
  SidebarFooterProps,
  SidebarGroupLabelProps,
  SidebarGroupProps,
  SidebarHeaderProps,
  SidebarItemProps,
  SidebarLinkProps,
  SidebarNavProps,
  SidebarOverlayProps,
  SidebarProps,
  SidebarTriggerProps,
} from "../../types/sidebar";
import { cn } from "../../utils/cn";
import { useSidebar, useSidebarOptional } from "./SidebarContext";
import "../backdrop/styles/backdrop.css";
import "./styles/sidebar.css";

export { SidebarProvider, useSidebar, useSidebarOptional } from "./SidebarContext";

const SidebarLinkContext = /* @__PURE__ */ createContext(false);

/**
 * Carries the rail variant to descendants (e.g. so `SidebarBrand` can
 * render the baked-in brand mark without the consumer passing a logo).
 * Defaults to `"default"` when brand renders outside a `Sidebar`.
 */
const SidebarVariantContext = /* @__PURE__ */ createContext<SidebarProps["variant"]>("default");

/** What can take focus inside the mobile drawer, before the inert/hidden filter. */
const DRAWER_TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Bundlers replace `process.env.NODE_ENV`, so a production build drops the
// guard below. Unknown (a dev server leaves `process` undefined) means dev.
const DEV =
  typeof process === "undefined" || process.env?.NODE_ENV !== "production";

/** One warning per session, however many rails a page renders. */
const brandWarnings = new Set<string>();

function warnFixedBrandMark(kind: "logo" | "children" | "subtitle" | "title"): void {
  if (!DEV || brandWarnings.has(kind)) return;
  brandWarnings.add(kind);
  console.warn(
    `[nova] SidebarBrand: the brand rail's mark is fixed and cannot be replaced ` +
      `(received \`${kind}\`). Only a string \`title\` is allowed on this rail, and the ` +
      "2.4 shell normally shows it in the header's AppHeaderTitle instead.",
  );
}

function useSidebarLinkContext() {
  return useContext(SidebarLinkContext);
}

interface SidebarGroupContextValue {
  collapsible: boolean;
  expanded: boolean;
  toggle: () => void;
  toggleId: string;
  contentId: string;
  groupToggleClassName?: string;
}

const SidebarGroupContext = /* @__PURE__ */ createContext<SidebarGroupContextValue | null>(
  null,
);

export const Sidebar = /* @__PURE__ */ forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  { classNames, className, variant = "default", mobileHeader, children },
  ref,
) {
  const { open, setOpen, collapsed, isMobile, sidebarId } = useSidebar();
  const sidebarRef = useRef<HTMLElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // The mobile drawer behaves as a modal: focus moves in on open, Tab and
  // Shift+Tab wrap inside it, Escape closes it, and focus goes back to
  // whatever opened it (SidebarTrigger or the AppHeader menu button), so
  // neither trigger needs a ref here. The trap is hand-rolled rather than a
  // Radix FocusScope: FocusScope pauses every scope but the last mounted one,
  // and it counts links inside a collapsed (inert) group as tabbable.
  useEffect(() => {
    if (!isMobile) return;

    if (!open) {
      const returnTo = returnFocusRef.current;
      returnFocusRef.current = null;

      if (returnTo?.isConnected) returnTo.focus();

      return;
    }

    const tabbables = () =>
      Array.from(
        sidebarRef.current?.querySelectorAll<HTMLElement>(DRAWER_TABBABLE) ?? [],
      ).filter(
        (element) =>
          !element.closest("[inert], [hidden]") &&
          element.getClientRects().length > 0,
      );

    if (document.activeElement instanceof HTMLElement) {
      returnFocusRef.current = document.activeElement;
    }

    tabbables()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);

        return;
      }

      if (event.key !== "Tab") return;

      const items = tabbables();

      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = sidebarRef.current?.contains(active) ?? false;

      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, open, setOpen]);

  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      (sidebarRef).current = node;

      if (ref instanceof Function) ref(node);
      else if (ref)
        (ref).current = node;
    },
    [ref],
  );

  // Auto-inject a mobile-only SidebarHeader on the shell variants when the
  // consumer supplied `mobileHeader` but no SidebarHeader of their own.
  const hasExistingHeader = Children.toArray(children).some(
    (child) => isValidElement(child) && child.type === SidebarHeader,
  );

  const showAutoMobileHeader =
    variant !== "default" && mobileHeader != null && !hasExistingHeader;

  const autoHeader = showAutoMobileHeader ? (
    <SidebarHeader className="nova-sidebar__header--mobile-only">
      {mobileHeader}
    </SidebarHeader>
  ) : null;

  // The rail carries its own bottom anchor. An app that declares no
  // SidebarFooter still gets the wordmark, so migrating one is a deletion
  // rather than a swap.
  const hasExistingFooter = Children.toArray(children).some(
    (child) => isValidElement(child) && child.type === SidebarFooter,
  );

  const autoFooter =
    variant === "primary" && !hasExistingFooter ? <SidebarFooter /> : null;

  // The brand rail paints its mosaic through a CSS var so the static
  // background styling stays in CSS; only the asset URL is dynamic.
  return (
    <>
      <aside
        ref={setRefs}
        id={sidebarId}
        className={cn(
          "nova-sidebar",
          variant === "plain" && "nova-sidebar--plain",
          variant === "primary" && "nova-sidebar--primary",
          variant === "brand" && "nova-sidebar--brand",
          isMobile && "nova-sidebar--mobile",
          isMobile && open && "nova-sidebar--mobile-open",
          !isMobile && collapsed && "nova-sidebar--collapsed",
          classNames?.root,
          className,
        )}
        aria-modal={isMobile && open ? true : undefined}
        inert={isMobile && !open ? true : undefined}
      >
        <SidebarVariantContext.Provider value={variant}>
          {variant === "brand" ? (
            <img
              className="nova-sidebar__brand-image"
              src={sidebarBrandImage}
              alt=""
              aria-hidden
              draggable={false}
            />
          ) : null}
          {autoHeader}
          {children}
          {autoFooter}
        </SidebarVariantContext.Provider>
      </aside>
      {isMobile && <SidebarOverlay />}
    </>
  );
});

export const SidebarOverlay = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  SidebarOverlayProps
>(function SidebarOverlay({ classNames, className, ...props }, ref) {
  const { open, setOpen, isMobile } = useSidebar();
  // Structural branch: waits a render past mount to match SSR markup.
  // See useHasMounted.
  const hasMounted = useHasMounted();

  if (!hasMounted || !isMobile) {
    return null;
  }

  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "nova-backdrop nova-sidebar__overlay",
        open && "nova-sidebar__overlay--visible",
        classNames?.overlay,
        className,
      )}
      aria-label="Close sidebar"
      aria-hidden={!open}
      tabIndex={open ? 0 : -1}
      onClick={() => setOpen(false)}
      {...props}
    />
  );
});

export const SidebarTrigger = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  SidebarTriggerProps
>(function SidebarTrigger(
  { classNames, className, children, onClick, ...props },
  ref,
) {
  const { open, toggle, isMobile, sidebarId } = useSidebar();
  // Null-vs-button is a structural branch, so it must wait a render past mount
  // to match SSR/static-prerendered (always-desktop) markup. See useHasMounted.
  const hasMounted = useHasMounted();

  if (!hasMounted || !isMobile) {
    return null;
  }

  // Icon-only, matching the AppHeader's mobile menu button: the drawer's own
  // close affordance is a square icon button, not a labelled pill. The label
  // children stay on the button as the accessible name.
  const text = z.string().safeParse(children);
  const label = text.success ? text.data.trim() : "";

  return (
    <button
      ref={ref}
      type="button"
      className={cn("nova-sidebar__trigger", classNames?.trigger, className)}
      aria-expanded={open}
      aria-controls={sidebarId}
      aria-label={label || (open ? "Close menu" : "Open menu")}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          toggle();
        }
      }}
      {...props}
    >
      <ListIcon size={20} weight="duotone" aria-hidden />
    </button>
  );
});

export const SidebarCollapse = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  SidebarCollapseProps
>(function SidebarCollapse({ classNames, className, onClick, ...props }, ref) {
  const { collapsed, toggleCollapsed, open, setOpen, isMobile, sidebarId } =
    useSidebar();

  // Structural branch: SSR renders desktop, so this waits a render past mount.
  const hasMounted = useHasMounted();
  // On mobile the rail is a drawer with no collapse to offer, so this slot
  // carries its close control instead. Without it the only way out is the
  // backdrop.
  const isDrawer = hasMounted && isMobile;

  const CollapseIcon = isDrawer
    ? XIcon
    : collapsed
      ? CaretDoubleRightIcon
      : CaretDoubleLeftIcon;

  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "nova-sidebar__collapse",
        isDrawer && "nova-sidebar__collapse--close",
        classNames?.collapse,
        className,
      )}
      aria-expanded={isDrawer ? open : !collapsed}
      aria-controls={sidebarId}
      aria-label={isDrawer ? "Close menu" : "Toggle sidebar"}
      onClick={(event) => {
        onClick?.(event);

        if (event.defaultPrevented) return;

        if (isDrawer) {
          setOpen(false);
        } else {
          toggleCollapsed();
        }
      }}
      {...props}
    >
      <CollapseIcon aria-hidden="true" size={18} weight="duotone" />
    </button>
  );
});

export const SidebarHeader = /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarHeaderProps>(
  function SidebarHeader({ classNames, className, children }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-sidebar__header", classNames?.header, className)}
      >
        {children}
      </div>
    );
  },
);

export const SidebarBrand = /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarBrandProps>(
  function SidebarBrand(
    { classNames, className, logo, title, subtitle, children },
    ref,
  ) {
    const variant = useContext(SidebarVariantContext);
    const isBrand = variant === "brand";

    if (isBrand) {
      if (logo != null) warnFixedBrandMark("logo");

      if (children != null) warnFixedBrandMark("children");

      if (subtitle != null) warnFixedBrandMark("subtitle");

      if (title != null && !z.string().safeParse(title).success) warnFixedBrandMark("title");
    }

    // The brand rail's mark is FIXED: never swapped for a consumer's logo node
    // or markup. Only the string title may change here, and it normally lives
    // in the header's AppHeaderTitle once the 2.4 shell is in place.
    const resolvedLogo = isBrand ? (
      <img src={sidebarBrandLogo} alt="NOVA CREATE HUB" />
    ) : (
      logo
    );

    const parsedTitle = z.string().safeParse(title);
    const brandTitle = isBrand && parsedTitle.success ? parsedTitle.data : null;

    return (
      <div
        ref={ref}
        className={cn("nova-sidebar__header-brand", classNames?.root, className)}
      >
        {resolvedLogo ? (
          <span
            className={cn("nova-sidebar__header-logo", classNames?.logo)}
          >
            {resolvedLogo}
          </span>
        ) : null}
        {isBrand ? (
          brandTitle ? (
            <span className="nova-sidebar__header-text">
              <span
                className={cn(
                  "nova-sidebar__header-title",
                  classNames?.title,
                )}
              >
                {brandTitle}
              </span>
            </span>
          ) : null
        ) : children ?? (
          <span className="nova-sidebar__header-text">
            {title ? (
              <span
                className={cn("nova-sidebar__header-title", classNames?.title)}
              >
                {title}
              </span>
            ) : null}
            {subtitle ? (
              <span
                className={cn(
                  "nova-sidebar__header-subtitle",
                  classNames?.subtitle,
                )}
              >
                {subtitle}
              </span>
            ) : null}
          </span>
        )}
      </div>
    );
  },
);

export const SidebarContent = /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarContentProps>(
  function SidebarContent({ classNames, className, children }, ref) {
    const internalRef = useRef<HTMLDivElement>(null);
    const [scrolledDown, setScrolledDown] = useState(false);
    const [showScrollHint, setShowScrollHint] = useState(false);

    useEffect(() => {
      const el = internalRef.current;

      if (!el) return;

      const check = () => {
        const hasOverflow = el.scrollHeight > el.clientHeight + 2;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
        setShowScrollHint(hasOverflow && !atBottom);
        setScrolledDown(el.scrollTop > 60);
      };

      check();
      el.addEventListener("scroll", check, { passive: true });

      return () => el.removeEventListener("scroll", check);
    }, []);

    const handleScrollHint = () => {
      internalRef.current?.scrollBy({ top: 200, behavior: "smooth" });
    };

    // Merge forwarded ref with internal ref
    const setRefs = (node: HTMLDivElement | null) => {
      (internalRef).current =
        node;

      if (ref instanceof Function) ref(node);
      else if (ref)
        (ref).current = node;
    };

    return (
      <div
        ref={setRefs}
        className={cn(
          "nova-sidebar__content",
          scrolledDown && "nova-sidebar__content--scrolled",
          showScrollHint && "nova-sidebar__content--more-below",
          classNames?.content,
          className,
        )}
      >
        {children}
        {showScrollHint && (
          <button
            type="button"
            className="nova-sidebar__scroll-hint"
            onClick={handleScrollHint}
            aria-label="Scroll for more"
          >
            <CaretDownIcon size={16} weight="bold" aria-hidden />
          </button>
        )}
      </div>
    );
  },
);

export const SidebarFooter = /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarFooterProps>(
  function SidebarFooter({ classNames, className, children }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-sidebar__footer", classNames?.footer, className)}
      >
        {children ?? (
          <span className="nova-sidebar__wordmark">NOVA CREATE HUB</span>
        )}
      </div>
    );
  },
);

export const SidebarNav = /* @__PURE__ */ forwardRef<HTMLElement, SidebarNavProps>(
  function SidebarNav(
    {
      classNames,
      className,
      children,
      "aria-label": ariaLabel = "Sidebar",
      ...props
    },
    ref,
  ) {
    return (
      <nav
        ref={ref}
        className={cn("nova-sidebar__nav", classNames?.nav, className)}
        aria-label={ariaLabel}
        {...props}
      >
        {children}
      </nav>
    );
  },
);

export const SidebarGroup = /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarGroupProps>(
  function SidebarGroup(
    {
      collapsible = false,
      defaultExpanded = true,
      expanded: expandedProp,
      onExpandedChange,
      classNames,
      className,
      children,
    },
    ref,
  ) {
    const groupId = useId();
    const toggleId = `${groupId}-toggle`;
    const contentId = `${groupId}-content`;
    const sidebar = useSidebarOptional();
    // The collapsed rail shows icons only and hides group labels, so a folded
    // group would hide its items with no way to open it. While collapsed, every
    // group shows its items; the reader's choice returns when the rail expands.
    const railCollapsed = Boolean(sidebar?.collapsed) && !sidebar?.isMobile;

    const [uncontrolledExpanded, setUncontrolledExpanded] =
      useState(defaultExpanded);

    const expanded = expandedProp ?? uncontrolledExpanded;

    const setExpanded = useCallback(
      (next: boolean) => {
        if (expandedProp === undefined) {
          setUncontrolledExpanded(next);
        }

        onExpandedChange?.(next);
      },
      [onExpandedChange, expandedProp],
    );

    const toggle = useCallback(() => {
      setExpanded(!expanded);
    }, [expanded, setExpanded]);

    const ctx = useMemo<SidebarGroupContextValue>(
      () => ({
        collapsible,
        expanded,
        toggle,
        toggleId,
        contentId,
        groupToggleClassName: classNames?.groupToggle,
      }),
      [
        collapsible,
        expanded,
        toggle,
        toggleId,
        contentId,
        classNames?.groupToggle,
      ],
    );

    const childArray = Children.toArray(children);
    let label: ReactNode = null;
    const contentChildren: ReactNode[] = [];

    for (const child of childArray) {
      if (
        label === null &&
        isValidElement(child) &&
        (child).type === SidebarGroupLabel
      ) {
        label = child;
      } else {
        contentChildren.push(child);
      }
    }

    const hasTrigger = collapsible && label !== null;

    return (
      <SidebarGroupContext.Provider value={ctx}>
        <div
          ref={ref}
          className={cn("nova-sidebar__group", classNames?.group, className)}
        >
          {label}
          {hasTrigger ? (
            <div
              id={contentId}
              className={cn(
                "nova-sidebar__group-content",
                classNames?.groupContent,
              )}
              data-state={expanded || railCollapsed ? "expanded" : "collapsed"}
              inert={!expanded && !railCollapsed}
            >
              <div className="nova-sidebar__group-content-inner">
                {contentChildren}
              </div>
            </div>
          ) : (
            contentChildren
          )}
        </div>
      </SidebarGroupContext.Provider>
    );
  },
);

export const SidebarGroupLabel = /* @__PURE__ */ forwardRef<
  HTMLParagraphElement | HTMLButtonElement,
  SidebarGroupLabelProps
>(function SidebarGroupLabel({ classNames, className, children }, ref) {
  const ctx = useContext(SidebarGroupContext);

  if (ctx?.collapsible) {
    return (
      <button
        ref={composeRefs(ref)}
        type="button"
        id={ctx.toggleId}
        className={cn(
          "nova-sidebar__group-label",
          "nova-sidebar__group-toggle",
          classNames?.groupLabel,
          ctx.groupToggleClassName,
          className,
        )}
        aria-expanded={ctx.expanded}
        aria-controls={ctx.contentId}
        onClick={ctx.toggle}
      >
        {children}
        <CaretDownIcon
          className="nova-sidebar__group-label-icon"
          size={20}
          weight="regular"
          aria-hidden
        />
      </button>
    );
  }

  return (
    <p
      ref={composeRefs(ref)}
      className={cn(
        "nova-sidebar__group-label",
        classNames?.groupLabel,
        className,
      )}
    >
      {children}
    </p>
  );
});

export const SidebarItem = /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarItemProps>(
  function SidebarItem({ classNames, className, children }, ref) {
    return (
      <div
        ref={ref}
        className={cn("nova-sidebar__item", classNames?.item, className)}
      >
        {children}
      </div>
    );
  },
);

export const SidebarBadge = /* @__PURE__ */ forwardRef<HTMLSpanElement, SidebarBadgeProps>(
  function SidebarBadge({ classNames, className, children }, ref) {
    const inLink = useSidebarLinkContext();

    if (!inLink) {
      throw new Error("SidebarBadge must be used within a SidebarLink.");
    }

    return (
      <span
        ref={ref}
        className={cn("nova-sidebar__link-badge", classNames?.badge, className)}
      >
        {children}
      </span>
    );
  },
);

function isSidebarBadgeElement(
  child: ReactNode,
): child is ReactElement<SidebarBadgeProps> {
  return isValidElement(child) && child.type === SidebarBadge;
}

function extractLabelText(node: ReactNode): string {
  const text = z.union([z.string(), z.number()]).safeParse(node);

  if (text.success) return String(text.data);

  if (Array.isArray(node)) return node.map(extractLabelText).join(" ");

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractLabelText(node.props.children);
  }

  return "";
}

/**
 * The hover/focus tooltip for a link. Folded, the rail hides the label, so the
 * tooltip names the link and adds the description under it. Expanded, the
 * label is already on screen, so the tooltip carries the description alone.
 */
function linkTooltipContent(
  label: string,
  description: ReactNode,
  collapsed: boolean,
): ReactNode {
  const hasDescription =
    description !== undefined && description !== null && description !== false;

  if (!hasDescription) return collapsed && label ? label : null;

  if (!collapsed || !label) return description;

  return (
    <>
      <span className="nova-sidebar__link-tooltip-label">
        {label}
      </span>
      <span className="nova-sidebar__link-tooltip-description">
        {description}
      </span>
    </>
  );
}

export const SidebarLink = /* @__PURE__ */ forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  SidebarLinkProps
>(function SidebarLink(
  {
    active = false,
    asChild = false,
    icon,
    description,
    to,
    loading = false,
    loadingLabel = "Loading",
    classNames,
    className,
    children,
    onClick,
    ...props
  },
  ref,
) {
  const { collapsed, isMobile, setOpen } = useSidebar();
  const { Link } = getRouterAdapter();
  const descriptionId = useId();

  const hasDescription =
    description !== undefined && description !== null && description !== false;

  // The tooltip only exists while open, so a screen reader gets the
  // description from this hidden copy, wired to the link by aria-describedby.
  const describedBy = hasDescription
    ? [props["aria-describedby"], descriptionId].filter(Boolean).join(" ")
    : props["aria-describedby"];

  const descriptionNode = hasDescription ? (
    <span id={descriptionId} className="nova-sidebar__sr-only">
      {description}
    </span>
  ) : null;

  const tooltipClassNames = hasDescription
    ? { content: "nova-sidebar__link-tooltip" }
    : undefined;

  // Navigating from the mobile drawer has to dismiss it, or the destination
  // renders behind it and the next tap hits the backdrop. Typed on HTMLElement
  // to serve the button, the router Link and an asChild anchor alike.
  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    onClick?.(event);

    if (!event.defaultPrevented && isMobile) {
      setOpen(false);
    }
  };

  const linkClassName = cn(
    "nova-sidebar__link",
    active && "nova-sidebar__link--active",
    loading && "nova-sidebar__link--loading",
    classNames?.link,
    className,
  );

  if (loading) {
    return (
      <span className="nova-sidebar__link-wrapper">
        <div className={linkClassName} aria-busy="true">
          {icon ? (
            <span
              className="nova-skeleton nova-sidebar__skeleton-icon"
              aria-hidden
            />
          ) : null}
          <span
            className="nova-skeleton nova-sidebar__skeleton-label"
            aria-hidden
          />
          <span className="nova-sidebar__sr-only">{loadingLabel}</span>
        </div>
      </span>
    );
  }

  if (asChild && isValidElement<React.HTMLAttributes<HTMLElement>>(children)) {
    const child = children;

    const tooltip = linkTooltipContent(
      extractLabelText(children).trim(),
      description,
      collapsed,
    );

    const childOnClick = child.props.onClick;

    const linkElement = cloneElement(child, {
      ...props,
      "aria-current": props["aria-current"] ?? child.props["aria-current"] ?? (active ? "page" : undefined),
      "aria-describedby": describedBy,
      role: child.props.role ?? "link",
      className: cn(linkClassName, child.props.className),
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        childOnClick?.(event);
        handleClick(event);
      },
    });

    const described = descriptionNode ? (
      <span className="nova-sidebar__link-wrapper">
        {linkElement}
        {descriptionNode}
      </span>
    ) : (
      linkElement
    );

    if (tooltip) {
      return (
        <Tooltip content={tooltip} side="right" classNames={tooltipClassNames}>
          {described}
        </Tooltip>
      );
    }

    return described;
  }

  const childItems = Children.toArray(children);
  const badgeElement = childItems.find(isSidebarBadgeElement);
  const labelItems = childItems.filter((child) => child !== badgeElement);

  const tooltip = linkTooltipContent(
    extractLabelText(labelItems).trim(),
    description,
    collapsed,
  );

  const linkContent = (
    <>
      {icon ? <span className="nova-sidebar__link-icon">{icon}</span> : null}
      <span className="nova-sidebar__link-label">{labelItems}</span>
      {badgeElement}
    </>
  );

  const inner = to ? (
    <Link
      to={to}
      className={linkClassName}
      {...(props)}
      aria-describedby={describedBy}
      aria-current={props["aria-current"] ?? (active ? "page" : undefined)}
      onClick={handleClick}
    >
      {linkContent}
    </Link>
  ) : (
    <button
      ref={composeRefs(ref)}
      type="button"
      role="link"
      className={linkClassName}
      {...props}
      aria-describedby={describedBy}
      aria-current={props["aria-current"] ?? (active ? "page" : undefined)}
      onClick={handleClick}
    >
      {linkContent}
    </button>
  );

  const wrappedInner = (
    <SidebarLinkContext.Provider value={true}>
      {inner}
    </SidebarLinkContext.Provider>
  );

  const linkWrapper = (
    <span className="nova-sidebar__link-wrapper">
      {wrappedInner}
      {descriptionNode}
    </span>
  );

  if (tooltip) {
    return (
      <Tooltip content={tooltip} side="right" classNames={tooltipClassNames}>
        {linkWrapper}
      </Tooltip>
    );
  }

  return linkWrapper;
});
