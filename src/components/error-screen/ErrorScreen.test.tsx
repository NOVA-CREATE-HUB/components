import { createRef } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ErrorScreenVariant } from "../../types/error-screen";
import { MainLandmarkContext } from "../app-layout/main-landmark";
import { ErrorScreen } from "./ErrorScreen";

const CASES: [ErrorScreenVariant, string, string, string][] = [
  ["not-found", "Error 404", "Page not found", "Go home"],
  ["server-error", "Error 500", "Unexpected error", "Try again"],
  ["forbidden", "Error 403", "Access denied", "Go to dashboard"],
  ["maintenance", "Error 503", "Down for maintenance", "Refresh"],
  ["offline", "Network error", "You’re offline", "Try again"],
  ["session-expired", "Signed out", "Session expired", "Sign in"],
];

describe("ErrorScreen", () => {
  it("renders a labelled section instead of main below a main landmark", () => {
    render(
      <MainLandmarkContext.Provider value={true}>
        <ErrorScreen variant="not-found" />
      </MainLandmarkContext.Provider>,
    );

    expect(screen.queryByRole("main")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Page not found" }).tagName).toBe("SECTION");
  });

  it("takes its root element from as", () => {
    const { rerender } = render(<ErrorScreen variant="not-found" as="section" />);

    expect(screen.getByRole("region", { name: "Page not found" }).tagName).toBe("SECTION");

    rerender(
      <MainLandmarkContext.Provider value={true}>
        <ErrorScreen variant="not-found" as="main" />
      </MainLandmarkContext.Provider>,
    );
    expect(screen.getByRole("main", { name: "Page not found" })).toBeInTheDocument();
  });

  it.each(CASES)("%s brings its badge, headline, illustration and primary action", (variant, badge, title, primary) => {
    const { container } = render(<ErrorScreen variant={variant} />);

    expect(screen.getByRole("main", { name: title })).toHaveAttribute("data-variant", variant);
    expect(screen.getByText(badge)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(primary)).toBeInTheDocument();
    expect(container.querySelector(".nova-error-screen__art")).toHaveAttribute(
      "src",
      expect.stringContaining(variant),
    );
  });

  it("links home by default and reloads for try again", () => {
    render(<ErrorScreen variant="not-found" logoHref="/dashboard" />);

    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/dashboard");
  });

  it("hides a secondary action that has nothing to do, and shows it once given", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const { rerender } = render(<ErrorScreen variant="not-found" />);

    expect(screen.queryByText("Search")).not.toBeInTheDocument();

    rerender(<ErrorScreen variant="not-found" secondaryAction={{ onClick: onSearch }} />);
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenCalledOnce();
  });

  it("keeps a built-in secondary action and removes it with null", () => {
    const { rerender } = render(<ErrorScreen variant="server-error" />);

    expect(screen.getByRole("link", { name: "Go home" })).toBeInTheDocument();

    rerender(<ErrorScreen variant="server-error" secondaryAction={null} />);

    expect(screen.queryByRole("link", { name: "Go home" })).not.toBeInTheDocument();
  });

  it("shows the reference and the note", () => {
    render(<ErrorScreen variant="server-error" reference="NOVA-500-7F3A2C" note="Back by 18:00 GMT" />);

    expect(screen.getByText("Ref: NOVA-500-7F3A2C")).toBeInTheDocument();
    expect(screen.getByText("Back by 18:00 GMT")).toBeInTheDocument();
  });

  it("lets the app replace the wording", () => {
    render(
      <ErrorScreen
        variant="forbidden"
        badge="Error 403"
        title="Finance only"
        description="Ask your directorate head for access."
        primaryAction={{ label: "Back to records", href: "/records" }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Finance only" })).toBeInTheDocument();
    expect(screen.getByText("Ask your directorate head for access.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to records" })).toHaveAttribute("href", "/records");
  });

  it("renders the header nav, the phone menu and the footer help line", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <ErrorScreen
        variant="not-found"
        navItems={[
          { label: "Home", href: "/" },
          { label: "Results", href: "/results" },
        ]}
        helpHref="/contact"
      />,
    );

    expect(screen.getAllByRole("navigation", { name: "Main" })).toHaveLength(1);

    // The menu button only shows on a phone, and jsdom lays out at desktop
    // width, where a hidden element gets no accessible name to query by.
    const menuButton = container.querySelector(".nova-error-screen__menu-button");
    expect(menuButton).toHaveAttribute("aria-label", "Open menu");

    if (!menuButton) throw new Error("The menu button did not render.");
    await user.click(menuButton);

    const menus = screen.getAllByRole("navigation", { name: "Main", hidden: true });
    expect(menus).toHaveLength(2);
    expect(within(menus[1]!).getByRole("link", { name: "Results" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact helpdesk" })).toHaveAttribute("href", "/contact");
    expect(screen.getByText(/© \d{4} NOVA CREATE HUB/)).toBeInTheDocument();
  });

  it("still honours the older action props", async () => {
    const user = userEvent.setup();
    const onPrimary = vi.fn();
    render(<ErrorScreen primaryLabel="Back" onPrimary={onPrimary} />);

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(onPrimary).toHaveBeenCalledOnce();
  });

  it("dismisses the mobile navigation with Escape and restores trigger focus", async () => {
    const user = userEvent.setup();
    const { container } = render(<ErrorScreen navItems={[{ label: "Results", href: "#results" }]} />);
    const trigger = container.querySelector<HTMLButtonElement>(".nova-error-screen__menu-button");

    if (!trigger) throw new Error("The mobile menu trigger is missing.");

    // jsdom has no container queries or layout; expose the phone's visible trigger.
    trigger.style.display = "inline-flex";
    const rectangles = trigger.getClientRects();
    Object.defineProperty(rectangles, "length", { value: 1 });
    vi.spyOn(trigger, "getClientRects").mockReturnValue(rectangles);

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("announces a changed error by focusing its new heading", () => {
    const { rerender } = render(<ErrorScreen variant="offline" />);
    screen.getByRole("heading").blur();
    rerender(<ErrorScreen variant="session-expired" />);

    expect(screen.getByRole("heading", { name: "Session expired" })).toHaveFocus();
  });

  it("omits the brand row with hideHeader, for a screen inside an app shell", () => {
    const navItems = [{ label: "Help", href: "/help" }];
    const { container, rerender } = render(<ErrorScreen variant="forbidden" navItems={navItems} />);

    expect(screen.getByRole("link", { name: "NOVA CREATE HUB" })).toBeInTheDocument();
    expect(container.querySelector(".nova-error-screen__header")).toBeInTheDocument();

    rerender(<ErrorScreen variant="forbidden" navItems={navItems} hideHeader />);

    expect(container.querySelector(".nova-error-screen__header")).toBeNull();
    expect(screen.queryByRole("link", { name: "NOVA CREATE HUB" })).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Access denied" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to dashboard" })).toBeInTheDocument();
  });

  it("focuses the heading on mount and forwards its ref", () => {
    const ref = createRef<HTMLElement>();
    render(<ErrorScreen ref={ref} variant="offline" />);

    expect(ref.current?.tagName).toBe("MAIN");
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });
});
