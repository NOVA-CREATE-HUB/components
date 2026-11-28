import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmPopup } from "./ConfirmPopup";

const trigger = <button type="button">Open</button>;

async function open() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Open" }));

  return user;
}

describe("ConfirmPopup", () => {
  it("is closed until the trigger is pressed, then shows title and description", async () => {
    render(<ConfirmPopup trigger={trigger} title="Delete Ama?" description="Cannot be undone." />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await open();
    expect(screen.getByRole("dialog", { name: "Delete Ama?" })).toBeInTheDocument();
    expect(screen.getByText("Cannot be undone.")).toBeInTheDocument();
  });

  it("has Confirm and Cancel by default, and the labels are props", async () => {
    render(<ConfirmPopup trigger={trigger} title="Sure?" confirmLabel="Yes, do it" cancelLabel="No" />);
    await open();
    expect(screen.getByRole("button", { name: "Yes, do it" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No" })).toBeInTheDocument();
  });

  it("destructive makes the confirm button destructive", async () => {
    render(<ConfirmPopup trigger={trigger} title="Delete?" destructive confirmLabel="Delete" />);
    await open();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("nova-button--primary-destructive");
  });

  it("runs onConfirm and closes", async () => {
    const onConfirm = vi.fn();
    render(<ConfirmPopup trigger={trigger} title="Sure?" onConfirm={onConfirm} />);
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("runs onCancel and closes without confirming", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmPopup trigger={trigger} title="Sure?" onConfirm={onConfirm} onCancel={onCancel} />);
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("cancelLabel null leaves a single button", async () => {
    render(<ConfirmPopup trigger={trigger} title="Publish?" cancelLabel={null} confirmLabel="Publish" />);
    await open();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
  });

  it("confirmDisabled disables confirm and renders children in the body", async () => {
    render(
      <ConfirmPopup trigger={trigger} title="Reason?" confirmDisabled>
        <input aria-label="Reason" />
      </ConfirmPopup>,
    );
    await open();
    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
    expect(screen.getByLabelText("Reason")).toBeInTheDocument();
  });

  it("a returned promise shows loading, and a rejection keeps it open", async () => {
    let reject: (reason?: Error) => void = () => {};

    const onConfirm = vi.fn(() => new Promise<void>((_, rej) => (reject = rej)));
    render(<ConfirmPopup trigger={trigger} title="Sure?" onConfirm={onConfirm} />);
    const user = await open();
    await user.click(screen.getByRole("button", { name: /Confirm/ }));
    expect(screen.getByRole("button", { name: /Confirm|Loading/ })).toBeDisabled();
    reject(new Error("nope"));
    await screen.findByRole("dialog");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("is controllable and reports changes", async () => {
    const onOpenChange = vi.fn();
    render(<ConfirmPopup open title="Sure?" onOpenChange={onOpenChange} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("actions replace the default buttons", async () => {
    const onClick = vi.fn();
    render(
      <ConfirmPopup
        trigger={trigger}
        title="Pick"
        actions={[{ label: "Keep", variant: "outline" }, { label: "Remove", variant: "primary-destructive", onClick }]}
      />,
    );
    const user = await open();
    expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("hides the close button on request", async () => {
    render(<ConfirmPopup trigger={trigger} title="Sure?" showCloseButton={false} />);
    await open();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });
});
