import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppHeaderNotificationItem } from "./AppHeaderNotificationItem";
import { AppHeaderNotifications } from "./AppHeaderNotifications";

type Callback = (entries: Pick<IntersectionObserverEntry, "isIntersecting">[]) => void;

let callbacks: Callback[] = [];

beforeEach(() => {
  callbacks = [];

  class FakeObserver {
    constructor(cb: Callback) {
      callbacks.push(cb);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const items = [
  <AppHeaderNotificationItem key="1" text="Unread one" unread />,
  <AppHeaderNotificationItem key="2" text="Read one" />,
];

describe("AppHeaderNotifications tabs", () => {
  it("uses the default tab variant for All and Unread", async () => {
    const user = userEvent.setup();
    render(<AppHeaderNotifications>{items}</AppHeaderNotifications>);
    await user.click(screen.getByRole("button", { name: "Notifications" }));
    const root = document.querySelector(".nova-notif-popover__tabs");
    expect(root).toHaveClass("nova-tabs--flat-primary");
    expect(root).not.toHaveClass("nova-tabs--pill");
    expect(screen.getByRole("tab", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Unread" })).toBeInTheDocument();
  });
});

describe("AppHeaderNotifications infinite scroll", () => {
  async function open(ui: React.ReactElement) {
    const user = userEvent.setup();
    render(ui);
    await user.click(screen.getByRole("button", { name: "Notifications" }));
  }

  it("renders no loader unless there is more and a handler", async () => {
    await open(<AppHeaderNotifications hasMore>{items}</AppHeaderNotifications>);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders a labelled loader at the end of the list when there is more", async () => {
    await open(
      <AppHeaderNotifications hasMore onLoadMore={() => {}} loadingMoreLabel="Fetching older">
        {items}
      </AppHeaderNotifications>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Fetching older");
  });

  it("calls onLoadMore when the loader scrolls into view, and not while loading", async () => {
    const onLoadMore = vi.fn();
    await open(
      <AppHeaderNotifications hasMore onLoadMore={onLoadMore} loadingMore>
        {items}
      </AppHeaderNotifications>,
    );
    act(() => callbacks[callbacks.length - 1]([{ isIntersecting: true }]));
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("fires onLoadMore once the sentinel is in view and nothing is loading", async () => {
    const onLoadMore = vi.fn();
    await open(
      <AppHeaderNotifications hasMore onLoadMore={onLoadMore}>
        {items}
      </AppHeaderNotifications>,
    );
    act(() => callbacks[callbacks.length - 1]([{ isIntersecting: true }]));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("keeps a single loader, in the active tab only", async () => {
    const user = userEvent.setup();
    render(
      <AppHeaderNotifications hasMore onLoadMore={() => {}}>
        {items}
      </AppHeaderNotifications>,
    );
    await user.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getAllByRole("status")).toHaveLength(1);
    await user.click(screen.getByRole("tab", { name: "Unread" }));
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("tabpanel", { name: "Unread" })).toContainElement(screen.getByRole("status"));
  });
});
