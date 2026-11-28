import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ListItem } from "./ListItem";

describe("ListItem", () => {
  it("renders title, description, icon and plain-text trailing", () => {
    const { container } = render(
      <ListItem
        icon={<svg data-testid="icon" />}
        title="First Member"
        description="Judge · appointed by Governance Board"
        trailing="Term ended"
      />,
    );

    expect(screen.getByText("First Member")).toBeInTheDocument();
    expect(screen.getByText("Judge · appointed by Governance Board")).toBeInTheDocument();
    expect(screen.getByText("Term ended")).toBeInTheDocument();
    expect(container.querySelector(".nova-list-item__icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("renders a component in the trailing slot and keeps it interactive", () => {
    render(<ListItem title="Row" trailing={<button type="button">Edit</button>} />);
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("omits optional parts when not given", () => {
    const { container } = render(<ListItem title="Row" />);
    expect(container.querySelector(".nova-list-item__icon")).toBeNull();
    expect(container.querySelector(".nova-list-item__description")).toBeNull();
    expect(container.querySelector(".nova-list-item__trailing")).toBeNull();
  });

  it("merges classNames and forwards ref and props", () => {
    const ref = createRef<HTMLDivElement>();
    render(<ListItem ref={ref} title="Row" className="extra" role="listitem" classNames={{ title: "t" }} />);
    expect(ref.current).toBe(screen.getByRole("listitem"));
    expect(ref.current).toHaveClass("nova-list-item", "extra");
    expect(screen.getByText("Row")).toHaveClass("nova-list-item__title", "t");
  });

  it("renders meta beside the title and children under the description", () => {
    const { container } = render(
      <ListItem title="LEAT/2026/ACC/0001" meta="· 56% used" description="Awaiting">
        <span>Extra</span>
      </ListItem>,
    );

    const heading = container.querySelector(".nova-list-item__heading");
    expect(heading).toHaveTextContent("LEAT/2026/ACC/0001");
    expect(heading).toHaveTextContent("· 56% used");
    expect(container.querySelector(".nova-list-item__body")).toHaveTextContent("Extra");
  });

  it("aligns the trailing slot, centred by default", () => {
    const { container, rerender } = render(<ListItem title="Row" trailing="x" />);
    expect(container.querySelector(".nova-list-item__trailing")).toHaveClass(
      "nova-list-item__trailing--center",
    );
    rerender(<ListItem title="Row" trailing="x" trailingAlign="start" />);
    expect(container.querySelector(".nova-list-item__trailing")).toHaveClass(
      "nova-list-item__trailing--start",
    );
  });

  it("is not a button without onClick", () => {
    const { container } = render(<ListItem title="Row" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.firstChild).not.toHaveClass("nova-list-item--interactive");
  });

  it("onClick adds a titled hit button that fires, and keeps trailing controls separate", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onEdit = vi.fn();

    const { container } = render(
      <ListItem
        title="LEAT/2026/ACC/0027"
        onClick={onClick}
        trailing={
          <button type="button" onClick={onEdit}>
            Edit
          </button>
        }
      />,
    );

    expect(container.firstChild).toHaveClass("nova-list-item--interactive");
    await user.click(screen.getByRole("button", { name: "LEAT/2026/ACC/0027" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("onClick is reachable by keyboard", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ListItem title="Row" onClick={onClick} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
