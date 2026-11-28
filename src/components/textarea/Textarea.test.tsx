import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Textarea } from "./Textarea";

describe("Textarea", () => {
  it("forwards ref to the native textarea", () => {
    const ref = createRef<HTMLTextAreaElement>();

    render(<Textarea ref={ref} defaultValue="hello" />);

    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
    expect(ref.current?.value).toBe("hello");
  });

  it("applies invalid styling and aria-invalid", () => {
    render(<Textarea invalid aria-label="Message" />);

    const textarea = screen.getByRole("textbox", { name: "Message" });
    expect(textarea).toHaveClass("nova-textarea--invalid");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
  });

  it("applies disabled styling", () => {
    render(<Textarea disabled aria-label="Message" />);

    expect(screen.getByRole("textbox", { name: "Message" })).toHaveClass(
      "nova-textarea--disabled",
    );
  });

  it("counts what is typed against maxLength", async () => {
    const user = userEvent.setup();
    render(<Textarea showCount maxLength={200} aria-label="Message" />);

    expect(screen.getByText("0/200")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Message" }), "hello");
    expect(screen.getByText("5/200")).toBeInTheDocument();
  });

  it("counts a controlled value and a default value", () => {
    const { rerender } = render(<Textarea showCount maxLength={10} defaultValue="abc" aria-label="Message" />);
    expect(screen.getByText("3/10")).toBeInTheDocument();

    rerender(<Textarea showCount maxLength={10} value="abcdef" onChange={() => {}} aria-label="Message" />);
    expect(screen.getByText("6/10")).toBeInTheDocument();
  });

  it("has no counter unless asked", () => {
    const { container } = render(<Textarea maxLength={200} aria-label="Message" />);

    expect(container.querySelector(".nova-textarea__count")).toBeNull();
  });
});
