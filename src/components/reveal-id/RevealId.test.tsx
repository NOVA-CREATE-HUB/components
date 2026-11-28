import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { RevealId } from "./RevealId";

const EVENT_ID = "8e396ac1-16c5-4520-9b6c-4035f919fdda";

const OTHER_ID = "b0b0b0b0-0000-4000-8000-000000000000";

describe("RevealId", () => {
  it("keeps the value off the page until it is asked for, and never as a field", async () => {
    const user = userEvent.setup();
    render(<RevealId value={EVENT_ID} label="event ID" />);

    expect(screen.queryByText(EVENT_ID)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show event ID" }));

    expect(screen.getByText(EVENT_ID)).toBeVisible();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("copies the value and says so", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const onCopied = vi.fn();
    render(<RevealId value={EVENT_ID} label="event ID" defaultRevealed onCopied={onCopied} />);

    await user.click(screen.getByRole("button", { name: "Copy event ID" }));

    expect(writeText).toHaveBeenCalledWith(EVENT_ID);
    expect(onCopied).toHaveBeenCalledWith(EVENT_ID);
    expect(screen.getByRole("status")).toHaveTextContent("Event ID copied");
  });

  it("says copied once: the status changes, the button keeps its name", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<RevealId value={EVENT_ID} label="event ID" defaultRevealed />);

    const button = screen.getByRole("button", { name: "Copy event ID" });

    await user.click(button);

    expect(screen.getByRole("status")).toHaveTextContent("Event ID copied");
    expect(button).toHaveAccessibleName("Copy event ID");
    expect(screen.queryByRole("button", { name: /^Copied/ })).not.toBeInTheDocument();
  });

  it("hides the value again", async () => {
    const user = userEvent.setup();
    const onRevealedChange = vi.fn();
    render(<RevealId value={EVENT_ID} label="event ID" defaultRevealed onRevealedChange={onRevealedChange} />);

    await user.click(screen.getByRole("button", { name: "Hide event ID" }));

    expect(screen.queryByText(EVENT_ID)).not.toBeInTheDocument();
    expect(onRevealedChange).toHaveBeenCalledWith(false);
  });

  it("moves the focus to Copy on Show and back to Show on Hide", async () => {
    const user = userEvent.setup();
    render(<RevealId value={EVENT_ID} label="event ID" />);

    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    expect(screen.getByRole("button", { name: "Copy event ID" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Hide event ID" }));
    expect(screen.getByRole("button", { name: "Show event ID" })).toHaveFocus();
  });

  it("hides another record's value and forgets the copy", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const { rerender } = render(<RevealId value={EVENT_ID} label="event ID" />);

    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    await user.click(screen.getByRole("button", { name: "Copy event ID" }));
    expect(screen.getByRole("status")).toHaveTextContent("Event ID copied");

    rerender(<RevealId value="b0b0b0b0-0000-4000-8000-000000000000" label="event ID" />);

    expect(screen.queryByText("b0b0b0b0-0000-4000-8000-000000000000")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show event ID" })).toBeVisible();
  });

  it("does not mark a new record copied when a copy of the last one finishes late", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    vi.spyOn(navigator.clipboard, "writeText").mockReturnValue(new Promise<void>((resolve) => { finish = resolve; }));
    const { rerender } = render(<RevealId value={EVENT_ID} label="event ID" defaultRevealed />);

    await user.click(screen.getByRole("button", { name: "Copy event ID" }));
    rerender(<RevealId value={OTHER_ID} label="event ID" />);
    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    await act(async () => finish());

    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("tells a controlled parent that another record starts hidden", async () => {
    const user = userEvent.setup();
    const changes: boolean[] = [];

    function Parent({ value }: { value: string }) {
      const [revealed, setRevealed] = useState(false);

      return <RevealId value={value} label="event ID" revealed={revealed} onRevealedChange={(next) => { changes.push(next); setRevealed(next); }} />;
    }

    const { rerender } = render(<Parent value={EVENT_ID} />);

    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    rerender(<Parent value={OTHER_ID} />);

    expect(changes).toEqual([true, false]);
    expect(screen.queryByText(OTHER_ID)).not.toBeInTheDocument();
  });

  it("keeps another record hidden after the reader hid the last one, whatever defaultRevealed says", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RevealId value={EVENT_ID} label="event ID" defaultRevealed />);

    await user.click(screen.getByRole("button", { name: "Hide event ID" }));
    rerender(<RevealId value={OTHER_ID} label="event ID" defaultRevealed />);

    expect(screen.queryByText(OTHER_ID)).not.toBeInTheDocument();
  });

  it("shows a value that loads after Show when the record key stays the same", async () => {
    const user = userEvent.setup();

    function Masked() {
      const [value, setValue] = useState("********");

      return <RevealId value={value} recordKey="event-1" label="event ID" onRevealedChange={(next) => next && setValue(EVENT_ID)} />;
    }

    render(<Masked />);
    await user.click(screen.getByRole("button", { name: "Show event ID" }));

    expect(screen.getByText(EVENT_ID)).toBeVisible();
  });

  it("moves the focus to Show when another record removes the focused Copy", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RevealId value={EVENT_ID} label="event ID" />);

    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    expect(screen.getByRole("button", { name: "Copy event ID" })).toHaveFocus();

    rerender(<RevealId value={OTHER_ID} label="event ID" />);

    expect(screen.getByRole("button", { name: "Show event ID" })).toHaveFocus();
  });

  it("puts the focus on Copy when a controlled parent reveals the value a little later", async () => {
    const user = userEvent.setup();

    function Checked() {
      const [revealed, setRevealed] = useState(false);

      // A permission check or a load before the value is shown.
      return <RevealId value={EVENT_ID} label="event ID" revealed={revealed} onRevealedChange={(next) => window.setTimeout(() => setRevealed(next), 120)} />;
    }

    render(<Checked />);
    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
    });

    expect(screen.getByRole("button", { name: "Copy event ID" })).toHaveFocus();
  });

  it("does not take the focus back once the reader has moved on before a late reveal", async () => {
    const user = userEvent.setup();

    function Checked() {
      const [revealed, setRevealed] = useState(false);

      return (
        <>
          <RevealId value={EVENT_ID} label="event ID" revealed={revealed} onRevealedChange={(next) => window.setTimeout(() => setRevealed(next), 120)} />
          <button type="button">Elsewhere</button>
        </>
      );
    }

    render(<Checked />);
    await user.click(screen.getByRole("button", { name: "Show event ID" }));
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
    });

    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it.each([
    ["the next record and hidden together", OTHER_ID],
    ["only hidden", EVENT_ID],
  ])("moves the focus to Show when a controlled parent sets %s", async (_case, nextValue) => {
    const { rerender } = render(<RevealId value={EVENT_ID} label="event ID" revealed onRevealedChange={() => undefined} />);

    act(() => screen.getByRole("button", { name: "Hide event ID" }).focus());

    rerender(<RevealId value={nextValue} label="event ID" revealed={false} onRevealedChange={() => undefined} />);

    expect(screen.getByRole("button", { name: "Show event ID" })).toHaveFocus();
  });

  it("forgets a copy once the value is hidden", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<RevealId value={EVENT_ID} label="event ID" defaultRevealed />);

    await user.click(screen.getByRole("button", { name: "Copy event ID" }));
    await user.click(screen.getByRole("button", { name: "Hide event ID" }));
    await user.click(screen.getByRole("button", { name: "Show event ID" }));

    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});
