import { useRef, useState } from "react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button/Button";
import { Launchpad } from "./Launchpad";
import { SystemLaunchpadIcon } from "./SystemLaunchpadIcon";
import type { LaunchpadApp } from "../../types/launchpad";

const apps: LaunchpadApp[] = Array.from({ length: 15 }, (_, index) => ({
  id: `portal-${index + 1}`,
  name: `Portal ${index + 1}`,
  icon: <SystemLaunchpadIcon name={`Portal ${index + 1}`} />,
}));

function DirectEntry({ onAppSelect }: { onAppSelect?: (app: LaunchpadApp) => void }) {
  const [open, setOpen] = useState(true);
  const ref = useRef<HTMLButtonElement>(null);

  return <>
    <Button ref={ref} style={{ width: "100%" }} onClick={() => setOpen(true)}>Open launchpad</Button>
    <Launchpad apps={apps} presentation="expanded" hideTrigger open={open} onOpenChange={setOpen} returnFocusRef={ref} onAppSelect={onAppSelect} />
  </>;
}

describe("Launchpad direct expanded modal", () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("reuses the expanded Modal, title and brand strip with every supplied app", () => {
    render(<DirectEntry />);
    const dialog = screen.getByRole("dialog", { name: "Launchpad" });
    expect(dialog).toHaveClass("nova-launchpad__expand");
    expect(dialog).not.toHaveClass("nova-launchpad__fullscreen");
    expect(within(dialog).getAllByRole("button", { name: /^Portal / })).toHaveLength(15);
    expect(dialog.querySelector(".nova-launchpad__expand-base")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Launchpad" })).toHaveFocus();
    expect(document.querySelector(".nova-launchpad__panel")).toBeNull();
  });

  it.each(["close", "escape"])("restores the external button after %s dismissal", async (method) => {
    const user = userEvent.setup();
    render(<DirectEntry />);
    const button = screen.getByRole("button", { name: "Open launchpad", hidden: true });

    if (method === "close") await user.click(screen.getByRole("button", { name: "Close" }));
    else await user.keyboard("{Escape}");
    await waitFor(() => expect(button).toHaveFocus());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("reaches all fifteen apps, selects once and restores focus", async () => {
    const user = userEvent.setup();
    const selected = vi.fn();
    render(<DirectEntry onAppSelect={selected} />);

    for (let index = 0; index < apps.length; index++) await user.tab();
    expect(screen.getByRole("button", { name: "Portal 15" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(selected).toHaveBeenCalledExactlyOnceWith(apps[14]);
    await waitFor(() => expect(screen.getByRole("button", { name: "Open launchpad" })).toHaveFocus());
  });

  it("preserves composed trigger name, full width and handlers", async () => {
    const user = userEvent.setup();
    const click = vi.fn();
    render(<Launchpad apps={apps} presentation="expanded" triggerAsChild trigger={<Button style={{ width: "100%" }} onClick={click}>Open launchpad</Button>} />);
    const button = screen.getByRole("button", { name: "Open launchpad" });
    expect(button).toHaveStyle({ width: "100%" });
    expect(button.closest(".nova-launchpad")).toHaveClass("nova-launchpad--composed");
    await user.hover(button);
    button.focus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await user.click(button);
    expect(click).toHaveBeenCalledOnce();
    expect(screen.getByRole("dialog", { name: "Launchpad" })).not.toHaveClass("nova-launchpad__fullscreen");
    expect(document.querySelector("button button")).toBeNull();
  });

  it("requests controlled dismissal without replacing the parent's state", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(<Launchpad apps={apps} presentation="expanded" hideTrigger open onOpenChange={change} />);
    await user.keyboard("{Escape}");
    expect(change).toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    rerender(<Launchpad apps={apps} presentation="expanded" hideTrigger open={false} onOpenChange={change} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("uses the inset modal on desktop even when fullscreen is requested", () => {
    render(<Launchpad apps={apps} presentation="fullscreen" hideTrigger open />);
    expect(screen.getByRole("dialog")).not.toHaveClass("nova-launchpad__fullscreen");
  });

  it("keeps the expanded choice inset on a phone", () => {
    const media = window.matchMedia("(max-width: 640px)");
    vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
    render(<Launchpad apps={apps} presentation="expanded" hideTrigger open />);
    expect(screen.getByRole("dialog")).not.toHaveClass("nova-launchpad__fullscreen");
    expect(screen.getAllByRole("button", { name: /^Portal / })).toHaveLength(15);
  });

  it("disables unavailable apps and exposes their reason without a count on the tile", async () => {
    const user = userEvent.setup();
    const selected = vi.fn();
    const click = vi.fn();
    const unavailable: LaunchpadApp = { ...apps[0], href: "/unavailable", disabled: true, disabledReason: "This portal has no configured address.", count: 4, onClick: click };
    render(<Launchpad apps={[unavailable, { ...apps[1], count: 2 }]} presentation="expanded" hideTrigger open onAppSelect={selected} />);
    const tile = screen.getByRole("button", { name: "Portal 1" });
    expect(tile).toBeDisabled();
    expect(tile).toHaveAccessibleDescription("This portal has no configured address.");
    expect(tile.querySelector(".nova-launchpad__count")).toBeNull();
    expect(document.querySelectorAll(".nova-launchpad__count")).toHaveLength(1);
    expect(screen.getByText("2")).toBeVisible();
    await user.click(tile);
    expect(click).not.toHaveBeenCalled();
    expect(selected).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "Portal 1" })).not.toBeInTheDocument();
  });
});
