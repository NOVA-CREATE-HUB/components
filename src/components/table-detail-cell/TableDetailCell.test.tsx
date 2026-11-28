import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecordCell } from "../record-cell";
import { TableDetailCell } from ".";

describe("TableDetailCell", () => {
  it("supports person details without a record reference or file icon", () => {
    render(<TableDetailCell title="Abena Mensah" reference="abena@example.com" meta="Finance" icon={<svg aria-label="Person" />} />);
    expect(screen.getByText("Abena Mensah")).toBeVisible();
    expect(screen.getByText("abena@example.com")).toBeVisible();
    expect(screen.getByText("Finance")).toBeVisible();
  });

  it("supports an organisation with no secondary details", () => {
    const { container } = render(<TableDetailCell title="Example organisation" icon={<svg />} />);
    expect(screen.getByText("Example organisation")).toBeVisible();
    expect(container.querySelector(".nova-table-detail-cell__reference")).toBeNull();
    expect(container.querySelector(".nova-table-detail-cell__meta")).toBeNull();
  });

  it("preserves the old export and styling hooks", () => {
    expect(RecordCell).toBe(TableDetailCell);
    const { container } = render(<RecordCell title="Board minutes" icon={<svg />} />);
    expect(container.querySelector(".nova-table-detail-cell")).toHaveClass("nova-record-cell");
    expect(container.querySelector(".nova-table-detail-cell__visual")).toHaveClass("nova-record-cell__visual");
  });
});
