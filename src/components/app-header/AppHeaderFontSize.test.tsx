import { createRef } from "react";
import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { AppHeaderAccessibility, AppHeaderFontSize } from "./AppHeaderFontSize";
import { ThemeProvider } from "../theme/ThemeProvider";
import { ACCESSIBILITY_STORAGE_KEY, useAccessibilityPreferences } from "../theme/accessibilityPreferences";

function renderWidget() {
  return render(
    <ThemeProvider>
      <AppHeaderFontSize />
    </ThemeProvider>,
  );
}

async function openPanel() {
  const user = userEvent.setup();
  renderWidget();
  await user.click(screen.getByRole("button", { name: "Accessibility" }));

  return user;
}

function group(name: string) {
  return screen.getByRole("group", { name });
}

describe("AppHeaderFontSize (accessibility panel)", () => {
  afterEach(() => {
    // The preferences live in a module-level store, so each test starts from the defaults.
    const { result } = renderHook(() => useAccessibilityPreferences());
    act(() => result.current.reset());
    localStorage.clear();
  });

  it("renders nothing without a ThemeProvider", () => {
    const { container } = render(<AppHeaderFontSize />);

    expect(container).toBeEmptyDOMElement();
  });

  it("forwards ref to the trigger button", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <ThemeProvider>
        <AppHeaderFontSize ref={ref} />
      </ThemeProvider>,
    );

    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it("is also exported as AppHeaderAccessibility", () => {
    expect(AppHeaderAccessibility).toBe(AppHeaderFontSize);
  });

  it("returns keyboard focus to the floating button after restoring its edge tab", async () => {
    localStorage.setItem("nova:a11y-dock", JSON.stringify({ anchor: "right", tucked: true }));
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="floating" /></ThemeProvider>);
    await user.tab();
    expect(screen.getByRole("button", { name: "Show accessibility button" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Accessibility" })).toHaveFocus();
  });

  it("keeps focus on the edge tab when the hide control tucks the panel", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="floating" /></ThemeProvider>);
    await user.click(screen.getByRole("button", { name: "Accessibility" }));
    screen.getByRole("button", { name: "Hide accessibility button" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Show accessibility button" })).toHaveFocus());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("nova:a11y-dock") ?? "{}")).toMatchObject({ tucked: true });
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Accessibility" })).toHaveFocus();
  });

  it("replaces the floating accessibility icon with hide then close controls while open", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="floating" /></ThemeProvider>);
    const trigger = screen.getByRole("button", { name: "Accessibility" });
    const originalIcon = trigger.querySelector("svg");
    expect(screen.queryByRole("button", { name: "Hide accessibility button" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close accessibility" })).not.toBeInTheDocument();

    await user.click(trigger);

    const hide = screen.getByRole("button", { name: "Hide accessibility button" });
    const close = screen.getByRole("button", { name: "Close accessibility" });
    const stack = hide.parentElement;
    expect(stack).not.toBeNull();
    expect(stack?.querySelectorAll("button")).toHaveLength(2);
    expect(stack?.firstElementChild).toBe(hide);
    expect(stack?.lastElementChild).toBe(close);
    expect(close).toBe(trigger);
    expect(originalIcon).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Accessibility" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tuck away" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).queryByRole("button", { name: /hide|close|tuck/i })).not.toBeInTheDocument();
  });

  it("closes with X and restores focus to the same forwarded trigger", async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    render(<ThemeProvider><AppHeaderAccessibility ref={ref} placement="floating" /></ThemeProvider>);
    const trigger = screen.getByRole("button", { name: "Accessibility" });
    await user.click(trigger);
    expect(ref.current).toBe(screen.getByRole("button", { name: "Close accessibility" }));
    await user.click(screen.getByRole("button", { name: "Close accessibility" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(ref.current).toBe(trigger);
    expect(trigger).toHaveAccessibleName("Accessibility");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Hide accessibility button" })).not.toBeInTheDocument();
  });

  it("closes the floating panel with Escape and returns keyboard focus", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="floating" /></ThemeProvider>);
    const trigger = screen.getByRole("button", { name: "Accessibility" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on an outside click and leaves focus on the clicked control", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><button type="button">Outside action</button><AppHeaderAccessibility placement="floating" /></ThemeProvider>);
    await user.click(screen.getByRole("button", { name: "Accessibility" }));
    const outside = screen.getByRole("button", { name: "Outside action" });
    await user.click(outside);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(outside).toHaveFocus();
  });

  it("keeps the panel open while keyboard focus moves through both dock controls in either direction", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="floating" /></ThemeProvider>);
    await user.tab();
    await user.keyboard("{Enter}");
    const panel = screen.getByRole("dialog");
    const firstPanelControl = panel.querySelector<HTMLElement>(":focus");
    expect(firstPanelControl).not.toBeNull();
    expect(panel).toContainElement(firstPanelControl);
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Close accessibility" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Hide accessibility button" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Close accessibility" })).toHaveFocus();
    await user.tab();
    expect(firstPanelControl).toHaveFocus();
    expect(panel).toBeInTheDocument();
  });

  it("retains the single accessibility trigger and its icon in header mode", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="header" /></ThemeProvider>);
    const trigger = screen.getByRole("button", { name: "Accessibility" });
    const icon = trigger.querySelector("svg");
    await user.click(trigger);
    expect(trigger).toHaveAccessibleName("Accessibility");
    expect(icon).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close accessibility" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hide accessibility button" })).not.toBeInTheDocument();
    expect(trigger.closest(".nova-a11y-dock")).toBeNull();
  });

  it("uses the existing custom label for the floating hide and close controls", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><AppHeaderAccessibility placement="floating" label="Display settings" /></ThemeProvider>);
    await user.click(screen.getByRole("button", { name: "Display settings" }));
    expect(screen.getByRole("button", { name: "Hide display settings button" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close display settings" })).toBeInTheDocument();
  });

  it("steps text size with − and +, and stops at each end", async () => {
    const user = await openPanel();
    const textSize = group("Text size");

    expect(within(textSize).getByText("Normal")).toBeInTheDocument();

    await user.click(within(textSize).getByRole("button", { name: "Larger text" }));
    await user.click(within(textSize).getByRole("button", { name: "Larger text" }));

    expect(within(textSize).getByText("Largest")).toBeInTheDocument();
    expect(within(textSize).getByRole("button", { name: "Larger text" })).toBeDisabled();
    expect(document.documentElement).toHaveAttribute("data-nova-font-size", "xl");
    expect(localStorage.getItem("nova-font-size")).toBe("xl");
  });

  it("steps text spacing and writes it onto <html>", async () => {
    const user = await openPanel();
    const spacing = group("Text spacing");

    expect(within(spacing).getByRole("button", { name: "Less text spacing" })).toBeDisabled();

    await user.click(within(spacing).getByRole("button", { name: "More text spacing" }));

    expect(within(spacing).getByText("Wide")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-nova-text-spacing", "wide");
  });

  it("picks a density from the three segments", async () => {
    const user = await openPanel();
    const density = screen.getByRole("tablist", { name: "Density" });

    expect(within(density).getByRole("tab", { name: "Standard" })).toHaveAttribute("aria-selected", "true");

    await user.click(within(density).getByRole("tab", { name: "Compact" }));

    expect(within(density).getByRole("tab", { name: "Compact" })).toHaveAttribute("aria-selected", "true");
    expect(document.documentElement).toHaveAttribute("data-nova-density", "compact");
  });

  it("turns each switch on and saves the choices", async () => {
    const user = await openPanel();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "More options" }));

    await user.click(screen.getByRole("switch", { name: "Higher contrast" }));
    await user.click(screen.getByRole("switch", { name: "Bold text" }));
    await user.click(screen.getByRole("switch", { name: "Underline links" }));
    await user.click(screen.getByRole("switch", { name: "Strong focus outline" }));
    await user.click(screen.getByRole("switch", { name: "Reduce motion" }));

    const root = document.documentElement;
    expect(root).toHaveAttribute("data-nova-contrast", "high");
    expect(root).toHaveAttribute("data-nova-bold-text", "true");
    expect(root).toHaveAttribute("data-nova-underline-links", "true");
    expect(root).toHaveAttribute("data-nova-focus", "strong");
    expect(root).toHaveAttribute("data-nova-motion", "reduce");
    expect(JSON.parse(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY) ?? "{}")).toMatchObject({
      highContrast: true,
      boldText: true,
      underlineLinks: true,
      strongFocus: true,
      reduceMotion: true,
    });
  });

  it("resets everything, text size included, and only shows once something changed", async () => {
    const user = await openPanel();

    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();

    await user.click(within(group("Text size")).getByRole("button", { name: "Larger text" }));
    await user.click(screen.getByRole("button", { name: "More options" }));
    await user.click(screen.getByRole("switch", { name: "Bold text" }));
    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(document.documentElement).toHaveAttribute("data-nova-font-size", "md");
    expect(document.documentElement).toHaveAttribute("data-nova-bold-text", "false");
    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();
  });

  it("accepts a custom trigger label", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <AppHeaderFontSize label="Display settings" />
      </ThemeProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Display settings" }));

    expect(group("Text size")).toBeInTheDocument();
  });

  it("switches appearance with icon tabs and keeps extra options folded initially", async () => {
    const user = await openPanel();
    const appearance = screen.getByRole("tablist", { name: "Appearance" });
    await user.click(within(appearance).getByRole("tab", { name: "Dark" }));
    expect(document.documentElement).toHaveAttribute("data-nova-theme", "dark");
    expect(localStorage.getItem("nova-theme")).toBe("dark");
    const moreOptions = screen.getByRole("button", { name: "More options" });
    const options = document.getElementById(moreOptions.getAttribute("aria-controls") ?? "");
    expect(moreOptions).toHaveAttribute("aria-expanded", "false");
    expect(options).toHaveAttribute("inert");
    expect(options).toHaveAttribute("aria-hidden", "true");
    await user.click(moreOptions);
    expect(options).not.toHaveAttribute("inert");
    expect(screen.getByRole("switch", { name: "Higher contrast" })).toBeVisible();
    await user.click(moreOptions);
    expect(options).toHaveAttribute("inert");
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("leaves out the appearance tabs for an app with a pinned theme", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <AppHeaderAccessibility hideAppearance />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Accessibility" }));

    expect(screen.queryByRole("tablist", { name: "Appearance" })).not.toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Density" })).toBeInTheDocument();
  });

  it("labels the comfortable density as stored", async () => {
    const user = await openPanel();
    await user.click(within(screen.getByRole("tablist", { name: "Density" })).getByRole("tab", { name: "Comfortable" }));

    expect(document.documentElement).toHaveAttribute("data-nova-density", "comfortable");
  });
});
