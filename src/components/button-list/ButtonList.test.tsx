import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ButtonList } from "./ButtonList";

describe("ButtonList", () => {
  it("makes the last button primary and the rest secondary", () => {
    render(<ButtonList actions={[{ label: "Back" }, { label: "Skip" }, { label: "Save" }]} />);

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("nova-button--primary");
    expect(screen.getByRole("button", { name: "Back" })).toHaveClass("nova-button--secondary");
    expect(screen.getByRole("button", { name: "Skip" })).toHaveClass("nova-button--secondary");
  });

  it("makes a lone button primary", () => {
    render(<ButtonList actions={[{ label: "Done" }]} />);

    expect(screen.getByRole("button", { name: "Done" })).toHaveClass("nova-button--primary");
  });

  it("has the divider unless turned off", () => {
    const { rerender, container } = render(<ButtonList actions={[{ label: "Ok" }]} />);
    expect(container.firstElementChild).toHaveClass("nova-button-list--divider");

    rerender(<ButtonList divider={false} actions={[{ label: "Ok" }]} />);
    expect(container.firstElementChild).not.toHaveClass("nova-button-list--divider");
  });

  it("fills the row by default and can sit at the end", () => {
    const { rerender, container } = render(<ButtonList actions={[{ label: "Ok" }]} />);
    expect(container.firstElementChild).toHaveClass("nova-button-list--fill");

    rerender(<ButtonList align="end" actions={[{ label: "Ok" }]} />);
    expect(container.firstElementChild).toHaveClass("nova-button-list--end");
  });

  it("runs each action's handler and respects disabled", async () => {
    const user = userEvent.setup();
    const cancel = vi.fn();
    const save = vi.fn();
    render(
      <ButtonList
        actions={[
          { label: "Cancel", onClick: cancel },
          { label: "Save", onClick: save, disabled: true },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
  });

  it("draws the icons around the label", () => {
    render(
      <ButtonList
        actions={[{ label: "Next", leadingIcon: <i data-testid="lead" />, trailingIcon: <i data-testid="trail" /> }]}
      />,
    );

    expect(screen.getByTestId("lead")).toBeInTheDocument();
    expect(screen.getByTestId("trail")).toBeInTheDocument();
  });
});

describe("ButtonList semantic order", () => {
  it("moves the emphasised action to the end when variants are given", () => {
    render(
      <ButtonList
        actions={[
          { label: "Delete", variant: "primary-destructive" },
          { label: "Cancel", variant: "outline" },
          { label: "Back", variant: "ghost" },
        ]}
      />,
    );

    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Cancel",
      "Back",
      "Delete",
    ]);
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("nova-button--primary-destructive");
  });

  it("wraps each button in the same item, and in the action's wrapper when given", () => {
    const { container } = render(
      <ButtonList
        actions={[
          { label: "Cancel", variant: "outline", wrap: (button) => <span data-testid="close">{button}</span> },
          { label: "Save", variant: "primary" },
        ]}
      />,
    );

    expect(container.querySelectorAll(".nova-button-list__item")).toHaveLength(2);
    expect(screen.getByTestId("close")).toContainElement(screen.getByRole("button", { name: "Cancel" }));
  });
});
