import { createRef, type ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppLayout } from "./AppLayout";
import { AppSidebar } from "./AppSidebar";
import { AppBody } from "./AppBody";
import { AppHeader } from "../app-header/AppHeader";
import { ErrorScreen } from "../error-screen/ErrorScreen";
import { useBreadcrumbs } from "../breadcrumb/breadcrumb-context";
import { NotificationDock } from "../notification-dock/NotificationDock";

/** Helper that sets breadcrumbs inside the layout */
function LayoutWithBreadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  useBreadcrumbs(items);

  return null;
}

function RenderInRouter({ children }: { children: ReactNode }) {
  return <MemoryRouter>{children}</MemoryRouter>;
}

describe("AppLayout", () => {
  it("renders children with auto-positioning", () => {
    render(
      <RenderInRouter>
        <AppLayout>
          <AppBody>Content</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("positions AppHeader in header area", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout>
          <AppHeader>Header</AppHeader>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.getByText("Header")).toBeInTheDocument();
    expect(screen.getByText("Body")).toBeInTheDocument();
    expect(container.querySelector(".nova-app-header")).toBeInTheDocument();
  });

  it("positions AppSidebar in sidebar area", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout>
          <AppSidebar>Sidebar</AppSidebar>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    const sidebarWrapper = container.querySelector(".nova-app-layout__sidebar");
    expect(sidebarWrapper).toBeInTheDocument();
    expect(sidebarWrapper).toHaveTextContent("Sidebar");
  });

  it("hideHeader drops the header without holding its space", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout hideHeader>
          <AppHeader>Header</AppHeader>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.queryByText("Header")).toBeNull();
    expect(container.querySelector(".nova-app-header")).toBeNull();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("hideSidebar drops the sidebar and its wrapper", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout hideSidebar>
          <AppSidebar>Sidebar</AppSidebar>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.queryByText("Sidebar")).toBeNull();
    // The wrapper is what would hold a column, so it has to be gone too.
    expect(container.querySelector(".nova-app-layout__sidebar")).toBeNull();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("both flags together leave only the content", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout hideHeader hideSidebar>
          <AppHeader>Header</AppHeader>
          <AppSidebar>Sidebar</AppSidebar>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(container.querySelector(".nova-app-header")).toBeNull();
    expect(container.querySelector(".nova-app-layout__sidebar")).toBeNull();
    expect(container.querySelector(".nova-app-layout__content")).toHaveTextContent("Body");
  });

  it("hides the sidebar in the stacked arrangement too", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout variant="stacked" hideSidebar>
          <AppHeader>Header</AppHeader>
          <AppSidebar>Sidebar</AppSidebar>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(container.querySelector(".nova-app-layout__sidebar")).toBeNull();
    expect(screen.getByText("Header")).toBeInTheDocument();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("renders breadcrumbs from context when items exist", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout>
          <AppBody>
            <LayoutWithBreadcrumbs items={[{ label: "Users", href: "/users" }, { label: "John" }]} />
            Body
          </AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    const breadcrumbWrapper = container.querySelector(".nova-app-layout__breadcrumb");
    expect(breadcrumbWrapper).toBeInTheDocument();
    expect(breadcrumbWrapper).toHaveTextContent("Users");
    expect(breadcrumbWrapper).toHaveTextContent("John");
    expect(container.querySelector(".nova-breadcrumb")).toBeInTheDocument();
  });

  it("hides breadcrumbs when context is empty", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(container.querySelector(".nova-app-layout__breadcrumb")).not.toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <RenderInRouter>
        <AppLayout ref={ref}>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("stamps data-nova-version when pinned, omits it for latest", () => {
    const { container, rerender } = render(
      <RenderInRouter>
        <AppLayout version="2.2">
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    const pinned = container.querySelector(".nova-app-layout")!;
    expect(pinned).toHaveAttribute("data-nova-version", "2.2");

    rerender(
      <RenderInRouter>
        <AppLayout>
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );
    const latest = container.querySelector(".nova-app-layout")!;
    expect(latest).not.toHaveAttribute("data-nova-version");
  });

  it("merges className on root", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout className="custom">
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    const root = container.querySelector(".nova-app-layout")!;
    expect(root).toHaveClass("custom");
    expect(root).toHaveClass("nova-app-layout");
  });

  it("passes component className to layout wrapper", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout>
          <AppHeader className="header-custom">H</AppHeader>
          <AppBody className="body-custom">B</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    const header = container.querySelector(".nova-app-header");
    const content = container.querySelector(".nova-app-layout__content");
    expect(header).toHaveClass("header-custom");
    expect(content).toHaveClass("body-custom");
  });

  it("passes extra props to layout wrapper", () => {
    const { container } = render(
      <RenderInRouter>
        <AppLayout>
          <AppHeader id="main-header" data-test="x">H</AppHeader>
          <AppBody>B</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    const header = container.querySelector(".nova-app-header");
    expect(header).toHaveAttribute("id", "main-header");
    expect(header).toHaveAttribute("data-test", "x");
  });
});

describe("AppLayout landmarks and skip link", () => {
  it.each(["default", "stacked"] as const)("wraps the header in one banner and the content in one main, %s", (variant) => {
    render(
      <RenderInRouter>
        <AppLayout variant={variant}>
          <AppHeader>Header</AppHeader>
          <AppSidebar>Nav</AppSidebar>
          <AppBody>Routed page</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getByRole("banner")).toHaveTextContent("Header");
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("main")).toHaveTextContent("Routed page");
  });

  it("keeps one main when an ErrorScreen is the routed page", () => {
    render(
      <RenderInRouter>
        <AppLayout>
          <AppHeader>Header</AppHeader>
          <AppBody><ErrorScreen variant="not-found" hideHeader /></AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(within(screen.getByRole("main")).getByRole("region", { name: "Page not found" }).tagName).toBe("SECTION");
  });

  it("puts the skip link first in the tab order and moves focus into main", async () => {
    const user = userEvent.setup();

    render(
      <RenderInRouter>
        <AppLayout>
          <AppHeader><button type="button">Search</button></AppHeader>
          <AppSidebar><a href="/home">Home</a></AppSidebar>
          <AppBody>Routed page</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    await user.tab();
    const link = screen.getByRole("link", { name: "Skip to main content" });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute("href", "#main-content");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("takes the main id and skip link text from props", () => {
    render(
      <RenderInRouter>
        <AppLayout mainId="page" skipLinkLabel="Aller au contenu">
          <AppBody>Body</AppBody>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.getByRole("main")).toHaveAttribute("id", "page");
    expect(screen.getByRole("link", { name: "Aller au contenu" })).toHaveAttribute("href", "#page");
  });

  it("draws no skip link when there is no content to skip to", () => {
    render(
      <RenderInRouter>
        <AppLayout>
          <AppHeader>Header</AppHeader>
        </AppLayout>
      </RenderInRouter>,
    );

    expect(screen.queryByRole("link", { name: "Skip to main content" })).not.toBeInTheDocument();
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });
});

describe("AppSidebar", () => {
  it("renders children", () => {
    render(<AppSidebar>Nav</AppSidebar>);
    expect(screen.getByText("Nav")).toBeInTheDocument();
  });
});

describe("AppBody", () => {
  it("renders children", () => {
    render(<AppBody>Page</AppBody>);
    expect(screen.getByText("Page")).toBeInTheDocument();
  });

  it("draws a NotificationDock at the bottom of the content column, beside the sidebar", () => {
    const { container } = render(
      <MemoryRouter>
        <AppLayout>
          <AppSidebar>
            <nav>Sidebar</nav>
          </AppSidebar>
          <AppBody>
            <p>Page</p>
          </AppBody>
          <NotificationDock label="Notifications" />
        </AppLayout>
      </MemoryRouter>,
    );

    const dock = container.querySelector(".nova-notification-dock");

    expect(dock?.parentElement).toHaveClass("nova-app-layout__body");
    expect(dock?.previousElementSibling).toHaveClass("nova-app-layout__content");
    expect(container.querySelector(".nova-app-layout__sidebar")?.contains(dock ?? null)).toBe(false);
  });
});
