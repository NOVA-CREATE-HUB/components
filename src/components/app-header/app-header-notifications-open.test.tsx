import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppHeaderNotificationItem } from "./AppHeaderNotificationItem";
import { AppHeaderNotifications } from "./AppHeaderNotifications";

beforeEach(() => {
  class FakeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const customFilters = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
];

async function openPanel(ui: React.ReactElement) {
  const user = userEvent.setup();
  render(ui);
  await user.click(screen.getByRole("button", { name: "Notifications" }));

  return user;
}

describe("AppHeaderNotifications open state", () => {
  it("reports opening and closing through onOpenChange", async () => {
    const onOpenChange = vi.fn();

    const user = await openPanel(
      <AppHeaderNotifications onOpenChange={onOpenChange}>
        <AppHeaderNotificationItem text="Read one" />
      </AppHeaderNotifications>,
    );

    expect(onOpenChange.mock.calls).toEqual([[true]]);
    await user.keyboard("{Escape}");
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe("AppHeaderNotifications emptyLabel", () => {
  it("shows emptyLabel for the active filter when its list is empty", async () => {
    await openPanel(
      <AppHeaderNotifications
        filters={customFilters}
        filter="unread"
        onFilterChange={() => {}}
        emptyLabel="Nothing unread."
      />,
    );
    expect(screen.getByText("Nothing unread.")).toBeInTheDocument();
  });

  it("keeps the no-match sentence over emptyLabel while a search is typed", async () => {
    const user = await openPanel(
      <AppHeaderNotifications filters={customFilters} onSearch={vi.fn()} emptyLabel="Nothing unread.">
        {null}
      </AppHeaderNotifications>,
    );

    await user.click(screen.getByRole("button", { name: "Search notifications" }));
    await user.type(screen.getByRole("searchbox", { name: "Search notifications" }), "invoice");

    expect(screen.getByText("No notifications match your search.")).toBeInTheDocument();
    expect(screen.queryByText("Nothing unread.")).toBeNull();
  });

  it("keeps the built-in caught-up sentence on the Unread tab when no emptyLabel is given", async () => {
    const user = await openPanel(
      <AppHeaderNotifications>
        <AppHeaderNotificationItem text="Read one" />
      </AppHeaderNotifications>,
    );

    await user.click(screen.getByRole("tab", { name: "Unread" }));

    expect(screen.getByText("You're all caught up.")).toBeInTheDocument();
  });

  it("keeps 'No notifications yet.' under custom filters when no emptyLabel is given", async () => {
    await openPanel(<AppHeaderNotifications filters={customFilters} filter="unread" onFilterChange={() => {}} />);
    expect(screen.getByText("No notifications yet.")).toBeInTheDocument();
  });
});

describe("AppHeaderNotifications search and open state", () => {
  it("clears the search before reporting the panel closed", async () => {
    const onSearch = vi.fn();
    const onOpenChange = vi.fn();

    const user = await openPanel(
      <AppHeaderNotifications onSearch={onSearch} onOpenChange={onOpenChange}>
        <AppHeaderNotificationItem text="Read one" />
      </AppHeaderNotifications>,
    );

    await user.click(screen.getByRole("button", { name: "Search notifications" }));
    await user.type(screen.getByRole("searchbox", { name: "Search notifications" }), "invoice");

    await waitFor(() => expect(onSearch).toHaveBeenLastCalledWith("invoice"));

    await user.click(screen.getByRole("button", { name: "Notifications" }));

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onSearch).toHaveBeenLastCalledWith("");
    const clearedAt = onSearch.mock.invocationCallOrder[onSearch.mock.calls.length - 1];
    const closedAt = onOpenChange.mock.invocationCallOrder[onOpenChange.mock.calls.length - 1];
    expect(clearedAt).toBeLessThan(closedAt);
  });

  it("does not report the panel closed when the search is closed with its X", async () => {
    const onOpenChange = vi.fn();

    const user = await openPanel(
      <AppHeaderNotifications onSearch={vi.fn()} onOpenChange={onOpenChange}>
        <AppHeaderNotificationItem text="Read one" />
      </AppHeaderNotifications>,
    );

    await user.click(screen.getByRole("button", { name: "Search notifications" }));
    await user.click(screen.getByRole("button", { name: "Close search" }));

    expect(screen.queryByRole("searchbox", { name: "Search notifications" })).toBeNull();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });
});
