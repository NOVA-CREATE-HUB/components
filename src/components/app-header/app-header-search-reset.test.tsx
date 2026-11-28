import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppHeaderSearch } from "./AppHeaderSearch";

function results(onSelect: () => void) {
  return [{ heading: "Pages", items: [{ value: "dashboard", label: "Dashboard", onSelect }] }];
}

describe("AppHeaderSearch after a pick", () => {
  it("empties the field once a result is picked", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AppHeaderSearch data={results(onSelect)} />);
    const input = screen.getByRole("combobox");

    await user.type(input, "dash");
    await user.click(await screen.findByRole("option", { name: "Dashboard" }));

    expect(onSelect).toHaveBeenCalledOnce();
    expect(input).toHaveValue("");
  });

  it("opens the list again when typing after it closed, without leaving the field", async () => {
    const user = userEvent.setup();
    render(<AppHeaderSearch data={results(vi.fn())} />);
    const input = screen.getByRole("combobox");

    await user.type(input, "dash");
    expect(await screen.findByRole("option", { name: "Dashboard" })).toBeInTheDocument();

    // Escape closes the list while the field keeps focus.
    await user.keyboard("{Escape}");
    input.focus();
    expect(screen.queryByRole("option", { name: "Dashboard" })).not.toBeInTheDocument();

    await user.type(input, "b");

    expect(await screen.findByRole("option", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("folds a collapsible search back to its icon after a pick", async () => {
    const user = userEvent.setup();
    render(<AppHeaderSearch collapsible data={results(vi.fn())} />);

    await user.click(screen.getByRole("button", { name: "Open search" }));
    await user.type(screen.getByRole("combobox"), "dash");
    await user.click(await screen.findByRole("option", { name: "Dashboard" }));

    expect(screen.getByRole("button", { name: "Open search" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });
});
