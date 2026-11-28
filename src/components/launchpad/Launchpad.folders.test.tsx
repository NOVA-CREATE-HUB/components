import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { requiredElement } from "../../test/required-element";
import { Launchpad } from "./Launchpad";
import { SystemLaunchpadIcon } from "./SystemLaunchpadIcon";
import { LAUNCHPAD_STORAGE_KEY } from "./hooks/useLaunchpadPreferences";
import type { LaunchpadApp } from "../../types/launchpad";

const app = (id: string, extra: Partial<LaunchpadApp> = {}): LaunchpadApp => ({ id, name: `App ${id}`, icon: <SystemLaunchpadIcon name={`App ${id}`} />, ...extra });

/** A saved layout with one folder, as the reader made it. */
function saveFolder(apps: string[]) {
  window.localStorage.setItem(LAUNCHPAD_STORAGE_KEY, JSON.stringify({ order: ["folder:F"], seen: null, folders: [{ id: "F", name: "Mine", apps }], at: 1 }));
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.cookie.split("; ").forEach((part) => {
    document.cookie = `${part.split("=")[0]}=; Path=/; Max-Age=0`;
  });
});

describe("Launchpad folders", () => {
  it("counts a folder as one tile when deciding whether to offer See more", async () => {
    const user = userEvent.setup();
    saveFolder(["0", "1", "2", "3", "4"]);
    render(<Launchpad apps={Array.from({ length: 12 }, (_, index) => app(String(index)))} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    // Twelve systems, five in one folder: eight tiles, all in view.
    expect(document.querySelector(".nova-launchpad__see-more")).not.toBeInTheDocument();
  });

  it("adds up counts only from the systems the reader can open", async () => {
    const user = userEvent.setup();
    saveFolder(["off", "on"]);
    render(<Launchpad apps={[app("off", { disabled: true, count: 5 }), app("on", { count: 2 })]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    expect(screen.getByRole("button", { name: /^Mine/ })).toHaveTextContent("2 pending");
  });

  it("focuses the first system the reader can open when the folder opens", async () => {
    const user = userEvent.setup();
    saveFolder(["off", "on"]);
    render(<Launchpad apps={[app("off", { disabled: true }), app("on")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    await user.click(screen.getByRole("button", { name: /^Mine/ }));

    const panel = document.querySelector<HTMLElement>(".nova-launchpad__folder-panel");

    await waitFor(() => expect(panel?.contains(document.activeElement)).toBe(true));
    expect(document.activeElement).toHaveAttribute("data-launchpad-id", "on");
  });

  it("closes the open folder when the larger view opens", async () => {
    const user = userEvent.setup();
    saveFolder(["0", "1"]);
    render(<Launchpad apps={Array.from({ length: 12 }, (_, index) => app(String(index)))} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    await user.click(screen.getByRole("button", { name: /^Mine/ }));
    expect(document.querySelector(".nova-launchpad__folder-panel")).toBeInTheDocument();

    await user.click(requiredElement(document.querySelector<HTMLElement>(".nova-launchpad__see-more")));

    await waitFor(() => expect(document.querySelector(".nova-launchpad__expand-grid")).not.toBeNull());
    expect(document.querySelector(".nova-launchpad__folder-panel")).not.toBeInTheDocument();
  });

  it("shows an app's text label under its name, and none on an unavailable app", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("a", { badge: "Approver" }), app("b", { badge: "3 roles", disabled: true })]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    expect(screen.getByText("Approver")).toBeVisible();
    expect(screen.queryByText("3 roles")).not.toBeInTheDocument();
  });

  it("offers See more when one directorate tab holds more systems than the popover shows", async () => {
    const user = userEvent.setup();
    const finance = { id: "fin", name: "Finance" };
    saveFolder(["0", "1", "2", "3", "4"]);
    render(<Launchpad apps={Array.from({ length: 12 }, (_, index) => app(String(index), { directorate: finance }))} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    // All shows eight tiles, but the Finance tab lists its twelve systems flat.
    expect(document.querySelector(".nova-launchpad__see-more")).toBeInTheDocument();
  });

  it("gives no tab to a directorate whose systems the reader cannot open", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("a", { directorate: { id: "fin", name: "Finance" } }), app("b", { directorate: { id: "hr", name: "HR" }, disabled: true })]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    expect(screen.getByRole("tab", { name: "Finance" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "HR" })).not.toBeInTheDocument();
  });

  it("puts a folder's one remaining system in the folder's place", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(LAUNCHPAD_STORAGE_KEY, JSON.stringify({ order: ["folder:F", "x", "y"], seen: null, folders: [{ id: "F", name: "Mine", apps: ["a", "gone"] }], at: 1 }));
    render(<Launchpad apps={[app("x"), app("y"), app("a")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    const ids = [...document.querySelectorAll<HTMLElement>(".nova-launchpad__panel [data-launchpad-id]")].map((tile) => tile.dataset.launchpadId);

    expect(ids.slice(0, 3)).toEqual(["a", "x", "y"]);
  });

  it("moves a tile from the keyboard without replaying the entrance", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("x"), app("y")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

    const tile = document.querySelector<HTMLElement>('.nova-launchpad__panel [data-launchpad-id="x"]');

    tile?.focus();
    fireEvent.keyDown(tile ?? document.body, { key: "ArrowRight", altKey: true });

    await waitFor(() => expect(document.querySelector(".nova-launchpad__panel .nova-launchpad__grid--arranged")).not.toBeNull());
  });
});

describe("Launchpad arranging without dragging", () => {
  /** The Launchpad's own live region; the drag library keeps one of its own beside it. */
  const announcement = () => requiredElement(document.querySelector<HTMLElement>('.nova-launchpad__surface > [role="status"]'));
  const panelIds = () => [...document.querySelectorAll<HTMLElement>(".nova-launchpad__panel [data-launchpad-id]")].map((tile) => tile.dataset.launchpadId);

  it("moves a tile right from its menu and says where it went", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("x"), app("y"), app("z")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    await user.click(screen.getByRole("button", { name: "Arrange App x" }));
    expect(screen.queryByRole("menuitem", { name: "Move left" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Move right" }));

    await waitFor(() => expect(panelIds()).toEqual(["y", "x", "z"]));
    expect(announcement()).toHaveTextContent("App x moved to position 2 of 3.");
    await waitFor(() => expect(document.querySelector('[data-launchpad-id="x"]')).toHaveFocus());
  });

  it("makes a folder from the menu with one pointer press per step, and moves focus to it", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("x"), app("y"), app("z")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    await user.click(screen.getByRole("button", { name: "Arrange App x" }));
    expect(screen.getByRole("group", { name: "Move to folder" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "New folder with App x" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "New folder with App y" }));

    await waitFor(() => expect(document.querySelector("[data-launchpad-folder]")).toBeInTheDocument());
    expect(panelIds()).not.toContain("x");
    expect(announcement()).toHaveTextContent("App x moved to folder Folder.");
    await waitFor(() => expect(document.querySelector("[data-launchpad-folder]")).toHaveFocus());
  });

  it("puts a system into an existing folder from the menu", async () => {
    const user = userEvent.setup();
    saveFolder(["a", "b"]);
    render(<Launchpad apps={[app("a"), app("b"), app("x")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    await user.click(screen.getByRole("button", { name: "Arrange App x" }));
    await user.click(screen.getByRole("menuitem", { name: "Mine" }));

    await waitFor(() => expect(panelIds()).toEqual(["folder:F"]));
    expect(announcement()).toHaveTextContent("App x moved to folder Mine.");
  });

  it("opens the menu from the tile with Shift+F10", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("x"), app("y")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    const tile = requiredElement(document.querySelector<HTMLElement>('.nova-launchpad__panel [data-launchpad-id="x"]'));

    tile.focus();
    await user.keyboard("{Shift>}{F10}{/Shift}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Move right" })).toHaveFocus());
  });

  it("announces a keyboard move", async () => {
    const user = userEvent.setup();
    render(<Launchpad apps={[app("x"), app("y")]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    const tile = requiredElement(document.querySelector<HTMLElement>('.nova-launchpad__panel [data-launchpad-id="y"]'));

    tile.focus();
    fireEvent.keyDown(tile, { key: "ArrowLeft", altKey: true });
    expect(announcement()).toHaveTextContent("App y moved to position 1 of 2.");
  });

  it("keeps Alt+Left from leaving the page on a directorate tab, where tiles stay put", async () => {
    const user = userEvent.setup();
    const finance = { id: "fin", name: "Finance" };
    render(<Launchpad apps={[app("x", { directorate: finance }), app("y", { directorate: finance })]} />);

    await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
    await user.click(screen.getByRole("tab", { name: "Finance" }));
    const tile = requiredElement(document.querySelector<HTMLElement>('.nova-launchpad__panel [data-launchpad-id="y"]'));
    const event = new KeyboardEvent("keydown", { key: "ArrowLeft", altKey: true, bubbles: true, cancelable: true });

    tile.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(panelIds()).toEqual(["x", "y"]);
    expect(screen.queryByRole("button", { name: "Arrange App y" })).not.toBeInTheDocument();
  });
});
