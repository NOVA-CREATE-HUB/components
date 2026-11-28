import { forwardRef, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowCounterClockwiseIcon,
  ArrowsHorizontalIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretDownIcon,
  MonitorIcon,
  MoonIcon,
  MinusIcon,
  PersonArmsSpreadIcon,
  PlusIcon,
  SunIcon,
  TextAaIcon,
  XIcon,
} from "@phosphor-icons/react/ssr";
import * as Popover from "@radix-ui/react-popover";
import type { AppHeaderFontSizeProps, FloatingAnchor } from "../../types/app-header";
import type { Density, TextSpacing } from "../../types/accessibility";
import type { NovaFontSize, NovaTheme } from "../../types/theme";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { withComponentId } from "../../utils/componentId";
import { ThemeContext } from "../theme/ThemeContext";
import {
  isDefaultAccessibility,
  useAccessibilityPreferences,
} from "../theme/accessibilityPreferences";
import { Switch } from "../switch/Switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../tabs";
import { Tooltip } from "../tooltip";
import { useHasMounted } from "../../hooks/useHasMounted";
import { useComposedRefs } from "../../hooks/useComposedRefs";
import { useSidebarOptional } from "../sidebar/SidebarContext";
import { useFloatingDock } from "./useFloatingDock";

/** The floating button's size, in px. */
const FAB_SIZE = 36;

const SIDE_PANEL_MIN_VIEWPORT = 480;

/** The panel opens away from the edge the button rests on. */
const PANEL_PLACEMENT: Record<FloatingAnchor, { side: "top" | "bottom" | "left" | "right"; align: "start" | "center" | "end" }> = {
  "top-left": { side: "bottom", align: "start" },
  "top-right": { side: "bottom", align: "end" },
  left: { side: "right", align: "center" },
  right: { side: "left", align: "center" },
  "bottom-left": { side: "top", align: "start" },
  "bottom-right": { side: "top", align: "end" },
};

const HEADER_PANEL_PLACEMENT = { side: "bottom", align: "end" } as const;

function floatingPanelPlacement(anchor: FloatingAnchor, viewportWidth: number) {
  if (viewportWidth < SIDE_PANEL_MIN_VIEWPORT && (anchor === "left" || anchor === "right")) {
    return anchor === "left" ? PANEL_PLACEMENT["bottom-left"] : PANEL_PLACEMENT["bottom-right"];
  }

  return PANEL_PLACEMENT[anchor];
}

import "./styles/app-header.css";

const TEXT_SIZES: readonly { value: NovaFontSize; label: string }[] = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Normal" },
  { value: "lg", label: "Large" },
  { value: "xl", label: "Largest" },
];

const TEXT_SPACINGS: readonly { value: TextSpacing; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "wide", label: "Wide" },
  { value: "wider", label: "Wider" },
];

const DENSITIES: readonly { value: Density; label: string }[] = [
  { value: "compact", label: "Compact" },
  { value: "standard", label: "Standard" },
  { value: "comfortable", label: "Comfortable" },
];

const THEMES: readonly { value: NovaTheme; label: string; icon: typeof SunIcon }[] = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
];

interface StepperProps<T extends string> {
  label: string;
  icon: ReactNode;
  steps: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  decreaseLabel: string;
  increaseLabel: string;
}

/** One setting stepped with − and +, its current step named between them. */
function Stepper<T extends string>({
  label,
  icon,
  steps,
  value,
  onChange,
  decreaseLabel,
  increaseLabel,
}: StepperProps<T>) {
  const labelId = useId();

  const index = Math.max(
    0,
    steps.findIndex((step) => step.value === value),
  );

  const previous = steps[index - 1];
  const next = steps[index + 1];

  return (
    <div className="nova-a11y-panel__row" role="group" aria-labelledby={labelId}>
      <span className="nova-a11y-panel__row-label" id={labelId}>
        <span className="nova-a11y-panel__row-icon" aria-hidden="true">
          {icon}
        </span>
        {label}
      </span>
      <span className="nova-a11y-panel__stepper">
        <button
          type="button"
          className="nova-a11y-panel__step"
          aria-label={decreaseLabel}
          disabled={!previous}
          onClick={() => previous && onChange(previous.value)}
        >
          <MinusIcon size={14} weight="bold" aria-hidden />
        </button>
        <output className="nova-a11y-panel__step-value" aria-live="polite">
          {steps[index]?.label}
        </output>
        <button
          type="button"
          className="nova-a11y-panel__step"
          aria-label={increaseLabel}
          disabled={!next}
          onClick={() => next && onChange(next.value)}
        >
          <PlusIcon size={14} weight="bold" aria-hidden />
        </button>
      </span>
    </div>
  );
}

/**
 * The header's accessibility control: text size and text spacing as −/+
 * steppers, density as a three-way choice, and switches for contrast, bold
 * text, link underlines, a strong focus outline and reduced motion. Text size
 * is the theme's `fontSize`; the rest are saved on this device and written
 * onto `<html>` as `data-nova-*` attributes.
 */
const AppHeaderFontSizeBase = /* @__PURE__ */ forwardRef<HTMLButtonElement, AppHeaderFontSizeProps>(
  function AppHeaderFontSize(
    {
      className,
      classNames,
      label = "Accessibility",
      title = "Accessibility",
      noAnimate,
      hideAppearance = false,
      placement = "auto",
      defaultAnchor = "bottom-right",
    },
    ref,
  ) {
    const themeContext = useContext(ThemeContext);
    const titleId = useId();
    const densityId = useId();
    const moreOptionsId = useId();
    const { preferences, setPreference, reset } = useAccessibilityPreferences();
    const sidebar = useSidebarOptional();
    const hasMounted = useHasMounted();

    // Floating, the control leaves the header for a draggable button that snaps
    // to a corner or an edge. "auto" floats on a phone only, where the header is crowded.
    const floating =
      hasMounted && (placement === "floating" || (placement === "auto" && Boolean(sidebar?.isMobile)));

    const [open, setOpen] = useState(false);
    const dock = useFloatingDock(FAB_SIZE, defaultAnchor, { enabled: floating, paused: open });
    const [moreOptions, setMoreOptions] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const dockRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const composedTriggerRef = useComposedRefs(ref, triggerRef);
    const restoringFromTab = useRef(false);
    const tabRef = useRef<HTMLButtonElement>(null);
    const focusTabAfterTuck = useRef(false);
    const { tuck, untuck } = dock;

    const tuckFromPanel = useCallback(() => {
      focusTabAfterTuck.current = true;
      setOpen(false);
      tuck();
    }, [tuck]);

    const restoreTuckFocus = useCallback((event: Event) => {
      if (focusTabAfterTuck.current) {
        event.preventDefault();
        tabRef.current?.focus();
        focusTabAfterTuck.current = false;
      }
    }, []);

    const restoreFromTab = useCallback(() => {
      restoringFromTab.current = true;
      untuck();
    }, [untuck]);

    useEffect(() => {
      if (!dock.dock.tucked && restoringFromTab.current) {
        // Radix registers the stack anchor in a layout effect and replaces its temporary trigger anchor.
        queueMicrotask(() => {
          triggerRef.current?.focus();
          restoringFromTab.current = false;
        });
      }
    }, [dock.dock.tucked]);

    // Renders nothing without a ThemeProvider, since text size has no store to write to.
    if (!themeContext) {
      return null;
    }

    const { fontSize, setFontSize, theme, setTheme } = themeContext;

    const isDefault = fontSize === "md" && isDefaultAccessibility(preferences);

    const toggles: { key: "highContrast" | "boldText" | "underlineLinks" | "strongFocus" | "reduceMotion"; label: string }[] = [
      { key: "highContrast", label: "Higher contrast" },
      { key: "boldText", label: "Bold text" },
      { key: "underlineLinks", label: "Underline links" },
      { key: "strongFocus", label: "Strong focus outline" },
      { key: "reduceMotion", label: "Reduce motion" },
    ];

    // Tucked into an edge, the button is a slim tab that brings it back.
    if (floating && dock.dock.tucked) {
      const Caret = dock.side === "left" ? CaretRightIcon : CaretLeftIcon;

      return createPortal(
        <button
          ref={tabRef}
          type="button"
          className={cn("nova-a11y-tab", `nova-a11y-tab--${dock.side}`)}
          style={dock.tabStyle}
          aria-label={`Show ${label.toLowerCase()} button`}
          onClick={restoreFromTab}
        >
          <Caret size={14} weight="bold" aria-hidden />
        </button>,
        document.body,
      );
    }

    const panelPlacement = floating ? floatingPanelPlacement(dock.dock.anchor, dock.viewportWidth) : HEADER_PANEL_PLACEMENT;

    const trigger = (
      <Popover.Trigger asChild>
        <button
          ref={composedTriggerRef}
          type="button"
          className={cn(
            floating
              ? cn("nova-a11y-fab", dock.dragging && "nova-a11y-fab--dragging")
              : "nova-app-header__notif-btn nova-app-header__text-size-btn",
            classNames?.root,
            className,
          )}
          data-anchor={floating ? dock.dock.anchor : undefined}
          aria-label={floating && open ? `Close ${label.toLowerCase()}` : label}
          {...(floating && !open ? dock.handlers : {})}
          onClick={(event) => {
            // A drag ends in a click; it moved the button and must not also open the panel.
            if (floating && !open && dock.wasDrag()) event.preventDefault();
          }}
        >
          {floating ? (
            <span className="nova-a11y-fab__icon" key={open ? "close" : "accessibility"} aria-hidden>
              {open ? <XIcon size={18} weight="bold" /> : <PersonArmsSpreadIcon size={18} weight="duotone" />}
            </span>
          ) : <PersonArmsSpreadIcon size={20} weight="duotone" aria-hidden />}
        </button>
      </Popover.Trigger>
    );

    const HideCaret = dock.side === "left" ? CaretLeftIcon : CaretRightIcon;

    const control = (
      <Popover.Root open={open} onOpenChange={setOpen}>
        {floating ? (
          <Popover.Anchor asChild>
            <div
              ref={dockRef}
              className="nova-a11y-dock"
              style={open ? dock.expandedStyle : dock.style}
              data-state={open ? "open" : "closed"}
              {...noAnimateProps(noAnimate)}
            >
              <button
                type="button"
                className="nova-a11y-fab nova-a11y-dock__hide"
                aria-label={`Hide ${label.toLowerCase()} button`}
                aria-hidden={!open}
                inert={!open}
                tabIndex={open ? 0 : -1}
                onClick={tuckFromPanel}
              >
                <HideCaret size={18} weight="bold" aria-hidden />
              </button>
              {trigger}
            </div>
          </Popover.Anchor>
        ) : trigger}
        <Popover.Portal>
          <Popover.Content
            ref={panelRef}
            className={cn("nova-a11y-panel nova-float", classNames?.content)}
            aria-labelledby={titleId}
            {...noAnimateProps(noAnimate)}
            side={panelPlacement.side}
            align={panelPlacement.align}
            sideOffset={8}
            updatePositionStrategy={floating ? "always" : "optimized"}
            collisionPadding={16}
            onCloseAutoFocus={restoreTuckFocus}
            onInteractOutside={(event) => {
              // The two dock controls belong to this popover even though they sit outside its panel.
              if (event.target instanceof Node && dockRef.current?.contains(event.target)) event.preventDefault();
            }}
          >
            <Tabs
              variant="flat"
              value={theme}
              onValueChange={(value) => {
                const option = THEMES.find((candidate) => candidate.value === value);

                if (option) setTheme(option.value);
              }}
              className="nova-a11y-panel__appearance"
            >
              <div className="nova-a11y-panel__header">
                <div id={titleId} className={cn("nova-a11y-panel__title", classNames?.title)}>
                  {title}
                </div>
                <span className="nova-a11y-panel__header-actions">
                  {isDefault ? null : (
                    <Tooltip content="Reset" side="bottom">
                      <button
                        type="button"
                        aria-label="Reset"
                        className="nova-a11y-panel__reset"
                        onClick={() => {
                          // The button leaves with the change, so keep focus in the panel.
                          panelRef.current?.focus();
                          setFontSize("md");
                          reset();
                        }}
                      >
                        <ArrowCounterClockwiseIcon size={16} aria-hidden />
                      </button>
                    </Tooltip>
                  )}
                  {hideAppearance ? null : (
                    <TabsList aria-label="Appearance" className="nova-a11y-panel__theme">
                      {THEMES.map((option) => (
                        <TabsTrigger
                          key={option.value}
                          value={option.value}
                          aria-label={option.label}
                          title={option.label}
                          className="nova-a11y-panel__theme-tab"
                        >
                          <option.icon size={16} aria-hidden />
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  )}
                </span>
              </div>
              <TabsContent value={theme}>
                <div className="nova-a11y-panel__section">
                  <Stepper
                    label="Text size"
                    icon={<TextAaIcon size={18} />}
                    steps={TEXT_SIZES}
                    value={fontSize}
                    onChange={setFontSize}
                    decreaseLabel="Smaller text"
                    increaseLabel="Larger text"
                  />
                  <Stepper
                    label="Text spacing"
                    icon={<ArrowsHorizontalIcon size={18} />}
                    steps={TEXT_SPACINGS}
                    value={preferences.textSpacing}
                    onChange={(next) => setPreference("textSpacing", next)}
                    decreaseLabel="Less text spacing"
                    increaseLabel="More text spacing"
                  />
                </div>
                <div className="nova-a11y-panel__section">
                  <span className="nova-a11y-panel__section-label" id={densityId}>
                    Density
                  </span>
                  <Tabs
                    variant="flat"
                    className="nova-a11y-panel__density"
                    value={preferences.density}
                    onValueChange={(value) => {
                      const option = DENSITIES.find((candidate) => candidate.value === value);

                      if (option) setPreference("density", option.value);
                    }}
                  >
                    <TabsList className="nova-a11y-panel__segments" aria-labelledby={densityId}>
                      {DENSITIES.map((option) => (
                        <TabsTrigger key={option.value} value={option.value} className="nova-a11y-panel__segment">
                          {option.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    <TabsContent value={preferences.density}>
                      <button
                        type="button"
                        className="nova-a11y-panel__more"
                        aria-expanded={moreOptions}
                        aria-controls={moreOptionsId}
                        onClick={() => setMoreOptions((previous) => !previous)}
                      >
                        More options
                        <CaretDownIcon
                          size={14}
                          aria-hidden
                          className={cn("nova-a11y-panel__more-icon", moreOptions && "nova-a11y-panel__more-icon--open")}
                        />
                      </button>
                      <div
                        id={moreOptionsId}
                        data-state={moreOptions ? "expanded" : "collapsed"}
                        aria-hidden={!moreOptions}
                        inert={!moreOptions}
                        className="nova-a11y-panel__more-panel"
                      >
                        <div className="nova-a11y-panel__toggles">
                          {toggles.map((toggle) => (
                            <Switch
                              key={toggle.key}
                              label={toggle.label}
                              labelPosition="left"
                              checked={preferences[toggle.key]}
                              onCheckedChange={(checked) => setPreference(toggle.key, checked)}
                              className={cn("nova-a11y-panel__toggle", classNames?.option)}
                            />
                          ))}
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </TabsContent>
            </Tabs>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );

    return floating ? createPortal(control, document.body) : control;
  },
);

export const AppHeaderFontSize = /* @__PURE__ */ withComponentId(
  AppHeaderFontSizeBase,
  "AppHeaderFontSize",
);

/** The same control under the name it now deserves. */
export const AppHeaderAccessibility = AppHeaderFontSize;
