import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { RemoveButton } from "./RemoveButton";

describe("RemoveButton", () => {
  it("is a button named by its label", () => {
    render(<RemoveButton label="Remove Finance" />);

    expect(screen.getByRole("button", { name: "Remove Finance" })).toHaveAttribute("type", "button");
  });

  it("calls onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<RemoveButton label="Remove" onClick={onClick} />);

    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does nothing when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<RemoveButton label="Remove" disabled onClick={onClick} />);

    await user.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<RemoveButton ref={ref} label="Remove" />);

    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});
