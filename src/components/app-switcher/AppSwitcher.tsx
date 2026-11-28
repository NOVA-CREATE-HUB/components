import { useCallback } from "react";
import * as Popover from "@radix-ui/react-popover";
import { useAppSwitcher } from "./hooks/useAppSwitcher";
import type { AppItem, AppSwitcherProps } from "../../types/app-switcher";
import { AppSwitcherItem } from "./AppSwitcherItem";
import { SquaresFourIcon, SpinnerGapIcon } from "@phosphor-icons/react/ssr";
import { withComponentId } from "../../utils/componentId";
import { noAnimateProps } from "../../utils/noAnimate";
import "./styles/app-switcher.css";

function getPopoverPlacement(placement: AppSwitcherProps["placement"]) {
  switch (placement) {
    case "bottom-start":
      return { side: "bottom" as const, align: "start" as const };
    case "bottom":
      return { side: "bottom" as const, align: "center" as const };
    case "bottom-end":
    default:
      return { side: "bottom" as const, align: "end" as const };
  }
}

function AppSwitcherBase({
  apps,
  loading = false,
  loadingLabel = "Loading systems...",
  open: controlledOpen,
  onOpenChange,
  onAppSelect,
  columns = 3,
  maxItems = 6,
  triggerLabel = "Open app switcher",
  trigger,
  title,
  footer,
  children,
  className,
  style,
  placement = "bottom-end",
  closeOnSelect = true,
  noAnimate,
}: AppSwitcherProps) {
  const { open, setOpen, close } = useAppSwitcher({
    open: controlledOpen,
    onOpenChange,
  });

  const visibleApps = apps.slice(0, maxItems);

  const handleAppSelect = useCallback(
    (app: AppItem) => {
      app.onClick?.(app);
      onAppSelect?.(app);

      if (app.href) {
        window.open(app.href, app.href.startsWith("http") ? "_blank" : "_self");
      }

      if (closeOnSelect) {
        close();
      }
    },
    [onAppSelect, closeOnSelect, close],
  );

  const rootClass = ["nova-app-switcher", className].filter(Boolean).join(" ");
  const panelClass = "nova-app-switcher__panel nova-float";
  const popoverPlacement = getPopoverPlacement(placement);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className={rootClass} style={style}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="nova-app-switcher__trigger"
            aria-label={triggerLabel}
          >
            {trigger ?? <SquaresFourIcon size={20} weight="duotone" aria-hidden />}
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className={panelClass}
            {...noAnimateProps(noAnimate)}
            side={popoverPlacement.side}
            align={popoverPlacement.align}
            sideOffset={8}
            collisionPadding={8}
            aria-label={title ?? "Apps"}
          >
            {title && <div className="nova-app-switcher__title">{title}</div>}

            {loading ? (
              <div
                className="nova-app-switcher__loading"
                aria-busy="true"
                aria-label={loadingLabel}
              >
                <SpinnerGapIcon
                  className="nova-app-switcher__spinner"
                  size={24}
                  aria-hidden
                />
                <span className="nova-app-switcher__loading-text">
                  {loadingLabel}
                </span>
              </div>
            ) : null}

            {!loading && apps.length === 0 ? (
              <div className="nova-app-switcher__status">
                No systems available.
              </div>
            ) : null}

            {!loading && visibleApps.length > 0 ? (
              <div
                className="nova-app-switcher__grid"
                style={
                  {
                    "--nova-columns": columns,
                  }
                }
              >
                {visibleApps.map((app) => (
                  <AppSwitcherItem
                    key={app.id}
                    app={app}
                    onSelect={handleAppSelect}
                  />
                ))}
              </div>
            ) : null}

            {children && (
              <div className="nova-app-switcher__extra">{children}</div>
            )}

            {footer && (
              <div className="nova-app-switcher__footer">{footer}</div>
            )}
          </Popover.Content>
        </Popover.Portal>
      </div>
    </Popover.Root>
  );
}

export const AppSwitcher = /* @__PURE__ */ withComponentId(AppSwitcherBase, "AppSwitcher");
