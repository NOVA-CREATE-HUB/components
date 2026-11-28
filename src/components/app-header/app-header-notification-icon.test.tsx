import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeaderNotificationGroup } from "./AppHeaderNotificationGroup";
import { AppHeaderNotificationItem } from "./AppHeaderNotificationItem";

describe("notification icons", () => {
  it("draws the default bell on a row with no icon", () => {
    const { container } = render(<AppHeaderNotificationItem text="New comment" />);
    const slot = container.querySelector(".nova-notif-popover__item-icon");

    expect(slot).toHaveAttribute("aria-hidden", "true");
    expect(slot?.querySelector("svg")).not.toBeNull();
  });

  it("keeps the icon the caller passes on a row", () => {
    render(<AppHeaderNotificationItem text="New comment" icon={<i data-testid="row-icon" />} />);

    expect(screen.getByTestId("row-icon")).toBeInTheDocument();
  });

  it("draws the default bell on a group with no icon", () => {
    const { container } = render(<AppHeaderNotificationGroup label="Today" />);
    const slot = container.querySelector(".nova-notif-popover__group-icon");

    expect(slot).toHaveAttribute("aria-hidden", "true");
    expect(slot?.querySelector("svg")).not.toBeNull();
  });

  it("keeps the icon the caller passes on a group", () => {
    render(<AppHeaderNotificationGroup label="Today" icon={<i data-testid="group-icon" />} />);

    expect(screen.getByTestId("group-icon")).toBeInTheDocument();
  });

  it.each([false, ""])("draws the bell when a row or group is given %j as its icon", (icon) => {
    const { container } = render(
      <AppHeaderNotificationGroup label="Today" icon={icon}>
        <AppHeaderNotificationItem text="New comment" icon={icon} />
      </AppHeaderNotificationGroup>,
    );

    expect(container.querySelector(".nova-notif-popover__item-icon svg")).not.toBeNull();
    expect(container.querySelector(".nova-notif-popover__group-icon svg")).not.toBeNull();
  });
});
