import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { QuickActionCard } from "./QuickActionCard";
import { QuickActions } from "./QuickActions";

describe("quick action availability", () => {
  it("opens external destinations without a router and announces the new tab", () => {
    render(<QuickActionCard label="Help" icon="?" href="https://example.com" external />);
    const link = screen.getByRole("link", { name: /Help.*Opens in a new tab/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("keeps disabled reasons visible and keyboard reachable without activating", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<QuickActions onAction={onAction} actions={[{ id: "new", label: "New request", icon: "+", href: "/new", disabled: true, disabledReason: "Requests are paused" }]} />);
    const button = screen.getByRole("button", { name: /New request/ });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription("Requests are paused");
    expect(button).toHaveAccessibleName("New request");
    expect(button).not.toContainElement(screen.getByText("Requests are paused"));
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter} ");
    await user.click(button);
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
  it("preserves native disabled semantics when there is no reason", async () => {
    const user = userEvent.setup();
    const click = vi.fn();

    render(<><QuickActionCard icon="+" label="Disabled" disabled onClick={click} /><button>Next action</button></>);
    expect(screen.getByRole("button", { name: "Disabled" })).toBeDisabled();
    await user.tab();
    expect(screen.getByRole("button", { name: "Next action" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Disabled" }));
    expect(click).not.toHaveBeenCalled();
  });

});
