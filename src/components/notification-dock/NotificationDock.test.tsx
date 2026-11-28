import { act, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NotificationDock } from "./NotificationDock";

const rows = (
  <>
    <p>Risk review due today.</p>
    <p>Evidence pack received.</p>
  </>
);

describe("NotificationDock", () => {
  it("renders collapsed with the content out of the way", () => {
    render(<NotificationDock label="Notifications">{rows}</NotificationDock>);

    const toggle = screen.getByRole("button", { name: "Expand notifications" });

    expect(toggle).toHaveAttribute("aria-expanded", "false");

    const region = screen.getByRole("region", { hidden: true });

    expect(region).toHaveAttribute("data-state", "collapsed");
    expect(region).toHaveAttribute("inert");
  });

  it("expands on the chevron and collapses on Escape, returning focus", async () => {
    const user = userEvent.setup();

    render(<NotificationDock label="Notifications">{rows}</NotificationDock>);

    await user.click(screen.getByRole("button", { name: "Expand notifications" }));

    const openToggle = screen.getByRole("button", { name: "Collapse notifications" });

    expect(openToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Notifications" })).toHaveAttribute(
      "data-state",
      "expanded",
    );
    // Opening puts the reader in the panel, which scrolls and so takes the keyboard.
    expect(screen.getByRole("region", { name: "Notifications" })).toHaveFocus();

    await user.keyboard("{Escape}");

    const closedToggle = screen.getByRole("button", { name: "Expand notifications" });

    expect(closedToggle).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(closedToggle).toHaveFocus());
  });

  it("calls onActivate when the bell is pressed", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();

    render(
      <NotificationDock label="Notifications" onActivate={onActivate}>
        {rows}
      </NotificationDock>,
    );

    await user.click(screen.getByRole("button", { name: "Open notifications" }));

    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("shows the badge only above zero", () => {
    const { rerender } = render(<NotificationDock label="Notifications" count={0} />);

    expect(screen.queryByText("0 unread")).not.toBeInTheDocument();

    rerender(<NotificationDock label="Notifications" count={3} />);

    expect(screen.getByText("3 unread")).toBeInTheDocument();

    rerender(<NotificationDock label="Notifications" count={120} />);

    expect(screen.getByText("99+ unread")).toBeInTheDocument();
  });

  it("lets the caller drive the open state", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();

    const { rerender } = render(
      <NotificationDock
        label="Notifications"
        expanded={false}
        onExpandedChange={onExpandedChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Expand notifications" }));

    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Expand notifications" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    rerender(<NotificationDock label="Notifications" expanded onExpandedChange={onExpandedChange} />);

    expect(screen.getByRole("button", { name: "Collapse notifications" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("starts expanded when defaultExpanded is set", () => {
    render(<NotificationDock label="Notifications" defaultExpanded />);

    expect(screen.getByRole("button", { name: "Collapse notifications" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("keeps a caller's key handler", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();

    render(<NotificationDock label="Notifications" onKeyDown={onKeyDown} />);

    screen.getByRole("button", { name: "Expand notifications" }).focus();
    await user.keyboard("{Escape}");

    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape with the focus fallen to the page, and gives it back to the chevron", async () => {
    const user = userEvent.setup();

    render(<NotificationDock label="Notifications" defaultExpanded>{rows}</NotificationDock>);

    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    await user.keyboard("{Escape}");

    const toggle = screen.getByRole("button", { name: "Expand notifications" });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(toggle).toHaveFocus());
  });

  it("gives the focus back to the chevron when the parent closes it", async () => {
    const user = userEvent.setup();

    function Parent() {
      const [open, setOpen] = useState(false);

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open from header</button>
          <button type="button" onClick={() => setOpen(false)}>Close from header</button>
          <NotificationDock label="Notifications" expanded={open} onExpandedChange={setOpen}>{rows}</NotificationDock>
        </>
      );
    }

    render(<Parent />);
    await user.click(screen.getByRole("button", { name: "Open from header" }));
    expect(screen.getByRole("region", { name: "Notifications" })).toHaveFocus();

    act(() => screen.getByRole("button", { name: "Close from header" }).click());

    await waitFor(() => expect(screen.getByRole("button", { name: "Expand notifications" })).toHaveFocus());
  });

  it("leaves Escape to a modal layer such as the mobile sidebar drawer, and takes it otherwise", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <>
        <div aria-modal="true">Drawer</div>
        <NotificationDock label="Notifications" defaultExpanded>{rows}</NotificationDock>
      </>,
    );

    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Collapse notifications" })).toHaveAttribute("aria-expanded", "true");

    rerender(<NotificationDock label="Notifications" defaultExpanded>{rows}</NotificationDock>);

    const taken = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });

    act(() => {
      document.dispatchEvent(taken);
    });

    expect(taken.defaultPrevented).toBe(true);
    expect(screen.getByRole("button", { name: "Expand notifications" })).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves Escape to a field the reader is typing in outside the dock", async () => {
    const user = userEvent.setup();

    render(
      <>
        <input aria-label="Search" />
        <NotificationDock label="Notifications" defaultExpanded>{rows}</NotificationDock>
      </>,
    );

    await user.click(screen.getByRole("textbox", { name: "Search" }));
    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Collapse notifications" })).toHaveAttribute("aria-expanded", "true");
  });
});
