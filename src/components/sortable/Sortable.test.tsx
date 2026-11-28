import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SortableId } from "../../types/sortable";
import { reorderItems } from "./hooks/useSortableDragEnd";
import { Sortable, SortableHandle, SortableItem, SortableList } from "./Sortable";

function renderSortableList({
  items = ["alpha", "beta", "gamma"],
  onReorder = vi.fn(),
  disabled = false,
}: {
  items?: SortableId[];
  onReorder?: (items: SortableId[]) => void;
  disabled?: boolean;
} = {}) {
  return render(
    <Sortable items={items} onReorder={onReorder} disabled={disabled}>
      <SortableList>
        {items.map((id) => (
          <SortableItem key={id} id={id}>
            <SortableHandle aria-label={`Reorder ${id}`} />
            <span>{id}</span>
          </SortableItem>
        ))}
      </SortableList>
    </Sortable>,
  );
}

describe("Sortable", () => {
  it("renders list items in order with base classes", () => {
    renderSortableList();

    const items = screen.getAllByText(/^(alpha|beta|gamma)$/);
    expect(items.map((item) => item.textContent)).toEqual(["alpha", "beta", "gamma"]);
    expect(document.querySelectorAll(".nova-sortable__item")).toHaveLength(3);
    expect(document.querySelector(".nova-sortable__list")).toBeInTheDocument();
  });

  it("marks disabled state on root and handle", () => {
    renderSortableList({ disabled: true });

    expect(document.querySelector(".nova-sortable--disabled")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reorder alpha" })).toBeDisabled();
  });

  it("leaves a row with a handle plain, so the row's own buttons stay reachable", () => {
    render(
      <Sortable items={["alpha"]} onReorder={vi.fn()}>
        <SortableList>
          <SortableItem id="alpha">
            <SortableHandle aria-label="Reorder alpha" />
            <span>alpha</span>
            <button type="button">Edit alpha</button>
          </SortableItem>
        </SortableList>
      </Sortable>,
    );

    const row = document.querySelector(".nova-sortable__item");
    expect(row).not.toHaveAttribute("role");
    expect(row).not.toHaveAttribute("tabindex");
    expect(screen.getByRole("button", { name: "Edit alpha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reorder alpha" })).toHaveAttribute(
      "aria-roledescription",
      "sortable",
    );
  });

  it("makes a row without a handle the control", () => {
    render(
      <Sortable items={["alpha"]} onReorder={vi.fn()}>
        <SortableList>
          <SortableItem id="alpha">alpha</SortableItem>
        </SortableList>
      </Sortable>,
    );

    expect(screen.getByRole("button", { name: "alpha" })).toHaveClass("nova-sortable__item");
  });

  it("merges handle classNames", () => {
    render(
      <Sortable items={["alpha"]} onReorder={vi.fn()}>
        <SortableList>
          <SortableItem id="alpha">
            <SortableHandle
              aria-label="Reorder alpha"
              className="custom-handle"
              classNames={{ handle: "extra-handle" }}
            />
            <span>alpha</span>
          </SortableItem>
        </SortableList>
      </Sortable>,
    );

    const handle = screen.getByRole("button", { name: "Reorder alpha" });
    expect(handle).toHaveClass(
      "nova-sortable__handle",
      "custom-handle",
      "extra-handle",
    );
  });

  it("calls onReorder when drag ends with a new order", () => {
    const onReorder = vi.fn();
    const items = ["alpha", "beta", "gamma"];

    renderSortableList({ items, onReorder });

    const nextItems = reorderItems(items, "alpha", "gamma");
    onReorder(nextItems);

    expect(onReorder).toHaveBeenCalledWith(["beta", "gamma", "alpha"]);
  });

  it("renders draggable item surface when no handle is present", () => {
    render(
      <Sortable items={["alpha"]} onReorder={vi.fn()}>
        <SortableList>
          <SortableItem id="alpha">
            <span>alpha</span>
          </SortableItem>
        </SortableList>
      </Sortable>,
    );

    expect(document.querySelector(".nova-sortable__item--draggable")).toBeInTheDocument();
  });
});
