import { createRef, useRef, useState } from "react";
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

function DirectEntry() {
  const [open, setOpen] = useState(true);
  const accessRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button ref={accessRef} onClick={() => setOpen(true)}>Access your portal</Button>
      <Launchpad apps={apps} presentation="fullscreen" hideTrigger open={open} onOpenChange={setOpen} returnFocusRef={accessRef} />
    </>
  );
}

describe("Launchpad fullscreen", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens directly with every supplied app and no internal trigger", () => {
    render(<DirectEntry />);

    const dialog = screen.getByRole("dialog", { name: "Launchpad" });
    expect(within(dialog).getAllByRole("button", { name: /^Portal / })).toHaveLength(15);
    expect(screen.queryByRole("button", { name: "Open Launchpad", hidden: true })).not.toBeInTheDocument();
    expect(document.querySelector(".nova-launchpad__panel")).toBeNull();
  });

  it.each(["pointer", "keyboard"])("focuses the title on %s entry and reaches the first app with Tab", async (entry) => {
    const user = userEvent.setup();
    render(<Launchpad apps={apps} presentation="fullscreen" />);

    if (entry === "keyboard") {
      await user.tab();
      await user.keyboard("{Enter}");
    } else {
      await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    }

    expect(screen.getByRole("heading", { name: "Launchpad" })).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Launchpad" })).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("button", { name: "Portal 1" })).toHaveFocus();
  });

  it("focuses the title on controlled direct entry and keeps keyboard access to apps", async () => {
    const user = userEvent.setup();
    render(<DirectEntry />);

    expect(screen.getByRole("heading", { name: "Launchpad" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Portal 1" })).toHaveFocus();
  });

  it.each(["pointer", "keyboard", "direct", "loading", "empty"])("reaches Close with reverse Tab on %s entry", async (entry) => {
    const user = userEvent.setup();
    render(<Launchpad apps={entry === "empty" ? [] : apps} loading={entry === "loading"} presentation="fullscreen" hideTrigger={entry !== "pointer" && entry !== "keyboard"} open={entry !== "pointer" && entry !== "keyboard" ? true : undefined} />);

    if (entry === "keyboard") {
      await user.tab();
      await user.keyboard("{Enter}");
    } else if (entry === "pointer") {
      await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    }

    expect(screen.getByRole("heading", { name: "Launchpad" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("restores focus to the external entry button after Escape and Close", async () => {
    const user = userEvent.setup();
    render(<DirectEntry />);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const entry = screen.getByRole("button", { name: "Access your portal" });
    expect(entry).toHaveFocus();
    await user.click(entry);
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(entry).toHaveFocus();
  });

  it("requests controlled close without overriding the owner's state", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Launchpad apps={apps} presentation="fullscreen" hideTrigger open onOpenChange={onOpenChange} />);

    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.getByRole("dialog", { name: "Launchpad" })).toBeInTheDocument();
    rerender(<Launchpad apps={apps} presentation="fullscreen" hideTrigger open={false} onOpenChange={onOpenChange} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("composes one supplied Button while preserving its name, sizing, handler and ref", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const triggerRef = createRef<HTMLButtonElement>();
    render(<Launchpad apps={apps} presentation="fullscreen" triggerAsChild trigger={<Button ref={triggerRef} size="lg" style={{ width: 220 }} onClick={onClick}>Access your portal</Button>} />);

    const trigger = screen.getByRole("button", { name: "Access your portal" });
    expect(trigger).toHaveClass("nova-button--lg");
    expect(trigger).toHaveStyle({ width: "220px" });
    expect(triggerRef.current).toBe(trigger);
    expect(document.querySelector("button button")).toBeNull();
    await user.click(trigger);
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("dialog", { name: "Launchpad" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("respects a supplied trigger's prevented click and disabled state", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Launchpad apps={apps} presentation="fullscreen" triggerAsChild trigger={<Button onClick={(event) => event.preventDefault()}>Access your portal</Button>} />);

    await user.click(screen.getByRole("button", { name: "Access your portal" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<Launchpad apps={apps} presentation="fullscreen" triggerAsChild trigger={<Button disabled>Access your portal</Button>} />);
    await user.click(screen.getByRole("button", { name: "Access your portal" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("reaches app fifteen by keyboard, selects it once and restores trigger focus", async () => {
    const user = userEvent.setup();
    const onAppSelect = vi.fn();
    render(<Launchpad apps={apps} presentation="fullscreen" onAppSelect={onAppSelect} triggerAsChild trigger={<Button>Access your portal</Button>} />);
    const trigger = screen.getByRole("button", { name: "Access your portal" });

    await user.click(trigger);
    await user.tab();
    await waitFor(() => expect(screen.getByRole("button", { name: "Portal 1" })).toHaveFocus());

    for (let index = 1; index < apps.length; index++) await user.tab();

    expect(screen.getByRole("button", { name: "Portal 15" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onAppSelect).toHaveBeenCalledExactlyOnceWith(apps[14]);
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps all apps in fullscreen on a phone", () => {
    const media = window.matchMedia("(max-width: 640px)");
    vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
    render(<Launchpad apps={apps} presentation="fullscreen" hideTrigger open />);

    expect(screen.getByRole("dialog", { name: "Launchpad" })).toHaveClass("nova-launchpad__fullscreen");
    expect(screen.getAllByRole("button", { name: /^Portal / })).toHaveLength(15);
  });

  it("renders loading and empty fullscreen states before apps arrive", () => {
    const { rerender } = render(<Launchpad apps={apps} presentation="fullscreen" hideTrigger open loading />);
    expect(document.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Portal / })).not.toBeInTheDocument();
    rerender(<Launchpad apps={[]} presentation="fullscreen" hideTrigger open />);
    expect(screen.getByText("No systems available.")).toBeInTheDocument();
    rerender(<Launchpad apps={apps} presentation="fullscreen" hideTrigger open />);
    expect(screen.getAllByRole("button", { name: /^Portal / })).toHaveLength(15);
  });

  it("also composes the trigger in the default capped popover", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={apps} triggerAsChild trigger={<Button>Access your portal</Button>} />);

    await user.click(screen.getByRole("button", { name: "Access your portal" }));
    expect(document.querySelectorAll(".nova-launchpad__tile")).toHaveLength(9);
    expect(document.querySelector("button button")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Launchpad" })).not.toBeInTheDocument();
  });
});
