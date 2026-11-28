import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MatchColumnsStep } from "./MatchColumnsStep";

const fields = [
  { key: "email", label: "Email", required: true, example: "ada@example.com" },
  { key: "full_name", label: "Full name", required: true },
  { key: "year", label: "Year" },
  { key: "photo", label: "Photo", type: "file" as const },
];

const allSourceColumns = [
  { index: 0, label: "name" },
  { index: 1, label: "mail" },
  { index: 2, label: "dob" },
];

const previewRows = [
  ["Ada", "ada@example.com", "2024-01-01"],
  ["Grace", "", "2024-02-01"],
  ["Linus", "linus@example.com", "2024-03-01"],
];

function renderStep(mapping: Record<number, string | null>, onChange = vi.fn()) {
  render(
    <MatchColumnsStep
      fields={fields}
      allSourceColumns={allSourceColumns}
      previewRows={previewRows}
      sourceColumnMapping={mapping}
      excludedColumns={[]}
      onSourceMappingChange={onChange}
      onResetMapping={vi.fn()}
    />,
  );

  return onChange;
}

describe("MatchColumnsStep", () => {
  it("lays the expected fields across the top with a column picker under each", () => {
    renderStep({});

    expect(document.querySelector(".nova-bulk-import__match-board")).toBeInTheDocument();

    const expected = screen.getByText("Expected fields");
    const columns = screen.getByText("File columns");

    expect(
      expected.compareDocumentPosition(columns) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Choose the column for Email" })).toBeInTheDocument();
    expect(screen.getByText("e.g. ada@example.com")).toBeInTheDocument();
    // File fields are filled per row later, so they get no picker.
    expect(screen.getAllByRole("combobox")).toHaveLength(3);
    expect(screen.getAllByText("Required")).toHaveLength(2);
  });

  it("shows the chosen column's sample values under its picker", () => {
    renderStep({ 1: "email" });

    const samples = screen.getByRole("list", { name: "Sample values for Email" });

    expect(within(samples).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "ada@example.com",
      "Empty",
    ]);
    expect(screen.queryByRole("list", { name: "Sample values for Full name" })).not.toBeInTheDocument();
  });

  it("names the columns that will not be imported", () => {
    renderStep({ 1: "email" });

    expect(screen.getByText("Not imported: name, dob")).toBeInTheDocument();
  });

  it("maps the chosen column to the field", async () => {
    const user = userEvent.setup();
    const onChange = renderStep({});

    await user.click(screen.getByRole("combobox", { name: "Column for Full name" }));
    await user.click(screen.getByRole("option", { name: "name" }));

    expect(onChange).toHaveBeenCalledWith(0, "full_name");
  });
});
