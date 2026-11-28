import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button/Button";
import { cssRule } from "../../test/css-rule";
import { requiredElement } from "../../test/required-element";
import {
  Popup,
  PopupAnchor,
  PopupBody,
  PopupClose,
  PopupContent,
  PopupDescription,
  PopupFooter,
  PopupHeader,
  PopupTitle,
  PopupTrigger,
} from "./Popup";

describe("Popup (props)", () => {
  it("scrolls only the body at the default size, so the actions stay in view", () => {
    render(<Popup open title="Long form" actions={[{ label: "Save" }]}><p>Content longer than the window</p></Popup>);

    const dialog = screen.getByRole("dialog");

    // The parts the rules below select on are direct children of the dialog.
    requiredElement(dialog.querySelector<HTMLElement>(":scope > .nova-popup__body"));
    requiredElement(dialog.querySelector<HTMLElement>(":scope > .nova-popup__footer"));

    expect(cssRule(".nova-popup:has(> .nova-popup__body)").overflow).toBe("hidden");
    expect(cssRule(".nova-popup > .nova-popup__body").overflowY).toBe("auto");
    expect(cssRule(".nova-popup:has(> .nova-popup__body) > .nova-popup__footer").flexShrink).toBe("0");
  });

  it("uses max sizing only when requested and keeps body content accessible", () => {
    const { rerender } = render(<Popup open title="Preview" size="max"><p>File contents</p></Popup>);
    expect(screen.getByRole("dialog")).toHaveClass("nova-popup--max");
    expect(screen.getByText("File contents")).toBeVisible();
    rerender(<Popup open title="Preview"><p>File contents</p></Popup>);
    expect(screen.getByRole("dialog")).not.toHaveClass("nova-popup--max");
  });
  it("opens from its trigger and shows title, description, body and actions", async () => {
    const user = userEvent.setup();
    render(
      <Popup
        trigger={<Button>Open</Button>}
        title="Sign out?"
        description="You'll need to sign in again."
        actions={[{ label: "Sign out" }]}
      >
        <p>Body copy</p>
      </Popup>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open" }));

    const dialog = screen.getByRole("dialog", { name: "Sign out?" });
    expect(within(dialog).getByText("You'll need to sign in again.")).toBeInTheDocument();
    expect(within(dialog).getByText("Body copy")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("opens from state with no trigger at all", () => {
    render(<Popup open title="Hello" />);

    expect(screen.getByRole("dialog", { name: "Hello" })).toBeInTheDocument();
  });

  it("is controlled: asks to close and stays until told", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Popup open onOpenChange={onOpenChange} title="Hello" />);

    await user.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("works with state owned by the caller", async () => {
    const user = userEvent.setup();

    function Owner() {
      const [open, setOpen] = useState(false);

      return (
        <>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <Popup open={open} onOpenChange={setOpen} title="Owned" actions={[{ label: "Done" }]} />
        </>
      );
    }

    render(<Owner />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog", { name: "Owned" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is rendered in a portal with a backdrop, outside the page flow", () => {
    const { container } = render(<Popup open title="Hello" />);

    expect(container).toBeEmptyDOMElement();
    expect(document.querySelector(".nova-popup__overlay")).toBeInTheDocument();
    expect(screen.getByRole("dialog").parentElement).toBe(document.body);
  });

  it("closes from the circled X, which is on by default", async () => {
    const user = userEvent.setup();
    render(<Popup defaultOpen title="Hello" />);

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("hides the X when asked", () => {
    render(<Popup defaultOpen title="Hello" showCloseButton={false} />);

    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Popup trigger={<Button>Open</Button>} title="Hello" />);
    const trigger = screen.getByRole("button", { name: "Open" });

    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("returns focus to the button that opened it from state", async () => {
    const user = userEvent.setup();

    function Owner() {
      const [open, setOpen] = useState(false);

      return (
        <>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <Popup open={open} onOpenChange={setOpen} title="Owned" actions={[{ label: "Done" }]} />
        </>
      );
    }

    render(<Owner />);
    const opener = screen.getByRole("button", { name: "Open" });

    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("names itself from aria-label when the title is a node", () => {
    render(<Popup open title={<span>Rich</span>} aria-label="Plain name" />);

    expect(screen.getByRole("dialog", { name: "Plain name" })).toBeInTheDocument();
  });

  it("does not point at a description it does not have", () => {
    render(<Popup open title="Hello" />);

    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-describedby");
  });

  it("describes itself when it has a description", () => {
    render(<Popup open title="Hello" description="More detail" />);

    expect(screen.getByRole("dialog")).toHaveAccessibleDescription("More detail");
  });

  it("merges className and classNames onto the parts", () => {
    render(
      <Popup
        open
        title="Hello"
        description="Detail"
        actions={[{ label: "Go" }]}
        className="custom-root"
        classNames={{
          overlay: "custom-overlay",
          header: "custom-header",
          title: "custom-title",
          description: "custom-description",
          footer: "custom-footer",
          close: "custom-close",
        }}
      >
        Body
      </Popup>,
    );

    expect(screen.getByRole("dialog")).toHaveClass("nova-popup", "custom-root");
    expect(document.querySelector(".nova-popup__overlay")).toHaveClass("custom-overlay");
    expect(screen.getByText("Hello").closest(".nova-popup__header")).toHaveClass("custom-header");
    expect(screen.getByText("Hello")).toHaveClass("custom-title");
    expect(screen.getByText("Detail")).toHaveClass("custom-description");
    expect(screen.getByRole("button", { name: "Go" }).closest(".nova-popup__footer")).toHaveClass(
      "custom-footer",
    );
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass("custom-close");
  });

  it("has one size: no size classes", () => {
    render(<Popup open title="Hello" />);

    expect(screen.getByRole("dialog").className).not.toMatch(/nova-popup--(xs|sm|md|lg|xl)/);
  });
});

describe("Popup actions", () => {
  it("wires each action, with its variant, and closes after", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <Popup
        defaultOpen
        title="Delete?"
        actions={[
          { label: "Delete", variant: "primary-destructive", onClick: onConfirm },
          { label: "Cancel", variant: "outline", onClick: onCancel },
        ]}
      />,
    );

    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass(
      "nova-button--primary-destructive",
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("nova-button--outline");

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the popup open for an action with closes: false", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Popup defaultOpen title="Hello" actions={[{ label: "Apply", closes: false, onClick }]} />);

    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not fire a disabled action", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Popup defaultOpen title="Hello" actions={[{ label: "Save", disabled: true, onClick }]} />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("uses medium buttons", () => {
    render(<Popup defaultOpen title="Hello" actions={[{ label: "Go" }]} />);

    expect(screen.getByRole("button", { name: "Go" })).toHaveClass("nova-button--md");
  });

  it("puts the dismissive action first and the primary last, whatever the order given", () => {
    render(
      <Popup
        defaultOpen
        title="Hello"
        actions={[{ label: "Sign", closes: false }, { label: "Cancel", variant: "outline" }]}
      />,
    );

    const labels = [...document.querySelectorAll(".nova-popup__footer button")].map((button) => button.textContent);

    expect(labels).toEqual(["Cancel", "Sign"]);
  });

  it("gives every action the same wrapper, so the shares are equal", () => {
    render(
      <Popup
        defaultOpen
        title="Hello"
        actions={[{ label: "Cancel", variant: "outline" }, { label: "Sign", closes: false }]}
      />,
    );

    const items = document.querySelectorAll(".nova-popup__footer .nova-button-list__item");

    expect(items).toHaveLength(2);
    items.forEach((item) => expect(item.firstElementChild?.tagName).toBe("BUTTON"));
  });

  it.each([1, 2, 3, 4])("puts %i actions in the one footer row", (count) => {
    render(
      <Popup
        defaultOpen
        title="Hello"
        actions={Array.from({ length: count }, (_, index) => ({ label: `Action ${index + 1}` }))}
      />,
    );

    const footer = document.querySelector(".nova-popup__footer");
    expect(footer?.querySelectorAll("button")).toHaveLength(count);
    expect(footer?.className).not.toMatch(/footer--/);
  });

  it("renders no footer without actions", () => {
    render(<Popup defaultOpen title="Hello" />);

    expect(document.querySelector(".nova-popup__footer")).toBeNull();
  });
});

describe("Popup (deprecated compound parts)", () => {
  it("still opens from PopupTrigger and renders every part", async () => {
    const user = userEvent.setup();
    render(
      <Popup>
        <PopupTrigger asChild>
          <Button>Open</Button>
        </PopupTrigger>
        <PopupContent>
          <PopupHeader>
            <PopupTitle>Title</PopupTitle>
            <PopupDescription>Description text</PopupDescription>
          </PopupHeader>
          <PopupBody>Body content</PopupBody>
          <PopupFooter actions={[{ label: "Confirm" }, { label: "Cancel", variant: "outline" }]} />
        </PopupContent>
      </Popup>,
    );

    await user.click(screen.getByRole("button", { name: "Open" }));

    const dialog = screen.getByRole("dialog", { name: "Title" });
    expect(dialog).toHaveAccessibleDescription("Description text");
    expect(within(dialog).getByText("Body content").closest(".nova-popup__body")).not.toBeNull();
    expect(within(dialog).getByRole("button", { name: "Confirm" })).toBeInTheDocument();
  });

  it("is centred and dimmed, with no anchor needed", () => {
    render(
      <Popup open>
        <PopupContent aria-label="Sign out?">
          <PopupTitle>Sign out?</PopupTitle>
        </PopupContent>
      </Popup>,
    );

    expect(screen.getByRole("dialog")).toHaveClass("nova-popup");
    expect(document.querySelector(".nova-popup__overlay")).toBeInTheDocument();
  });

  it("ignores the old placement props instead of putting them on the page", () => {
    render(
      <Popup open>
        <PopupContent
          aria-label="Placed"
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          avoidCollisions={false}
        >
          <PopupTitle>Placed</PopupTitle>
        </PopupContent>
      </Popup>,
    );

    const dialog = screen.getByRole("dialog");

    for (const attribute of ["side", "align", "sideoffset", "collisionpadding", "avoidcollisions"]) {
      expect(dialog).not.toHaveAttribute(attribute);
    }
  });

  it("ignores the old modal and anchor parts", () => {
    render(
      <Popup open modal>
        <PopupAnchor virtualRef={{ current: null }} />
        <PopupContent aria-label="Anchored once">
          <PopupTitle>Anchored once</PopupTitle>
        </PopupContent>
      </Popup>,
    );

    expect(screen.getByRole("dialog", { name: "Anchored once" })).toBeInTheDocument();
  });

  it("closes from a PopupClose action", async () => {
    const user = userEvent.setup();
    render(
      <Popup defaultOpen>
        <PopupContent aria-label="Close me">
          <PopupClose asChild>
            <Button>Dismiss</Button>
          </PopupClose>
        </PopupContent>
      </Popup>,
    );

    await user.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a close button when showCloseButton is set", async () => {
    const user = userEvent.setup();
    render(
      <Popup defaultOpen>
        <PopupContent aria-label="With close" showCloseButton>
          Body
        </PopupContent>
      </Popup>,
    );

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
