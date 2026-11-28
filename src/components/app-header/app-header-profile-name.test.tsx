import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppHeaderProfile } from "./AppHeaderProfile";

const person = { name: "Ama Mensah", role: "Registrar", initials: "AM" };

describe("AppHeaderProfile: the person's name is read once", () => {
  it("hides the avatar beside the visible name", () => {
    const { container } = render(<AppHeaderProfile user={person} />);
    const trigger = container.querySelector<HTMLElement>(".nova-app-header__profile")!;

    expect(within(trigger).queryByRole("img")).not.toBeInTheDocument();
    expect(within(trigger).getAllByText("Ama Mensah")).toHaveLength(1);
  });

  it("keeps the avatar named when it is all the trigger shows", () => {
    const { container } = render(<AppHeaderProfile user={person} variant="avatar" />);
    const trigger = container.querySelector<HTMLElement>(".nova-app-header__profile")!;

    expect(within(trigger).getByRole("img", { name: "Ama Mensah" })).toBeInTheDocument();
  });

  it("reads the name once in the open menu header", async () => {
    const userEvents = userEvent.setup();
    const { container } = render(<AppHeaderProfile user={person} />);

    await userEvents.click(container.querySelector<HTMLElement>(".nova-app-header__profile")!);
    const menu = screen.getByRole("menu");

    expect(within(menu).queryByRole("img")).not.toBeInTheDocument();
    expect(within(menu).getAllByText("Ama Mensah")).toHaveLength(1);
  });
});
