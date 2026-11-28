import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button/Button";
import { cssRule } from "../../test/css-rule";
import { requiredElement } from "../../test/required-element";
import {
  Modal, ModalBody, ModalClose, ModalContent, ModalDescription,
  ModalFooter, ModalHeader, ModalTitle, useModal,
} from "./Modal";

/** The modal overlay on screen, checked rather than cast. */
function overlayElement(): HTMLElement {
  const overlay = document.querySelector(".nova-modal__overlay");

  if (!(overlay instanceof HTMLElement)) throw new Error("no modal overlay on screen");

  return overlay;
}

/** The focused element, checked rather than cast. */
function focusedElement(): HTMLElement {
  const active = document.activeElement;

  if (!(active instanceof HTMLElement)) throw new Error("nothing has focus");

  return active;
}

function ControlledModal({ children, compound = false }: { children?: ReactNode; compound?: boolean }) {
  const [open, setOpen] = useState(false);

  return <>
    <Button onClick={() => setOpen(true)}>Open modal</Button>
    <Modal open={open} onOpenChange={setOpen} title={compound ? undefined : "Review changes"}>
      {children}
    </Modal>
  </>;
}

describe("Modal", () => {
  it("opens when the caller changes open state", async () => {
    const user = userEvent.setup();
    render(<ControlledModal>Body content</ControlledModal>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open modal" }));
    expect(screen.getByRole("dialog", { name: "Review changes" })).toBeInTheDocument();
  });

  it("renders title and description with accessible roles", () => {
    render(<Modal open title="Review changes" description="Check these items before publishing." />);
    const dialog = screen.getByRole("dialog", { name: "Review changes" });
    expect(dialog).toHaveAccessibleDescription("Check these items before publishing.");
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("renders header, body, and footer layout regions", async () => {
    const user = userEvent.setup();
    render(
      <ControlledModal compound>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>Review changes</ModalTitle>
            <ModalDescription>Check these items.</ModalDescription>
          </ModalHeader>
          <ModalBody>Body content</ModalBody>
          <ModalFooter actions={[{ label: "Publish" }, { label: "Cancel", variant: "outline" }]} />
        </ModalContent>
      </ControlledModal>,
    );
    await user.click(screen.getByRole("button", { name: "Open modal" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Review changes").closest(".nova-modal__header")).not.toBeNull();
    expect(within(dialog).getByText("Body content").closest(".nova-modal__body")).not.toBeNull();
    expect(within(dialog).getByRole("button", { name: "Publish" }).closest(".nova-modal__footer")).not.toBeNull();
    expect(document.querySelectorAll(".nova-modal__overlay")).toHaveLength(1);
  });

  it("uses the current default frame and circled close button", () => {
    const { container } = render(<Modal open title="Review changes" />);
    expect(screen.getByRole("dialog")).toHaveClass("nova-modal");
    expect(screen.getByRole("dialog")).not.toHaveClass("nova-modal--max");
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass("nova-modal__close");
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the dim overlay by default", () => {
    render(<Modal open title="Review changes" />);
    expect(document.querySelector(".nova-modal__overlay")).not.toHaveClass("nova-modal__overlay--blur");
    expect(screen.getByRole("dialog")).not.toHaveClass("nova-modal--lock");
  });

  it("localizes Close while preserving dismissal", async () => {
    const change = vi.fn();
    render(<Modal open title="Vérifier les fichiers" closeLabel="Fermer" onOpenChange={change} />);
    await userEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(change).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("blurs the page behind a lock on compound content", () => {
    render(
      <Modal defaultOpen>
        <ModalContent backdrop="blur" aria-describedby={undefined}>
          <ModalHeader><ModalTitle>Are you still there?</ModalTitle></ModalHeader>
        </ModalContent>
      </Modal>,
    );
    expect(document.querySelector(".nova-modal__overlay")).toHaveClass("nova-modal__overlay--blur");
    expect(screen.getByRole("dialog")).toHaveClass("nova-modal--lock");
  });

  it("blurs the page through the props API", () => {
    render(<Modal open title="Are you still there?" backdrop="blur" />);
    expect(document.querySelector(".nova-modal__overlay")).toHaveClass("nova-modal__overlay--blur");
    expect(screen.getByRole("dialog")).toHaveClass("nova-modal--lock");
  });

  it("does not dismiss a lock on Escape or an outside click", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Modal open onOpenChange={onOpenChange}>
        <ModalContent backdrop="blur" aria-describedby={undefined}>
          <ModalHeader><ModalTitle>Are you still there?</ModalTitle></ModalHeader>
        </ModalContent>
      </Modal>,
    );
    await user.keyboard("{Escape}");
    await user.click(overlayElement());
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("lets a caller's own dismiss handler decide on a lock", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onEscapeKeyDown = vi.fn();
    render(
      <Modal open onOpenChange={onOpenChange}>
        <ModalContent backdrop="blur" onEscapeKeyDown={onEscapeKeyDown} aria-describedby={undefined}>
          <ModalHeader><ModalTitle>Are you still there?</ModalTitle></ModalHeader>
        </ModalContent>
      </Modal>,
    );
    await user.keyboard("{Escape}");
    expect(onEscapeKeyDown).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("lets a caller's pointer-down handler decide an outside click on a lock", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onPointerDownOutside = vi.fn();
    render(
      <Modal open onOpenChange={onOpenChange}>
        <ModalContent backdrop="blur" onPointerDownOutside={onPointerDownOutside} aria-describedby={undefined}>
          <ModalHeader><ModalTitle>Are you still there?</ModalTitle></ModalHeader>
        </ModalContent>
      </Modal>,
    );
    await user.click(overlayElement());
    expect(onPointerDownOutside).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("lets a caller's interact-outside handler decide an outside click on a lock", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onInteractOutside = vi.fn();
    render(
      <Modal open onOpenChange={onOpenChange}>
        <ModalContent backdrop="blur" onInteractOutside={onInteractOutside} aria-describedby={undefined}>
          <ModalHeader><ModalTitle>Are you still there?</ModalTitle></ModalHeader>
        </ModalContent>
      </Modal>,
    );
    await user.click(overlayElement());
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not close a lock when focus leaves it, even with a pointer-down handler", () => {
    const onOpenChange = vi.fn();
    const onPointerDownOutside = vi.fn();
    render(
      <>
        <button type="button">Page behind</button>
        <Modal open onOpenChange={onOpenChange}>
          <ModalContent backdrop="blur" onPointerDownOutside={onPointerDownOutside} aria-describedby={undefined}>
            <ModalHeader><ModalTitle>Are you still there?</ModalTitle></ModalHeader>
            <button type="button">Stay</button>
          </ModalContent>
        </Modal>
      </>,
    );
    // jsdom does not announce focus moves on its own, so the focus-out is dispatched directly.
    focusedElement().blur();
    screen.getByText("Page behind").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(onPointerDownOutside).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("marks the page only while a lock is open", () => {
    const { rerender } = render(<Modal open onOpenChange={vi.fn()} title="Plain" />);
    expect(document.documentElement).not.toHaveAttribute("data-nova-lock");
    rerender(<Modal open onOpenChange={vi.fn()} title="Are you still there?" backdrop="blur" />);
    expect(document.documentElement).toHaveAttribute("data-nova-lock");
    rerender(<Modal open={false} onOpenChange={vi.fn()} title="Are you still there?" backdrop="blur" />);
    expect(document.documentElement).not.toHaveAttribute("data-nova-lock");
  });

  it("leaves the close decision with controlled callers", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Modal open onOpenChange={onOpenChange} title="Review changes" actions={[{ label: "Cancel", variant: "outline" }]} />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("uses max sizing only when requested", () => {
    const { rerender } = render(<Modal open title="Preview" size="max"><p>File contents</p></Modal>);
    expect(screen.getByRole("dialog")).toHaveClass("nova-modal--max");
    expect(screen.getByText("File contents")).toBeVisible();
    rerender(<Modal open title="Preview"><p>File contents</p></Modal>);
    expect(screen.getByRole("dialog")).not.toHaveClass("nova-modal--max");
  });

  it("supports max sizing on compound content", async () => {
    const user = userEvent.setup();
    render(
      <Modal defaultOpen>
        <ModalContent size="max" aria-describedby={undefined}>
          <ModalHeader><ModalTitle>Workspace</ModalTitle></ModalHeader>
          <ModalBody>Workspace content</ModalBody>
          <ModalFooter>
            <ModalClose asChild><Button>Done</Button></ModalClose>
          </ModalFooter>
        </ModalContent>
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveClass("nova-modal--max");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("scrolls only the body at the default size, so the actions stay in view", () => {
    render(
      <Modal open onOpenChange={vi.fn()} title="Long form" actions={[{ label: "Save" }, { label: "Cancel", variant: "outline" }]}>
        <p>Content longer than the window</p>
      </Modal>,
    );

    const dialog = screen.getByRole("dialog");

    // The parts the rules below select on are direct children of the dialog.
    requiredElement(dialog.querySelector<HTMLElement>(":scope > .nova-modal__body"));
    requiredElement(dialog.querySelector<HTMLElement>(":scope > .nova-modal__footer"));

    expect(cssRule(".nova-modal:has(> .nova-modal__body)").overflow).toBe("hidden");
    expect(cssRule(".nova-modal > .nova-modal__body").overflowY).toBe("auto");
    expect(cssRule(".nova-modal > .nova-modal__body").minHeight).toBe("0px");
    expect(cssRule(".nova-modal:has(> .nova-modal__body) > .nova-modal__footer").flexShrink).toBe("0");
  });

  it("closes when Escape is pressed and restores opener focus", async () => {
    const user = userEvent.setup();
    render(<ControlledModal />);
    const opener = screen.getByRole("button", { name: "Open modal" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("closes when the overlay is clicked", async () => {
    const user = userEvent.setup();
    render(<Modal defaultOpen title="Review changes" />);
    const overlay = document.querySelector(".nova-modal__overlay");
    expect(overlay).not.toBeNull();

    if (!overlay) throw new Error("Missing Modal overlay");
    await user.click(overlay);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes when the close button is clicked", async () => {
    const user = userEvent.setup();
    render(<Modal defaultOpen title="Review changes" />);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("merges classNames onto overlay, content, header and actions", () => {
    render(
      <Modal open title="Review changes" description="Check these items." className="custom-root"
        classNames={{ overlay: "custom-overlay", content: "custom-content", header: "custom-header", body: "custom-body", footer: "custom-footer" }}
        actions={[{ label: "Publish", closes: false }, { label: "Cancel", variant: "outline" }]}>
        Body content
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveClass("custom-root", "custom-content");
    expect(document.querySelector(".nova-modal__overlay")).toHaveClass("custom-overlay");
    expect(screen.getByText("Review changes").closest(".nova-modal__header")).toHaveClass("custom-header");
    expect(screen.getByText("Body content").closest(".nova-modal__body")).toHaveClass("custom-body");
    expect(screen.getByRole("button", { name: "Publish" }).closest(".nova-modal__footer")).toHaveClass("custom-footer");
    const labels = [...document.querySelectorAll(".nova-modal__footer button")].map(button => button.textContent);
    expect(labels).toEqual(["Cancel", "Publish"]);
  });

  it("draws the wide size", () => {
    render(<Modal open size="wide" title="Check file" />);
    expect(screen.getByRole("dialog")).toHaveClass("nova-modal--wide");
  });
});

describe("Modal preventClose", () => {
  function GuardedModal({ onSave }: { onSave?: () => void }) {
    const [open, setOpen] = useState(true);

    return (
      <Modal open={open} onOpenChange={setOpen} title="Edit record" preventClose
        actions={[{ label: "Cancel", variant: "outline", guarded: true }, { label: "Save", onClick: onSave }]}>
        <input aria-label="Name" />
      </Modal>
    );
  }

  const confirmation = () => screen.getByRole("dialog", { name: "Discard changes?" });
  // The confirmation hides the form from the accessibility tree while it is open.
  const form = () => screen.queryByText("Edit record")?.closest("[role=dialog]") ?? null;

  it.each([
    ["the close button", async (user: ReturnType<typeof userEvent.setup>) =>
      user.click(within(screen.getByRole("dialog", { name: "Edit record" })).getByRole("button", { name: "Close" }))],
    ["Escape", async (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}")],
    ["the overlay", async (user: ReturnType<typeof userEvent.setup>) => user.click(overlayElement())],
    ["a guarded Cancel", async (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole("button", { name: "Cancel" }))],
  ])("asks before %s closes it", async (_route, close) => {
    const user = userEvent.setup();
    render(<GuardedModal />);
    await close(user);
    expect(confirmation()).toBeInTheDocument();
    expect(form()).toBeInTheDocument();
  });

  it("keeps the form open on Keep editing", async () => {
    const user = userEvent.setup();
    render(<GuardedModal />);
    await user.keyboard("{Escape}");
    await user.click(within(confirmation()).getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("dialog", { name: "Discard changes?" })).not.toBeInTheDocument();
    expect(form()).toBeInTheDocument();
  });

  it("closes the form on Discard", async () => {
    const user = userEvent.setup();
    render(<GuardedModal />);
    await user.keyboard("{Escape}");
    await user.click(within(confirmation()).getByRole("button", { name: "Discard" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes without asking from an unguarded Save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<GuardedModal onSave={onSave} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("takes its own wording", async () => {
    const user = userEvent.setup();
    render(
      <Modal defaultOpen title="Edit record" preventClose preventCloseTitle="Leave this form?"
        preventCloseDescription="The draft is not saved." preventCloseConfirmLabel="Leave" preventCloseCancelLabel="Stay" />,
    );
    await user.keyboard("{Escape}");
    const dialog = screen.getByRole("dialog", { name: "Leave this form?" });
    expect(within(dialog).getByText("The draft is not saved.")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Leave" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Stay" })).toBeInTheDocument();
  });

  it("lets a custom Cancel ask through useModal()", async () => {
    function CancelButton() {
      const { requestClose } = useModal();

      return <Button onClick={requestClose}>Back</Button>;
    }

    const user = userEvent.setup();
    render(<Modal defaultOpen title="Edit record" preventClose><CancelButton /></Modal>);
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(confirmation()).toBeInTheDocument();
  });

  it("closes straight away without preventClose", async () => {
    function CancelButton() {
      const { requestClose } = useModal();

      return <Button onClick={requestClose}>Back</Button>;
    }

    const user = userEvent.setup();
    render(<Modal defaultOpen title="Edit record"><CancelButton /></Modal>);
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
