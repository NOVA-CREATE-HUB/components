import { createRef } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProfilePopover } from "./ProfilePopover";
import { RoleSelect } from "../role-select/RoleSelect";
import { ThemeProvider } from "../theme/ThemeProvider";

const roles = [
  { id: "admin", name: "Admin" },
  { id: "editor", name: "Editor" },
];

describe("ProfilePopover", () => {
  it("renders a default trigger with the full name and email", () => {
    render(<ProfilePopover fullName="Yaw Boateng" email="y.boateng@nova.gov.gh" />);

    expect(screen.getByRole("button", { name: /Yaw Boateng/ })).toBeInTheDocument();
    expect(screen.getByText("y.boateng@nova.gov.gh")).toBeInTheDocument();
  });

  it("renders a custom trigger when provided", () => {
    render(
      <ProfilePopover
        fullName="Yaw Boateng"
        trigger={<button type="button">Open menu</button>}
      />,
    );

    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
  });

  it("opens the popover with header, email, dynamic items, and Sign Out", async () => {
    const user = userEvent.setup();
    render(
      <ProfilePopover
        fullName="Yaw Boateng"
        email="y.boateng@nova.gov.gh"
        items={[
          { label: "My Profile" },
          { label: "Account Settings" },
        ]}
      />,
    );

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));

    const menu = screen.getByRole("menu", { name: "Yaw Boateng" });
    expect(menu).toHaveAccessibleDescription("y.boateng@nova.gov.gh");
    expect(within(menu).getByRole("menuitem", { name: "My Profile" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Account Settings" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: /Sign Out/ })).toBeInTheDocument();
  });

  it("is a menu: every entry a menuitem, arrow keys move between them, Escape and Tab return to the trigger", async () => {
    const user = userEvent.setup();
    render(<ProfilePopover fullName="Yaw Boateng" email="y.boateng@nova.gov.gh" />);

    const trigger = screen.getByRole("button", { name: /Yaw Boateng/ });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await user.click(trigger);

    const menu = screen.getByRole("menu", { name: "Yaw Boateng" });
    expect(menu.querySelectorAll("button:not([role='menuitem'])")).toHaveLength(0);

    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "My Profile",
      "Account Settings",
      "Help and Support",
      "Sign Out",
    ]);
    items.forEach((item) => expect(item).toHaveAttribute("tabindex", "-1"));
    await waitFor(() => expect(items[0]).toHaveFocus());

    await user.keyboard("{ArrowDown}");
    expect(items[1]).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(items[3]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(items[0]).toHaveFocus();
    await user.keyboard("{End}");
    expect(items[3]).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.keyboard("{Enter}");
    await waitFor(() => expect(within(screen.getByRole("menu")).getAllByRole("menuitem")[0]).toHaveFocus());
    await user.keyboard("{Tab}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes the menu when an item is chosen", async () => {
    const user = userEvent.setup();
    const onMyProfile = vi.fn();
    render(<ProfilePopover fullName="Yaw Boateng" onMyProfile={onMyProfile} />);

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));
    await user.click(screen.getByRole("menuitem", { name: "My Profile" }));

    expect(onMyProfile).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("renders default items (My Profile, Account Settings, Help and Support) when items is omitted", async () => {
    const user = userEvent.setup();
    const onMyProfile = vi.fn();
    const onAccountSettings = vi.fn();
    const onHelpAndSupport = vi.fn();
    render(
      <ProfilePopover
        fullName="Yaw Boateng"
        onMyProfile={onMyProfile}
        onAccountSettings={onAccountSettings}
        onHelpAndSupport={onHelpAndSupport}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Yaw Boateng/ });

    for (const name of ["My Profile", "Account Settings", "Help and Support"]) {
      await user.click(trigger);
      await user.click(within(screen.getByRole("menu")).getByRole("menuitem", { name }));
    }

    await user.click(trigger);
    expect(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Sign Out/ })).toBeInTheDocument();

    expect(onMyProfile).toHaveBeenCalledTimes(1);
    expect(onAccountSettings).toHaveBeenCalledTimes(1);
    expect(onHelpAndSupport).toHaveBeenCalledTimes(1);
  });

  it("replaces the default items entirely when items is passed", async () => {
    const user = userEvent.setup();
    render(
      <ProfilePopover
        fullName="Yaw Boateng"
        items={[{ label: "Custom Row" }]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));
    const menu = screen.getByRole("menu");

    expect(within(menu).getByRole("menuitem", { name: "Custom Row" })).toBeInTheDocument();
    expect(within(menu).queryByRole("menuitem", { name: "My Profile" })).not.toBeInTheDocument();
  });

  it("calls the item and sign out callbacks (confirming the Sign Out dialog)", async () => {
    const user = userEvent.setup();
    const onProfileClick = vi.fn();
    const onSignOut = vi.fn();

    render(
      <ProfilePopover
        fullName="Yaw Boateng"
        items={[{ label: "My Profile", onClick: onProfileClick }]}
        onSignOut={onSignOut}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Yaw Boateng/ });

    await user.click(trigger);
    await user.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: "My Profile" }));
    await user.click(trigger);
    await user.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: /Sign Out/ }));

    expect(onProfileClick).toHaveBeenCalledTimes(1);
    expect(onSignOut).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Confirm Sign Out")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Sign Out" }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("does not call onSignOut when the confirm dialog is cancelled", async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();

    render(<ProfilePopover fullName="Yaw Boateng" onSignOut={onSignOut} />);

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));
    await user.click(
      within(screen.getByRole("menu")).getByRole("menuitem", { name: /Sign Out/ }),
    );

    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(onSignOut).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["Cancel button", async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    }],
    ["Escape key", async (user: ReturnType<typeof userEvent.setup>) => {
      await user.keyboard("{Escape}");
    }],
  ])("returns focus to the profile trigger when the confirm dialog closes with %s", async (_label, close) => {
    const user = userEvent.setup();

    render(<ProfilePopover fullName="Yaw Boateng" />);

    const trigger = screen.getByRole("button", { name: /Yaw Boateng/ });
    await user.click(trigger);
    await user.click(
      within(screen.getByRole("menu")).getByRole("menuitem", { name: /Sign Out/ }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await close(user);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it("skips the confirm dialog and signs out immediately when noConfirmSignOut is set", async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();

    render(
      <ProfilePopover
        fullName="Yaw Boateng"
        onSignOut={onSignOut}
        noConfirmSignOut
      />,
    );

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));
    await user.click(
      within(screen.getByRole("menu")).getByRole("menuitem", { name: /Sign Out/ }),
    );

    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders a RoleSelect child between items and Sign Out", async () => {
    const user = userEvent.setup();
    render(
      <ProfilePopover fullName="Yaw Boateng">
        <RoleSelect roles={roles} onClickRole={vi.fn()} />
      </ProfilePopover>,
    );

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));
    const menu = screen.getByRole("menu", { name: "Yaw Boateng" });

    // Inside the menu its trigger is a menuitem that opens a submenu.
    const viewAs = within(menu).getByRole("menuitem", { name: /View as/ });
    expect(viewAs).toHaveAttribute("aria-haspopup", "menu");
    expect(within(menu).getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "My Profile",
      "Account Settings",
      "Help and Support",
      viewAs.textContent,
      "Sign Out",
    ]);
  });

  // The theme is switched from the header's accessibility panel, so the profile menu carries no toggle.
  it("renders no theme toggle, even under a ThemeProvider", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider defaultTheme="light" storageKey="">
        <ProfilePopover fullName="Yaw Boateng" />
      </ThemeProvider>,
    );

    await user.click(screen.getByRole("button", { name: /Yaw Boateng/ }));
    expect(
      screen.queryByRole("button", { name: /Switch to (dark|light) mode/ }),
    ).not.toBeInTheDocument();
  });
});

describe("ProfilePopover — user/variant header trigger", () => {
  const user = {
    name: "Kwame",
    role: "Admin",
    initials: "KA",
    email: "kwame@example.com",
  };

  it("renders user name and role in trigger", () => {
    render(<ProfilePopover user={user} />);
    expect(screen.getByText("Kwame")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("forwards ref to the trigger", () => {
    const ref = createRef<HTMLDivElement>();
    render(<ProfilePopover user={user} ref={ref} />);
    // The header trigger is a <button>: Radix spreads type/aria-haspopup/
    // aria-expanded onto it, and those are only valid on a real control.
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it("opens the unified profile popover with email", async () => {
    const userEvents = userEvent.setup();
    render(<ProfilePopover user={user} variant="full" />);

    await userEvents.click(screen.getByText("Kwame"));
    const menu = screen.getByRole("menu", { name: "Kwame" });
    expect(menu).toHaveAccessibleDescription("kwame@example.com");
    expect(
      within(menu).getByRole("menuitem", { name: /Sign Out/ }),
    ).toBeInTheDocument();
  });

  it("opens the same popover for the avatar-only variant", async () => {
    const userEvents = userEvent.setup();

    const { container } = render(
      <ProfilePopover user={user} variant="avatar" />,
    );

    const trigger = container.querySelector(".nova-app-header__profile")!;
    await userEvents.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("renders a custom items array and calls their callbacks", async () => {
    const userEvents = userEvent.setup();
    const onProfileClick = vi.fn();
    const onSignOut = vi.fn();
    render(
      <ProfilePopover
        user={user}
        items={[{ label: "My Profile", onClick: onProfileClick }]}
        onSignOut={onSignOut}
      />,
    );

    await userEvents.click(screen.getByText("Kwame"));
    await userEvents.click(
      within(screen.getByRole("menu")).getByRole("menuitem", { name: /My Profile/ }),
    );
    await userEvents.click(screen.getByText("Kwame"));
    await userEvents.click(
      within(screen.getByRole("menu")).getByRole("menuitem", { name: /Sign Out/ }),
    );

    expect(onProfileClick).toHaveBeenCalledTimes(1);
    expect(onSignOut).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog");
    await userEvents.click(
      within(dialog).getByRole("button", { name: "Sign Out" }),
    );
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("renders extra composable content as children", async () => {
    const userEvents = userEvent.setup();
    render(
      <ProfilePopover user={user}>
        <RoleSelect roles={roles} onClickRole={vi.fn()} />
      </ProfilePopover>,
    );

    await userEvents.click(screen.getByText("Kwame"));
    expect(
      screen.getByRole("menuitem", { name: /View as/ }),
    ).toBeInTheDocument();
  });
});

describe("ProfilePopover: the person's name is read once", () => {
  const person = { name: "Ama Mensah", role: "Registrar", initials: "AM", email: "ama@example.org" };

  it("names the header trigger once, beside the visible name", () => {
    render(<ProfilePopover user={person} />);

    // jsdom joins inline spans without the space a browser's layout adds.
    expect(screen.getByRole("button")).toHaveAccessibleName(/^Ama Mensah\s*Registrar$/);
    expect(screen.queryByRole("img", { name: "Ama Mensah" })).not.toBeInTheDocument();
  });

  it("names the avatar-only trigger by the avatar, the only thing it shows", () => {
    render(<ProfilePopover user={person} variant="avatar" />);

    expect(screen.getByRole("button")).toHaveAccessibleName("Ama Mensah");
  });

  it("names the default trigger once, beside the visible name", () => {
    render(<ProfilePopover fullName="Ama Mensah" email="ama@example.org" />);

    expect(screen.getByRole("button")).toHaveAccessibleName(/^Ama Mensah\s*ama@example\.org$/);
  });

  it("reads the name once in the open menu header", async () => {
    const userEvents = userEvent.setup();
    render(<ProfilePopover user={person} />);

    await userEvents.click(screen.getByRole("button"));
    const menu = screen.getByRole("menu");

    expect(within(menu).queryByRole("img")).not.toBeInTheDocument();
    expect(within(menu).getAllByText("Ama Mensah")).toHaveLength(1);
  });
});
