import { requiredElementOfType } from "../../test/required-element";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QuickActionCard } from "./QuickActionCard";
import { QuickActions } from "./QuickActions";

const sampleActions = [
  { id: "add", label: "Add Item", icon: <span>+</span>, description: "Create a new item" },
  { id: "edit", label: "Edit Item", icon: <span>E</span> },
];

describe("QuickActions", () => {
  it("renders title and actions", () => {
    render(<QuickActions actions={sampleActions} />);
    expect(screen.getByText("Quick actions")).toBeInTheDocument();
    expect(screen.getByText("Add Item")).toBeInTheDocument();
    expect(screen.getByText("Edit Item")).toBeInTheDocument();
  });

  it("shows description when provided", () => {
    render(<QuickActions actions={sampleActions} />);
    expect(screen.getByText("Create a new item")).toBeInTheDocument();
  });

  it("shows Customize button when customizable", () => {
    render(<QuickActions actions={sampleActions} customizable />);
    expect(screen.getByText("Customize")).toBeInTheDocument();
  });

  it("hides Customize button when not customizable", () => {
    render(<QuickActions actions={sampleActions} />);
    expect(screen.queryByText("Customize")).not.toBeInTheDocument();
  });

  it("shows empty message when no actions", () => {
    render(<QuickActions actions={[]} emptyMessage="Nothing here" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("accepts custom title", () => {
    render(<QuickActions actions={sampleActions} title="My Actions" />);
    expect(screen.getByText("My Actions")).toBeInTheDocument();
  });

  it("accepts className and classNames", () => {
    const { container } = render(
      <QuickActions
        actions={sampleActions}
        className="root-custom"
        classNames={{ root: "extra" }}
      />,
    );

    const el = requiredElementOfType(container.firstChild, HTMLElement);
    expect(el.classList.contains("nova-quick-actions")).toBe(true);
    expect(el.classList.contains("root-custom")).toBe(true);
    expect(el.classList.contains("extra")).toBe(true);
  });

  it("hands the id of the pressed tile to onAction", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<QuickActions actions={sampleActions} onAction={onAction} />);

    await user.click(screen.getByRole("button", { name: /edit item/i }));
    expect(onAction).toHaveBeenCalledWith("edit");
  });

  it("renders an action with an href as a link", () => {
    render(
      <MemoryRouter>
        <QuickActions actions={[{ id: "docs", label: "Docs", icon: <span>d</span>, href: "/docs" }]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /docs/i })).toHaveAttribute("href", "/docs");
  });
});

describe("QuickActionCard", () => {
  it("is a button with the icon over the label", () => {
    render(<QuickActionCard icon={<i data-testid="icon" />} label="New Report" />);

    expect(screen.getByRole("button", { name: "New Report" })).toBeInTheDocument();
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("does not fire when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<QuickActionCard icon={<i />} label="New Report" disabled onClick={onClick} />);

    await user.click(screen.getByRole("button", { name: "New Report" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
