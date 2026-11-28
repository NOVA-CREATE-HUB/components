import { componentIdentity } from "../../utils/componentId";
import {
  Children,
  isValidElement,
  forwardRef,
  useCallback,
  useRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type HTMLAttributes,
} from "react";
import { cn } from "../../utils/cn";
import { useBreadcrumbContext } from "../breadcrumb/breadcrumb-context";
import { MainLandmarkContext } from "./main-landmark";
import { getRouterAdapter } from "../../adapters/registry";
import type { NovaVersion } from "../../types/version";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../breadcrumb/Breadcrumb";
import "./styles/app-layout.css";

export interface AppLayoutInnerProps {
  children?: ReactNode;
  className?: string;
  variant?: "default" | "panel" | "stacked";
  hideHeader?: boolean;
  hideSidebar?: boolean;
  version?: NovaVersion;
  mainId?: string;
  skipLinkLabel?: string;
}

/** The id the main landmark carries unless the app names another. */
export const APP_LAYOUT_MAIN_ID = "main-content";

const SKIP_LINK_LABEL = "Skip to main content";

export const AppLayoutInner = /* @__PURE__ */ forwardRef<HTMLDivElement, AppLayoutInnerProps>(
  function AppLayoutInner(
    {
      children,
      className,
      variant = "default",
      hideHeader,
      hideSidebar,
      version,
      mainId = APP_LAYOUT_MAIN_ID,
      skipLinkLabel = SKIP_LINK_LABEL,
    },
    ref,
  ) {
    const { items } = useBreadcrumbContext();
    const mainRef = useRef<HTMLElement | null>(null);

    // Focus moves in script, so a hash router never reads the fragment as a route.
    const skipToMain = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
      const main = mainRef.current;

      if (!main) return;
      event.preventDefault();
      main.focus({ preventScroll: true });
      main.scrollIntoView?.({ block: "start" });
    }, []);

    const { Link } = getRouterAdapter();

    let headerEl: ReactElement<HTMLAttributes<HTMLElement>> | null = null;
    let sidebarEl: ReactElement<HTMLAttributes<HTMLElement>> | null = null;
    let bodyEl: ReactElement<HTMLAttributes<HTMLElement>> | null = null;
    // A NotificationDock child sits at the bottom of the content column, beside the sidebar and never under it.
    let dockEl: ReactElement | null = null;

    Children.forEach(children, (child) => {
      if (!isValidElement<HTMLAttributes<HTMLElement>>(child)) return;
      const id = componentIdentity(child.type);

      if (id === "AppHeader") {
        headerEl = child;
      } else if (id === "AppSidebar") {
        sidebarEl = child;
      } else if (id === "AppBody") {
        bodyEl = child;
      } else if (id === "NotificationDock") {
        dockEl = child;
      }
    });

    // Hidden means not rendered at all: no wrapper, no reserved track, so the
    // body takes the width and the content starts at the top.
    if (hideHeader) headerEl = null;

    if (hideSidebar) sidebarEl = null;

    const extractProps = (el: ReactElement<HTMLAttributes<HTMLElement>> | null) => {
      if (!el) return { className: undefined, children: null, rest: {} };

      const {
        className: childClassName,
        children: childChildren,
        ...rest
      } = el.props;

      return {
        className: childClassName,
        children: childChildren,
        rest,
      };
    };

    const sidebar = extractProps(sidebarEl);
    const body = extractProps(bodyEl);

    const sidebarNode = sidebarEl && (
      <div
        className={cn("nova-app-layout__sidebar", sidebar.className)}
        {...sidebar.rest}
      >
        {sidebar.children}
      </div>
    );

    const breadcrumbNode = items.length > 0 && (
      <div className="nova-app-layout__breadcrumb">
        <Breadcrumb>
          <BreadcrumbList>
            {items.flatMap((item, i) => [
              i > 0 && <BreadcrumbSeparator key={`sep-${i}`} />,
              <BreadcrumbItem key={i}>
                {item.href ? (
                  <Link to={item.href} className="nova-breadcrumb__link">
                    {item.label}
                  </Link>
                ) : (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>,
            ])}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
    );

    const contentNode = bodyEl && (
      <main
        ref={mainRef}
        id={mainId}
        tabIndex={-1}
        className={cn("nova-app-layout__content", body.className)}
        {...body.rest}
      >
        <MainLandmarkContext.Provider value={true}>{body.children}</MainLandmarkContext.Provider>
      </main>
    );

    // First in the tab order, hidden until it takes focus.
    const skipLinkNode = bodyEl && (
      <a
        href={`#${mainId}`}
        className="nova-app-layout__skip-link"
        onClick={skipToMain}
      >
        {skipLinkLabel}
      </a>
    );

    // Stacked: full-width header on top, then sidebar and content side by side.
    if (variant === "stacked") {
      return (
        <div
          ref={ref}
          data-nova-version={version}
          className={cn("nova-app-layout", "nova-app-layout--stacked", className)}
        >
          {skipLinkNode}
          {headerEl}
          <div className="nova-app-layout__row">
            {sidebarNode}
            <div className="nova-app-layout__main">
              {breadcrumbNode}
              {contentNode}
              {dockEl}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        data-nova-version={version}
        className={cn(
          "nova-app-layout",
          variant === "panel" && "nova-app-layout--panel",
          className,
        )}
      >
        {skipLinkNode}
        {sidebarNode}
        <div className="nova-app-layout__body">
          {headerEl}
          {breadcrumbNode}
          {contentNode}
          {dockEl}
        </div>
      </div>
    );
  },
);
