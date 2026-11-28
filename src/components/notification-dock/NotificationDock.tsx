import { BellIcon, CaretDoubleUpIcon, CaretDownIcon } from "@phosphor-icons/react/ssr";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { NotificationDockProps } from "../../types/notification-dock";
import { useComposedRefs } from "../../hooks/useComposedRefs";
import { cn } from "../../utils/cn";
import { withComponentId } from "../../utils/componentId";
import { noAnimateProps } from "../../utils/noAnimate";
import { Badge } from "../badge/Badge";
import "./styles/notification-dock.css";

const BADGE_MAX = 99;


/** Input types that take no typing, whose Escape is the page's to use. */
const NON_TEXT_INPUTS = new Set(["button", "checkbox", "color", "file", "hidden", "image", "radio", "range", "reset", "submit"]);

/** A field the reader types into, whose own Escape (clearing a search, leaving an edit) comes first. */
function isEditable(element: HTMLElement): boolean {
  if (element.isContentEditable || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true;

  return element instanceof HTMLInputElement && !NON_TEXT_INPUTS.has(element.type);
}

const NotificationDockBase = /* @__PURE__ */ forwardRef<HTMLDivElement, NotificationDockProps>(
  function NotificationDock(
    {
      children,
      count = 0,
      label,
      onActivate,
      expanded: expandedProp,
      defaultExpanded = false,
      onExpandedChange,
      activateLabel = "Open notifications",
      expandLabel = "Expand notifications",
      collapseLabel = "Collapse notifications",
      noAnimate,
      className,
      ...props
    },
    ref,
  ) {
    const baseId = useId();
    const labelId = `${baseId}-label`;
    const toggleId = `${baseId}-toggle`;
    const contentId = `${baseId}-content`;
    const toggleRef = useRef<HTMLButtonElement>(null);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const setRoot = useComposedRefs(ref, rootRef);

    const [uncontrolledExpanded, setUncontrolledExpanded] = useState(defaultExpanded);
    const expanded = expandedProp ?? uncontrolledExpanded;

    const setExpanded = useCallback(
      (next: boolean) => {
        if (expandedProp === undefined) setUncontrolledExpanded(next);

        onExpandedChange?.(next);
      },
      [expandedProp, onExpandedChange],
    );

    const handleToggle = useCallback(() => setExpanded(!expanded), [expanded, setExpanded]);

    // Escape closes an open dock wherever the focus is (a row that is not a control leaves it on the page), unless a
    // modal layer above the page (a dialog, the mobile sidebar drawer) or an editable field outside the dock takes the
    // key first. When the dock takes it, nothing else does.
    useEffect(() => {
      if (!expanded) return undefined;

      const onEscape = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;

        const root = rootRef.current;
        const modals = document.querySelectorAll('[aria-modal="true"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');

        if (Array.from(modals).some((layer) => !root?.contains(layer))) return;

        if (event.target instanceof HTMLElement && !root?.contains(event.target) && isEditable(event.target)) return;

        event.preventDefault();
        setExpanded(false);
      };

      document.addEventListener("keydown", onEscape);

      return () => document.removeEventListener("keydown", onEscape);
    }, [expanded, setExpanded]);

    // Opening moves the focus into the panel; every close, whoever closes it, gives it back to the chevron when it was
    // in the panel or had fallen to the page. The first render only shows the state it starts in.
    const shownBefore = useRef(expanded);

    useEffect(() => {
      if (shownBefore.current === expanded) return;

      shownBefore.current = expanded;

      if (expanded) {
        contentRef.current?.focus({ preventScroll: true });

        return;
      }

      const active = document.activeElement;

      if (!active || active === document.body || rootRef.current?.contains(active)) toggleRef.current?.focus({ preventScroll: true });
    }, [expanded]);

    const unread = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
    const badgeVisible = unread > 0;
    const badgeText = unread > BADGE_MAX ? `${BADGE_MAX}+` : String(unread);

    const bell = <BellIcon size={20} weight="duotone" aria-hidden />;
    const bellClassName = "nova-notification-dock__bell";

    return (
      <div
        ref={setRoot}
        className={cn(
          "nova-notification-dock",
          expanded && "nova-notification-dock--expanded",
          className,
        )}
        {...noAnimateProps(noAnimate)}
        {...props}
      >
        <div className="nova-notification-dock__bar">
          {onActivate ? (
            <button
              type="button"
              className={bellClassName}
              aria-label={activateLabel}
              onClick={onActivate}
            >
              {bell}
            </button>
          ) : (
            <span className={cn(bellClassName, "nova-notification-dock__bell--static")}>
              {bell}
            </span>
          )}
          <span
            className={cn(
              "nova-notification-dock__badge",
              badgeVisible && "nova-notification-dock__badge--visible",
            )}
          >
            {badgeVisible ? (
              <>
                <Badge variant="fail" aria-hidden>
                  {badgeText}
                </Badge>
                <span className="nova-notification-dock__sr-only">
                  {badgeText} unread
                </span>
              </>
            ) : null}
          </span>
          <span
            id={labelId}
            className="nova-notification-dock__label"
          >
            {label}
          </span>
          <button
            ref={toggleRef}
            id={toggleId}
            type="button"
            className="nova-notification-dock__toggle"
            aria-expanded={expanded}
            aria-controls={contentId}
            aria-label={expanded ? collapseLabel : expandLabel}
            onClick={handleToggle}
          >
            <span className="nova-notification-dock__chevrons" aria-hidden>
              <CaretDoubleUpIcon
                size={18}
                weight="bold"
                className="nova-notification-dock__chevron nova-notification-dock__chevron--expand"
              />
              <CaretDownIcon
                size={18}
                weight="bold"
                className="nova-notification-dock__chevron nova-notification-dock__chevron--collapse"
              />
            </span>
          </button>
        </div>
        {/* rules-allow: no-faux-button the labelled scroll region takes a tab stop so the list scrolls by keyboard, and exposes no button activation */}
        <div
          ref={contentRef}
          id={contentId}
          role="region"
          // The list scrolls inside the dock, so it takes a tab stop and the arrow keys while open.
          tabIndex={expanded ? 0 : -1}
          aria-labelledby={label == null ? toggleId : labelId}
          className="nova-notification-dock__content"
          data-state={expanded ? "expanded" : "collapsed"}
          inert={!expanded}
        >
          {children}
        </div>
      </div>
    );
  },
);

export const NotificationDock = /* @__PURE__ */ withComponentId(
  NotificationDockBase,
  "NotificationDock",
);
