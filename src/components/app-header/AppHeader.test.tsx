import { createRef } from "react";
import { useForm } from "react-hook-form";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppHeader } from "./AppHeader";
import { AppHeaderActions } from "./AppHeader";
import { AppHeaderBranding } from "./AppHeader";
import { AppHeaderSearch } from "./AppHeaderSearch";
import { AppHeaderNotifications } from "./AppHeaderNotifications";
import { AppHeaderNotificationItem } from "./AppHeaderNotificationItem";
import { AppHeaderFontSize } from "./AppHeaderFontSize";
import { AppHeaderTitle } from "./AppHeaderTitle";
import { AppSwitcher } from "../app-switcher/AppSwitcher";
import { SystemAppIcon } from "../app-switcher/SystemAppIcon";
import { ProfilePopover } from "../profile-popover/ProfilePopover";
import { SidebarProvider } from "../sidebar/SidebarContext";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../breadcrumb/Breadcrumb";
import { ThemeProvider } from "../theme/ThemeProvider";

function mockMatchMedia(isMobile: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: isMobile,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function renderFullHeader() {
  return render(
    <SidebarProvider>
      <AppHeader variant="plain">
        <AppHeaderBranding title="NOVA CREATE HUB PORTAL" />
        <AppHeaderActions>
          <AppSwitcher apps={[{ id: "a", name: "App A", icon: <SystemAppIcon name="App A" /> }]} />
          <AppHeaderNotifications />
          <ProfilePopover
            user={{ name: "Kwame Asante", role: "Admin", initials: "KA" }}
            variant="avatar"
          />
        </AppHeaderActions>
      </AppHeader>
    </SidebarProvider>,
  );
}

describe("AppHeader", () => {
  it("renders children", () => {
    render(<AppHeader>Hello</AppHeader>);
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("renders standalone without a SidebarProvider", () => {
    render(<AppHeader>Hello</AppHeader>);
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("renders full children on desktop", () => {
    mockMatchMedia(false);
    renderFullHeader();

    expect(screen.getByText("NOVA CREATE HUB PORTAL")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open app switcher" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open menu" })).not.toBeInTheDocument();
  });

  it("collapses to menu + actions + profile on mobile, without the branding", () => {
    mockMatchMedia(true);
    renderFullHeader();

    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
    expect(screen.getByText("KA")).toBeInTheDocument();
    expect(screen.queryByText("NOVA CREATE HUB PORTAL")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open app switcher" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More actions" })).not.toBeInTheDocument();
  });

  describe("mobile header", () => {
    function renderMobileHeader(
      actions: React.ReactNode,
      { withProfile = true }: { withProfile?: boolean } = {},
    ) {
      mockMatchMedia(true);

      return render(
        <ThemeProvider>
          <SidebarProvider>
            <AppHeader variant="plain">
              <AppHeaderBranding title="NOVA CREATE HUB PORTAL" />
              <AppHeaderActions>
                {actions}
                {withProfile ? (
                  <ProfilePopover
                    user={{ name: "Kwame Asante", role: "Admin", initials: "KA" }}
                    variant="avatar"
                  />
                ) : null}
              </AppHeaderActions>
            </AppHeader>
          </SidebarProvider>
        </ThemeProvider>,
      );
    }

    const allActions = (
      <>
        <AppHeaderSearch />
        <AppSwitcher apps={[{ id: "a", name: "App A", icon: <SystemAppIcon name="App A" /> }]} />
        <AppHeaderNotifications count={3} />
        <AppHeaderFontSize />
      </>
    );

    it("keeps every action in the bar, search as one icon, in order", () => {
      renderMobileHeader(allActions);

      const labels = Array.from(
        document.querySelectorAll(".nova-app-header__right button"),
      ).map((button) => button.getAttribute("aria-label"));

      expect(labels).toEqual([
        "Open search",
        "Open app switcher",
        "Notifications",
        null, // the avatar trigger, named by its content
      ]);
      // Accessibility leaves the bar and floats in the corner on a phone.
      expect(screen.getByRole("button", { name: "Accessibility" })).toHaveClass("nova-a11y-fab");
      expect(screen.getByText("KA")).toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "More actions" })).not.toBeInTheDocument();
    });

    it("opens an action's own panel straight from the bar", async () => {
      const user = userEvent.setup();
      renderMobileHeader(allActions);

      await user.click(screen.getByRole("button", { name: "Accessibility" }));

      expect(await screen.findByRole("group", { name: "Text size" })).toBeInTheDocument();
    });

    it("opens a full-screen search with suggestions before typing", async () => {
      const user = userEvent.setup();
      render(
        <AppHeaderSearch
          fullscreen
          suggestions={[{ heading: "Pages", items: [{ value: "users", label: "Users" }] }]}
          data={[{ heading: "Results", items: [{ value: "ada", label: "Ada Lovelace" }] }]}
        />,
      );

      await user.click(screen.getByRole("button", { name: "Open search" }));

      const screenDialog = await screen.findByRole("dialog", { name: "Search" });
      expect(screenDialog).toHaveAttribute("aria-modal", "true");
      expect(screen.getByRole("combobox")).toHaveFocus();
      expect(screen.getByText("Users")).toBeInTheDocument();

      await user.type(screen.getByRole("combobox"), "ada");
      // Until the debounced query lands, the suggestions stay up, marked stale.
      const results = document.querySelector(".nova-search-screen__results");
      expect(results).toHaveAttribute("data-stale");
      expect(results).toHaveAttribute("aria-busy", "true");

      expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
      expect(screen.queryByText("Users")).not.toBeInTheDocument();
      expect(results).not.toHaveAttribute("data-stale");

      await user.click(screen.getByRole("button", { name: "Close search" }));
      expect(screen.queryByRole("dialog", { name: "Search" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Open search" })).toHaveFocus();
    });

    it("keeps the actions in the bar when there is no profile menu", () => {
      renderMobileHeader(allActions, { withProfile: false });

      expect(screen.getByRole("button", { name: "Open search" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
    });

    function AppTitle() {
      return (
        <div>
          <span className="nova-app-header__title">Comms</span>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/routing">Platform Routing</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Edit route</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      );
    }

    function renderTitledHeader(isMobile: boolean) {
      mockMatchMedia(isMobile);

      return render(
        <SidebarProvider>
          <AppHeader variant="plain">
            <AppTitle />
            <AppHeaderActions>
              <AppHeaderNotifications />
            </AppHeaderActions>
          </AppHeader>
        </SidebarProvider>,
      );
    }

    it("keeps the title and its breadcrumb trail between the menu and the actions", () => {
      const { container } = renderTitledHeader(true);

      const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
      expect(screen.getAllByRole("navigation", { name: "Breadcrumb" })).toHaveLength(1);
      expect(screen.getByText("Comms")).toBeInTheDocument();
      expect(screen.getByText("Edit route")).toHaveAttribute("aria-current", "page");

      const header = container.querySelector(".nova-app-header--mobile");
      const order = Array.from(header?.children ?? []).map((node) => node.className);
      expect(order).toEqual([
        "nova-app-header__menu-btn",
        "nova-app-header__mobile-title",
        "nova-app-header__right",
      ]);
      expect(header?.children[1]).toContainElement(trail);
    });

    it("keeps AppHeaderTitle on a phone", () => {
      mockMatchMedia(true);
      render(
        <SidebarProvider>
          <AppHeader variant="plain">
            <AppHeaderTitle>Comms</AppHeaderTitle>
          </AppHeader>
        </SidebarProvider>,
      );

      expect(screen.getByRole("heading", { level: 1, name: "Comms" })).toBeInTheDocument();
    });

    it("renders the title and trail once on wide screens, with no mobile wrapper", () => {
      const { container } = renderTitledHeader(false);

      expect(screen.getAllByRole("navigation", { name: "Breadcrumb" })).toHaveLength(1);
      expect(screen.getAllByText("Comms")).toHaveLength(1);
      expect(container.querySelector(".nova-app-header__mobile-title")).toBeNull();
      expect(screen.queryByRole("button", { name: "Open menu" })).not.toBeInTheDocument();
    });

    it("renders no More actions trigger when there is only a profile", () => {
      renderMobileHeader(null);

      expect(screen.queryByRole("button", { name: "More actions" })).not.toBeInTheDocument();
      expect(screen.getByText("KA")).toBeInTheDocument();
    });
  });
});

describe("AppHeaderActions", () => {
  it("renders children", () => {
    render(<AppHeaderActions>Actions</AppHeaderActions>);
    expect(screen.getByText("Actions")).toBeInTheDocument();
  });

  it("renders with right-side class", () => {
    const { container } = render(<AppHeaderActions>X</AppHeaderActions>);
    expect(container.firstElementChild).toHaveClass("nova-app-header__right");
  });
});

describe("AppHeaderSearch", () => {
  it("renders search input", () => {
    render(<AppHeaderSearch />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveAttribute(
      "placeholder",
      "Search...",
    );
  });

  it("forwards ref to input", () => {
    const ref = createRef<HTMLInputElement>();
    render(<AppHeaderSearch ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it("renders custom placeholder", () => {
    render(<AppHeaderSearch placeholder="Find..." />);
    expect(screen.getByRole("combobox")).toHaveAttribute(
      "placeholder",
      "Find...",
    );
  });

  it("fires debounced onSearch when typing", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(<AppHeaderSearch onSearch={onSearch} />);
    await user.type(screen.getByRole("combobox"), "test");

    await waitFor(
      () => {
        expect(onSearch).toHaveBeenCalledWith("test");
      },
      { timeout: 500 },
    );
  });

  it("shows data groups when search has text", async () => {
    const user = userEvent.setup();

    const data = [
      {
        heading: "Results",
        items: [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }],
      },
    ];

    render(<AppHeaderSearch data={data} />);

    await user.type(screen.getByRole("combobox"), "a");
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
  });

  it("shows empty state when showEmpty is true", async () => {
    const user = userEvent.setup();
    render(<AppHeaderSearch data={[]} showEmpty emptyLabel="Nothing found" />);

    await user.type(screen.getByRole("combobox"), "zzz");
    // Not while the query is still debouncing: the data answers an older one.
    expect(screen.queryByText("Nothing found")).not.toBeInTheDocument();
    expect(await screen.findByText("Nothing found")).toBeInTheDocument();
  });

  it("renders children inside CommandList", async () => {
    const user = userEvent.setup();
    render(
      <AppHeaderSearch data={[{ heading: "G", items: [] }]}>
        <span data-testid="custom">Custom child</span>
      </AppHeaderSearch>,
    );

    await user.type(screen.getByRole("combobox"), "x");
    expect(screen.getByTestId("custom")).toBeInTheDocument();
  });

  it("plain header compacts past the page top and restores at the top", () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "scrollY", {
      value: 0,
      writable: true,
      configurable: true,
    });
    render(<AppHeader variant="plain">Header</AppHeader>);
    const header = document.querySelector(".nova-app-header--plain")!;
    expect(header).not.toHaveClass("nova-app-header--compact");

    Object.defineProperty(window, "scrollY", { value: 120, configurable: true });
    fireEvent.scroll(window);
    expect(header).toHaveClass("nova-app-header--compact");

    // Back at the top inside the settle window: held, then applied once settled.
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    fireEvent.scroll(window);
    expect(header).toHaveClass("nova-app-header--compact");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(header).not.toHaveClass("nova-app-header--compact");
    vi.useRealTimers();
  });

  it("plain header does not flicker at the compact threshold", () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    render(<AppHeader variant="plain">Header</AppHeader>);
    const header = document.querySelector(".nova-app-header--plain")!;

    Object.defineProperty(window, "scrollY", { value: 48, configurable: true });
    fireEvent.scroll(window);
    expect(header).toHaveClass("nova-app-header--compact");
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // The resize nudges the offset back under the on-threshold: it stays compact.
    Object.defineProperty(window, "scrollY", { value: 16, configurable: true });
    fireEvent.scroll(window);
    expect(header).toHaveClass("nova-app-header--compact");

    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    vi.useRealTimers();
  });

  it("non-plain headers never compact on scroll", () => {
    Object.defineProperty(window, "scrollY", { value: 120, configurable: true });
    render(<AppHeader>Header</AppHeader>);
    expect(document.querySelector(".nova-app-header")).not.toHaveClass(
      "nova-app-header--compact",
    );
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });

  it("plain header reveals the page context only on deep scroll", () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    render(
      <AppHeader variant="plain">
        <AppHeaderTitle page="Page Title" breadcrumbs="home / somewhere">
          AQAIS
        </AppHeaderTitle>
      </AppHeader>,
    );
    const header = document.querySelector(".nova-app-header--plain")!;
    expect(header).not.toHaveClass("nova-app-header--context-visible");
    expect(
      document.querySelector(".nova-app-header__page-compact"),
    ).toBeInTheDocument();

    // Shallow scroll compacts the header but keeps the context hidden.
    Object.defineProperty(window, "scrollY", { value: 48, configurable: true });
    fireEvent.scroll(window);
    expect(header).toHaveClass("nova-app-header--compact");
    expect(header).not.toHaveClass("nova-app-header--context-visible");
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Deep scroll fades the page context in.
    Object.defineProperty(window, "scrollY", { value: 200, configurable: true });
    fireEvent.scroll(window);
    expect(header).toHaveClass("nova-app-header--context-visible");

    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    vi.useRealTimers();
  });

  it("title without page context renders no overlay", () => {
    render(
      <AppHeader variant="plain">
        <AppHeaderTitle>AQAIS</AppHeaderTitle>
      </AppHeader>,
    );
    expect(
      document.querySelector(".nova-app-header__page-context"),
    ).toBeNull();
    expect(
      document.querySelector(".nova-app-header__page-compact"),
    ).toBeNull();
  });

  it("collapsible starts as an icon button and expands on click", async () => {
    const user = userEvent.setup();
    render(<AppHeaderSearch collapsible />);
    expect(screen.queryByRole("combobox")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open search" }));
    const input = screen.getByRole("combobox");
    expect(input).toBeInTheDocument();
    expect(input).toHaveFocus();
  });

  it("collapsible clears the query when it collapses on Escape", async () => {
    const user = userEvent.setup();
    render(<AppHeaderSearch collapsible defaultCollapsed={false} />);
    await user.type(screen.getByRole("combobox"), "test");
    expect(screen.getByRole("combobox")).toHaveValue("test");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Open search" }),
    ).toBeInTheDocument();
  });

  it("collapsible closes on Escape", async () => {
    const user = userEvent.setup();
    render(<AppHeaderSearch collapsible defaultCollapsed={false} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("collapsible collapses back to the icon when focus leaves the field", async () => {
    render(<AppHeaderSearch collapsible defaultCollapsed={false} />);
    const input = screen.getByRole("combobox");
    expect(input).toBeInTheDocument();

    input.blur();
    expect(await screen.findByRole("button", { name: "Open search" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("collapsible respects controlled collapsed state", async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(
      <AppHeaderSearch
        collapsible
        collapsed={false}
        onCollapsedChange={onCollapsedChange}
      />,
    );
    expect(screen.getByRole("combobox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    // Controlled: stays open until the parent flips the prop.
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  // RHF integration
  it("works with react-hook-form via onSearch callback", async () => {
    const user = userEvent.setup();

    function Form() {
      const form = useForm<{ query: string }>({ defaultValues: { query: "" } });

      return (
        <form onSubmit={form.handleSubmit(() => {})}>
          <AppHeaderSearch
            onSearch={(v) => form.setValue("query", v)}
          />
          <span data-testid="query">{form.watch("query")}</span>
        </form>
      );
    }

    render(<Form />);
    await user.type(screen.getByRole("combobox"), "hello");

    await waitFor(
      () => {
        expect(screen.getByTestId("query")).toHaveTextContent("hello");
      },
      { timeout: 500 },
    );
  });
});

describe("AppHeaderNotifications", () => {
  it("renders bell button", () => {
    render(<AppHeaderNotifications />);
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
  });

  it("forwards ref to button", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<AppHeaderNotifications ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it("opens popover on click", async () => {
    const user = userEvent.setup();
    render(
      <AppHeaderNotifications>
        <span data-testid="item">New notification</span>
      </AppHeaderNotifications>,
    );

    await user.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByTestId("item")).toBeInTheDocument();
  });

  it("shows loading skeleton", async () => {
    const user = userEvent.setup();
    render(<AppHeaderNotifications loading />);

    await user.click(screen.getByRole("button", { name: "Notifications" }));
    // Popover renders in portal — query document for skeleton class
    expect(document.querySelector(".nova-notif-popover__skeleton")).toBeInTheDocument();
  });
});

describe("AppHeaderNotificationItem", () => {
  it("renders text and time", () => {
    render(<AppHeaderNotificationItem text="New comment" time="2m ago" />);
    expect(screen.getByText("New comment")).toBeInTheDocument();
    expect(screen.getByText("2m ago")).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<AppHeaderNotificationItem ref={ref} text="Hi" />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("shows the unread dot only when unread", () => {
    const { rerender, container } = render(
      <AppHeaderNotificationItem text="Hi" unread />,
    );

    expect(container.querySelector(".nova-notif-popover__dot")).toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveClass(
      "nova-notif-popover__item--read",
    );

    rerender(<AppHeaderNotificationItem text="Hi" />);
    expect(container.querySelector(".nova-notif-popover__dot")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass(
      "nova-notif-popover__item--read",
    );
  });

  it("is not focusable/clickable without onClick", () => {
    render(<AppHeaderNotificationItem text="Hi" />);
    const row = screen.getByText("Hi").closest(".nova-notif-popover__item");
    expect(row).not.toHaveAttribute("role");
    expect(row).not.toHaveAttribute("tabindex");
  });

  it("calls onClick when clicked or activated via keyboard", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<AppHeaderNotificationItem text="Hi" onClick={onClick} />);

    const row = screen.getByRole("button");
    await user.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);

    row.focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);

    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(3);
  });
});
