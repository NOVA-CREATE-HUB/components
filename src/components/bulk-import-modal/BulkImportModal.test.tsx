import { requiredElement } from "../../test/required-element";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BulkImportModal } from "./BulkImportModal";
import type { BulkImportModalProps } from "../../types/bulk-import-modal";

const fields = [
  { key: "email", label: "Email", required: true, type: "email" as const },
  { key: "full_name", label: "Full name", required: true },
];

const CLOSE_BTN = { name: "Close", exact: true };

/** Uploads the one-row CSV and steps through to Validate data. */
async function renderToValidate(props: Partial<BulkImportModalProps>) {
  const user = userEvent.setup();

  render(
    <BulkImportModal
      open
      onOpenChange={vi.fn()}
      fields={fields}
      onComplete={vi.fn()}
      {...props}
    />,
  );

  const input = requiredElement(document.querySelector<HTMLInputElement>('input[type="file"]'));
  const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
  await user.upload(input, new File([csv], "students.csv", { type: "text/csv" }));

  await waitFor(() => {
    expect(screen.getByRole("heading", { name: "Select header row" })).toBeInTheDocument();
  });
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.click(screen.getByRole("button", { name: "Next" }));

  expect(await screen.findByRole("heading", { name: "Validate data" })).toBeInTheDocument();

  return user;
}

describe("BulkImportModal", () => {
  it("keeps a pending cell correction when returning through the existing Back and Next controls", async () => {
    const onComplete = vi.fn();
    const user = await renderToValidate({ onComplete });
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled());
    await user.clear(screen.getByLabelText("Email, row 1"));
    await user.type(screen.getByLabelText("Email, row 1"), "back-kept@example.com");
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => expect(screen.getByLabelText("Email, row 1")).toHaveValue("back-kept@example.com"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ rows: [{ email: "back-kept@example.com", full_name: "Ada Lovelace" }], errors: [] }));
  });

  it("shares live callback rules through the existing edit and Confirm flow", async () => {
    const acceptedNames: string[] = [];
    const onComplete = vi.fn();

    const user = await renderToValidate({
      onComplete,
      fields: [{ ...fields[0], validate: () => {
        acceptedNames.push("Ada Lovelace");

        return null;
      } }, { ...fields[1], options: acceptedNames }],
    });

    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled(), { timeout: 2000 });
    const input = screen.getByLabelText("Email, row 1");
    await user.clear(input);
    await user.type(input, "fixed@example.com");
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled(), { timeout: 2000 });
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ rows: [{ email: "fixed@example.com", full_name: "Ada Lovelace" }], errors: [] }));
  });

  it("blocks a throwing field validator and recovers through the existing edit and Confirm flow", async () => {
    const onComplete = vi.fn();

    const user = await renderToValidate({
      onComplete,
      fields: [{ ...fields[0], validate: (value) => {
        if (value === "a@example.com") throw new Error("This email could not be checked");

        return null;
      } }, fields[1]],
    });

    await waitFor(() => expect(screen.getByText("This email could not be checked")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
    expect(onComplete).not.toHaveBeenCalled();

    const input = screen.getByLabelText("Email, row 1");
    await user.clear(input);
    await user.type(input, "fixed@example.com");
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled());
    await user.clear(input);
    await user.type(input, "a@example.com");
    await waitFor(() => expect(screen.getByText("This email could not be checked")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
    await user.clear(input);
    await user.type(input, "fixed@example.com");
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ rows: [{ email: "fixed@example.com", full_name: "Ada Lovelace" }], errors: [] }));
  });

  it("walks through the import flow and completes with mapped rows", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <BulkImportModal
        open
        onOpenChange={onOpenChange}
        fields={fields}
        onComplete={onComplete}
        title="Import students"
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Import students" });
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector(".nova-modal__header .nova-modal__title")).toHaveTextContent("Import students");
    expect(screen.getByRole("list", { name: "Import steps" })).toHaveClass("nova-stepper");
    expect(dialog.querySelector(".nova-bulk-import__header")).toBeNull();
    expect(screen.getByRole("heading", { name: "Upload Document" })).toBeInTheDocument();
    expect(screen.getByText("Expected columns")).toBeInTheDocument();

    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    const input = requiredElement(document.querySelector<HTMLInputElement>(
      'input[type="file"]',
    ));

    await user.upload(input, file);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Select header row" }),
      ).toBeInTheDocument();
    });

    const headerRadio = screen.getByRole("radio", { checked: true });
    expect(headerRadio).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Expected fields")).toBeInTheDocument();
    expect(screen.getByText("File columns")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByRole("heading", { name: "Validate data" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onComplete).toHaveBeenCalledWith({
      rows: [{ email: "a@example.com", full_name: "Ada Lovelace" }],
      errors: [],
      warnings: [],
      files: {},
      fileLists: {},
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps the modal open after Confirm when keepOpenOnComplete is set", async () => {
    const onComplete = vi.fn();
    const onOpenChange = vi.fn();
    const user = await renderToValidate({ onComplete, onOpenChange, keepOpenOnComplete: true });

    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("blocks Confirm with the message from validateResult", async () => {
    const onComplete = vi.fn();
    const validateResult = vi.fn(() => "Too many files");
    const user = await renderToValidate({ onComplete, validateResult });

    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(validateResult).toHaveBeenCalledWith(
      expect.objectContaining({ rows: [{ email: "a@example.com", full_name: "Ada Lovelace" }] }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Too many files");
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("shows hand-matched columns' values in Validate", async () => {
    const user = userEvent.setup();

    render(
      <BulkImportModal open onOpenChange={vi.fn()} fields={fields} onComplete={vi.fn()} />,
    );

    // "Email" matches on its own; the name column is chosen by hand.
    const csv = "Email,Who,Notes\nada@example.com,Ada Lovelace,first\n";
    const input = requiredElement(document.querySelector<HTMLInputElement>('input[type="file"]'));

    await user.upload(input, new File([csv], "people.csv", { type: "text/csv" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Select header row" })).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await user.click(screen.getByRole("combobox", { name: "Column for Full name" }));
    await user.click(screen.getByRole("option", { name: "Who" }));

    expect(screen.getByText("Not imported: Notes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByDisplayValue("ada@example.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Ada Lovelace")).toBeInTheDocument();
  });

  it("closes immediately on step 1 with no uploaded file", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <BulkImportModal
        open
        onOpenChange={onOpenChange}
        fields={fields}
        onComplete={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", CLOSE_BTN));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("dialog", { name: "Exit import flow" })).not.toBeInTheDocument();
  });

  it("shows exit confirmation after a file is uploaded", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <BulkImportModal
        open
        onOpenChange={onOpenChange}
        fields={fields}
        onComplete={vi.fn()}
      />,
    );

    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    const input = requiredElement(document.querySelector<HTMLInputElement>(
      'input[type="file"]',
    ));

    await user.upload(input, file);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Select header row" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", CLOSE_BTN));

    expect(
      screen.getByRole("heading", { name: "Exit import flow" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The progress in this import will not be saved.",
      ),
    ).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("dismisses exit confirmation when Cancel is clicked", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <BulkImportModal
        open
        onOpenChange={onOpenChange}
        fields={fields}
        onComplete={vi.fn()}
      />,
    );

    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    const input = requiredElement(document.querySelector<HTMLInputElement>(
      'input[type="file"]',
    ));

    await user.upload(input, file);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Select header row" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", CLOSE_BTN));

    await user.click(
      screen.getByRole("button", { name: "Cancel" }),
    );

    expect(screen.queryByText("Exit import flow")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("clears a pending exit confirmation when the parent closes and reopens the import", async () => {
    const user = userEvent.setup();
    const props = { fields, onOpenChange: vi.fn(), onComplete: vi.fn() };
    const { rerender } = render(<BulkImportModal {...props} open />);
    const input = requiredElement(document.querySelector<HTMLInputElement>('input[type="file"]'));
    await user.upload(input, new File(["Email,Full name\na@example.com,Ada Lovelace\n"], "students.csv", { type: "text/csv" }));
    await screen.findByRole("heading", { name: "Select header row" });
    await user.click(screen.getByRole("button", CLOSE_BTN));
    expect(screen.getByRole("dialog", { name: "Exit import flow" })).toBeVisible();
    rerender(<BulkImportModal {...props} open={false} />);
    rerender(<BulkImportModal {...props} open />);
    expect(screen.queryByRole("dialog", { name: "Exit import flow" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Bulk import" })).toBeVisible();
  });

  it("closes the modal when Exit flow is confirmed", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <BulkImportModal
        open
        onOpenChange={onOpenChange}
        fields={fields}
        onComplete={vi.fn()}
      />,
    );

    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    const input = requiredElement(document.querySelector<HTMLInputElement>(
      'input[type="file"]',
    ));

    await user.upload(input, file);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Select header row" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", CLOSE_BTN));
    await user.click(screen.getByRole("button", { name: "Discard" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
