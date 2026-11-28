import { requiredElement } from "../../../test/required-element";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ValidateDataStep } from "./ValidateDataStep";
import type { BulkImportResult } from "../../../types/bulk-import-modal";

const fields = [
  { key: "email", label: "Email", required: true, type: "email" as const },
  { key: "full_name", label: "Full name", required: true },
];

const mappedRows = [
  { email: "a@example.com", full_name: "Ada Lovelace" },
  { email: "bad", full_name: "Grace Hopper" },
];

const errors = [
  {
    row: 2,
    fieldKey: "email",
    fieldLabel: "Email",
    message: "Must be a valid email",
    severity: "error" as const,
  },
];

function makeRef() {
  const current: Record<string, string> = {};

  return { current };
}

function makeStepResultRef() {
  return {
    current: (): BulkImportResult => ({ rows: [], errors: [], warnings: [], files: {}, fileLists: {} }),
  };
}

const defaultProps = {
  fields,
  mappedRows,
  errors,
  discardedRows: Array<number>(),
  stepResultRef: makeStepResultRef(),
  onDiscardSelectedRows: vi.fn(),
  onResetDiscardedRows: vi.fn(),
  onCanConfirmChange: vi.fn(),
};

function findRowForInput(labelRegex: RegExp): HTMLTableRowElement {
  const input = screen.getByRole("textbox", { name: labelRegex });

  return input.closest("tr")!;
}

function findRowCheckbox(row: HTMLTableRowElement): HTMLButtonElement {
  return requiredElement(row.querySelector<HTMLButtonElement>('button[role="checkbox"]'));
}

describe("ValidateDataStep", () => {
  it("records an edit immediately and blocks Confirm until its generation is validated", async () => {
    const dirty = makeRef();
    const result = makeStepResultRef();
    const onCanConfirmChange = vi.fn();
    render(<ValidateDataStep {...defaultProps} mappedRows={[{ email: "first@example.com", full_name: "First" }]} errors={[]} dirtyCellsRef={dirty} stepResultRef={result} onCanConfirmChange={onCanConfirmChange} />);

    fireEvent.change(screen.getByLabelText("Email, row 1"), { target: { value: "updated@example.com" } });
    expect(dirty.current["1:email"]).toBe("updated@example.com");
    expect(onCanConfirmChange).toHaveBeenLastCalledWith(false);
    expect(() => result.current()).toThrow();

    await waitFor(() => expect(onCanConfirmChange).toHaveBeenLastCalledWith(true));
    expect(result.current().rows[0].email).toBe("updated@example.com");
  });

  it("replaces stale errors on the other row when a duplicate is corrected", async () => {
    const dirty = makeRef();
    const result = makeStepResultRef();
    const onCanConfirmChange = vi.fn();
    render(<ValidateDataStep {...defaultProps}
      fields={[{ key: "email", label: "Email", unique: true }]}
      mappedRows={[{ email: "same@example.com" }, { email: "same@example.com" }]}
      errors={[{ row: 2, fieldKey: "email", fieldLabel: "Email", message: "Duplicate Email: same@example.com", severity: "error" }]}
      dirtyCellsRef={dirty} stepResultRef={result} onCanConfirmChange={onCanConfirmChange}
    />);

    fireEvent.change(screen.getByLabelText("Email, row 1"), { target: { value: "different@example.com" } });
    await waitFor(() => expect(onCanConfirmChange).toHaveBeenLastCalledWith(true));
    expect(result.current().errors).toEqual([]);
    expect(screen.getByLabelText("Email, row 2")).not.toHaveAttribute("aria-invalid", "true");
  });

  it("finishes validation when an edit is reverted before its debounce", async () => {
    const onCanConfirmChange = vi.fn();
    const dirty = makeRef();
    render(<ValidateDataStep {...defaultProps} mappedRows={[{ email: "first@example.com", full_name: "First" }]} errors={[]} dirtyCellsRef={dirty} onCanConfirmChange={onCanConfirmChange} />);
    const input = screen.getByLabelText("Email, row 1");
    fireEvent.change(input, { target: { value: "temporary" } });
    fireEvent.change(input, { target: { value: "first@example.com" } });

    expect(onCanConfirmChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(onCanConfirmChange).toHaveBeenLastCalledWith(true));
  });

  it("invalidates local results and shows a newly required field after an in-place rule change", async () => {
    const importFields = [{ key: "value", label: "Value" }, { key: "missing", label: "Missing", required: false }];
    const rows = [{ value: "original" }];
    const dirty = makeRef();
    const onCanConfirmChange = vi.fn();
    const view = () => <ValidateDataStep {...defaultProps} fields={importFields} mappedRows={rows} errors={[]} dirtyCellsRef={dirty} onCanConfirmChange={onCanConfirmChange} />;
    const { rerender } = render(view());
    fireEvent.change(screen.getByLabelText("Value, row 1"), { target: { value: "edited" } });
    await waitFor(() => expect(onCanConfirmChange).toHaveBeenLastCalledWith(true));

    importFields[1].required = true;
    rerender(view());
    await waitFor(() => expect(screen.getByLabelText("Missing, row 1")).toHaveAttribute("aria-invalid", "true"));
    expect(onCanConfirmChange).toHaveBeenLastCalledWith(false);
  });

  it("renders mapped rows and toolbar controls", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);
    expect(screen.getByRole("region", { name: "Validate data" })).toHaveAttribute("tabindex", "0");

    expect(
      screen.getByRole("heading", { name: "Validate data" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Discard selected rows" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("switch", { name: "Show only rows with errors (1)" }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("a@example.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("bad")).toBeInTheDocument();
    expect(
      document.querySelector(".nova-bulk-import__table-wrap--validate"),
    ).toBeInTheDocument();
  });

  it("filters to rows with errors when showOnlyErrors is toggled", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    fireEvent.click(
      screen.getByRole("switch", { name: "Show only rows with errors (1)" }),
    );

    expect(screen.getByRole("textbox", { name: "Email, row 2" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Email, row 1" })).not.toBeInTheDocument();
  });

  it("keeps a draft on its original row when filtering rows with identical base values", () => {
    const dirty = makeRef();
    render(<ValidateDataStep {...defaultProps} dirtyCellsRef={dirty} mappedRows={[
      { email: "first@example.com", full_name: "Shared name" },
      { email: "bad", full_name: "Shared name" },
    ]} />);

    fireEvent.change(screen.getByLabelText("Full name, row 1"), { target: { value: "Edited first row" } });
    fireEvent.click(screen.getByRole("switch", { name: "Show only rows with errors (1)" }));
    expect(screen.getByLabelText("Full name, row 2")).toHaveValue("Shared name");
    fireEvent.click(screen.getByRole("switch", { name: "Show only rows with errors (1)" }));
    expect(screen.getByLabelText("Full name, row 1")).toHaveValue("Edited first row");
    expect(screen.getByLabelText("Full name, row 2")).toHaveValue("Shared name");
    expect(dirty.current).toEqual({ "1:full_name": "Edited first row" });
  });

  it("validates a retained edit after its cell leaves the filtered range before debounce", async () => {
    const dirty = makeRef();
    const result = makeStepResultRef();
    render(<ValidateDataStep {...defaultProps} dirtyCellsRef={dirty} stepResultRef={result} />);

    fireEvent.change(screen.getByLabelText("Email, row 1"), { target: { value: "new-invalid-email" } });
    fireEvent.click(screen.getByRole("switch", { name: "Show only rows with errors (1)" }));
    expect(screen.queryByLabelText("Email, row 1")).not.toBeInTheDocument();
    expect(() => result.current()).toThrow();

    await waitFor(() => expect(screen.getByLabelText("Email, row 1")).toHaveAttribute("aria-invalid", "true"));
    expect(result.current().rows[0].email).toBe("new-invalid-email");
    expect(result.current().errors.some((entry) => entry.row === 1 && entry.fieldKey === "email")).toBe(true);
  });

  it("shows an empty message when the error filter yields no rows", () => {
    const ref = makeRef();
    render(
      <ValidateDataStep
        dirtyCellsRef={ref}
        {...defaultProps}
        mappedRows={[{ email: "a@example.com", full_name: "Ada Lovelace" }]}
        errors={[]}
      />,
    );

    fireEvent.click(
      screen.getByRole("switch", { name: "Show only rows with errors" }),
    );

    expect(screen.getByText("No rows with errors.")).toBeInTheDocument();
  });

  it("renders cells as text inputs", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    const inputs = screen.getAllByRole("textbox");
    expect(inputs).toHaveLength(4);
    inputs.forEach((input) => {
      expect(input).toHaveClass("nova-bulk-import__cell-input");
    });
  });

  it("writes edited cell value to dirtyCellsRef after debounce", async () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    const emailInput = screen.getByLabelText<HTMLInputElement>("Email, row 2");
    fireEvent.change(emailInput, { target: { value: "fixed@example.com" } });

    expect(emailInput.value).toBe("fixed@example.com");

    await waitFor(() => {
      expect(ref.current["2:email"]).toBe("fixed@example.com");
    });
  });

  it("shows aria-invalid and error tooltip on invalid fields", async () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    const emailInput = screen.getByLabelText("Email, row 2");
    const errorCell = emailInput.closest(".nova-bulk-import__cell--error");

    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(emailInput).toHaveClass("nova-bulk-import__cell-input--error");
    expect(errorCell).not.toBeNull();

    fireEvent.mouseEnter(emailInput);
    await waitFor(() => {
      const tooltip = document.querySelector('[role="tooltip"]');
      expect(tooltip).toHaveTextContent("Must be a valid email");
    });
  });

  it("marks a row as selected when its checkbox is clicked", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    const row = findRowForInput(/Email, row 2/i);
    const cb = findRowCheckbox(row);

    fireEvent.click(cb);

    expect(cb).toHaveAttribute("aria-checked", "true");
  });

  it("selects all visible rows from the header checkbox", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));

    for (const label of [/Email, row 1/i, /Email, row 2/i]) {
      const row = findRowForInput(label);
      expect(findRowCheckbox(row)).toHaveAttribute("aria-checked", "true");
    }
  });

  it("selects all and deselects all via header checkbox", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    const selectAll = screen.getByRole("checkbox", { name: "Select all rows" });

    fireEvent.click(selectAll);

    for (const label of [/Email, row 1/i, /Email, row 2/i]) {
      const row = findRowForInput(label);
      expect(findRowCheckbox(row)).toHaveAttribute("aria-checked", "true");
    }

    fireEvent.click(selectAll);

    for (const label of [/Email, row 1/i, /Email, row 2/i]) {
      const row = findRowForInput(label);
      expect(findRowCheckbox(row)).toHaveAttribute("aria-checked", "false");
    }
  });

  it("deselects all when deselecting from an ALL state", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));

    const row = findRowForInput(/Email, row 1/i);
    fireEvent.click(findRowCheckbox(row));

    expect(findRowCheckbox(findRowForInput(/Email, row 1/i))).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(findRowCheckbox(findRowForInput(/Email, row 2/i))).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("selects only visible rows when the error filter is enabled", () => {
    const ref = makeRef();
    render(<ValidateDataStep dirtyCellsRef={ref} {...defaultProps} />);

    fireEvent.click(
      screen.getByRole("switch", { name: "Show only rows with errors (1)" }),
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));

    expect(
      findRowCheckbox(findRowForInput(/Email, row 2/i)),
    ).toHaveAttribute("aria-checked", "true");

    expect(screen.queryByLabelText("Email, row 1")).toBeNull();
  });

  it("discards selected rows via ids", () => {
    const onDiscardSelectedRows = vi.fn();
    const ref = makeRef();
    render(
      <ValidateDataStep
        dirtyCellsRef={ref}
        {...defaultProps}
        onDiscardSelectedRows={onDiscardSelectedRows}
      />,
    );

    const row = findRowForInput(/Email, row 2/i);
    fireEvent.click(findRowCheckbox(row));

    fireEvent.click(
      screen.getByRole("button", { name: "Discard selected rows (1)" }),
    );

    expect(onDiscardSelectedRows).toHaveBeenCalledWith([2]);
  });

  describe("file fields", () => {
    const fileFields = [
      ...fields,
      { key: "certificate", label: "Certificate", required: true, type: "file" as const },
    ];

    const certificate = new File(["%PDF"], "cert.pdf", { type: "application/pdf" });

    it("applies replacement file constraints to the live picker", () => {
      let liveFields = [{ key: "certificate", label: "Certificate", type: "file" as const, accept: ".pdf", maxFileSizeBytes: 1024, multiple: false }];
      const rows = [{}];
      const dirty = makeRef();
      const onRowFilesChange = vi.fn();
      const view = () => <ValidateDataStep {...defaultProps} fields={liveFields} mappedRows={rows} errors={[]} dirtyCellsRef={dirty} onRowFilesChange={onRowFilesChange} />;
      const { rerender } = render(view());
      expect(screen.getByLabelText("Certificate, row 1")).toHaveAttribute("accept", ".pdf");
      expect(screen.getByLabelText("Certificate, row 1")).not.toHaveAttribute("multiple");

      liveFields = [{ ...liveFields[0], accept: ".txt", maxFileSizeBytes: 2, multiple: true }];
      rerender(view());
      const input = screen.getByLabelText("Certificate, row 1");
      expect(input).toHaveAttribute("accept", ".txt");
      expect(input).toHaveAttribute("multiple");

      fireEvent.change(input, { target: { files: [new File(["long"], "large.txt", { type: "text/plain" })] } });
      expect(onRowFilesChange).not.toHaveBeenCalled();
      expect(screen.getByText(/This file is larger than the maximum size of/)).toBeInTheDocument();

      const first = new File(["a"], "first.txt", { type: "text/plain" });
      const second = new File(["b"], "second.txt", { type: "text/plain" });
      fireEvent.change(input, { target: { files: [first, second] } });
      expect(onRowFilesChange).toHaveBeenCalledWith(0, "certificate", [first, second]);
    });

    it("renders a named upload per row and reports the attached file", async () => {
      const onRowFileChange = vi.fn();
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={fileFields}
          errors={[]}
          onRowFileChange={onRowFileChange}
        />,
      );

      const input = screen.getByLabelText("Certificate, row 2");
      await userEvent.upload(input, certificate);

      expect(onRowFileChange).toHaveBeenCalledWith(1, "certificate", certificate);
    });

    it("shows the missing-file error on the file cell", () => {
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={fileFields}
          errors={[
            {
              row: 1,
              fieldKey: "certificate",
              fieldLabel: "Certificate",
              message: "File is required",
              severity: "error",
            },
          ]}
        />,
      );

      expect(screen.getByRole("tooltip")).toHaveTextContent("File is required");
      expect(screen.getByLabelText("Certificate, row 1")).toHaveAttribute("aria-invalid", "true");
    });

    it("returns attached files re-keyed past discarded rows", () => {
      const stepResultRef = makeStepResultRef();
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={fileFields}
          errors={[]}
          discardedRows={[1]}
          stepResultRef={stepResultRef}
          rowFiles={{ 1: { certificate } }}
        />,
      );

      const result = stepResultRef.current();
      expect(result.rows).toEqual([mappedRows[1]]);
      expect(result.files).toEqual({ 0: { certificate } });
      expect(result.fileLists).toEqual({ 0: { certificate: [certificate] } });
    });

    const scanFields = [
      ...fields,
      { key: "scans", label: "Scans", required: true, type: "file" as const, multiple: true },
    ];

    const second = new File(["%PDF"], "scan-2.pdf", { type: "application/pdf" });

    it("adds a second pick to the files already on the row", async () => {
      const onRowFilesChange = vi.fn();
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={scanFields}
          errors={[]}
          rowFileLists={{ 1: { scans: [certificate] } }}
          onRowFilesChange={onRowFilesChange}
        />,
      );

      await userEvent.upload(screen.getByLabelText("Scans, row 2"), second);

      expect(onRowFilesChange).toHaveBeenCalledWith(1, "scans", [certificate, second]);
    });

    it("reports an empty list when the last file is removed", async () => {
      const onRowFilesChange = vi.fn();
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={scanFields}
          errors={[]}
          rowFileLists={{ 1: { scans: [certificate] } }}
          onRowFilesChange={onRowFilesChange}
        />,
      );

      await userEvent.click(screen.getByRole("button", { name: "Remove cert.pdf" }));

      expect(onRowFilesChange).toHaveBeenCalledWith(1, "scans", []);
    });

    it("keeps only the second file when the first of two is removed", async () => {
      const onRowFilesChange = vi.fn();
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={scanFields}
          errors={[]}
          rowFileLists={{ 1: { scans: [certificate, second] } }}
          onRowFilesChange={onRowFilesChange}
        />,
      );

      await userEvent.click(screen.getByRole("button", { name: "Remove cert.pdf" }));

      expect(onRowFilesChange).toHaveBeenCalledOnce();
      expect(onRowFilesChange).toHaveBeenCalledWith(1, "scans", [second]);
    });

    it("adds a new pick to a row holding more files than were picked", async () => {
      const onRowFilesChange = vi.fn();
      const third = new File(["%PDF"], "scan-3.pdf", { type: "application/pdf" });
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={scanFields}
          errors={[]}
          rowFileLists={{ 1: { scans: [certificate, second] } }}
          onRowFilesChange={onRowFilesChange}
        />,
      );

      await userEvent.upload(screen.getByLabelText("Scans, row 2"), third);

      expect(onRowFilesChange).toHaveBeenCalledWith(1, "scans", [certificate, second, third]);
    });

    it("returns every file of a row from Confirm, re-keyed past discarded rows", () => {
      const stepResultRef = makeStepResultRef();
      render(
        <ValidateDataStep
          {...defaultProps}
          dirtyCellsRef={makeRef()}
          fields={scanFields}
          errors={[]}
          discardedRows={[1]}
          stepResultRef={stepResultRef}
          rowFileLists={{ 1: { scans: [certificate, second] } }}
        />,
      );

      const result = stepResultRef.current();
      expect(result.fileLists).toEqual({ 0: { scans: [certificate, second] } });
      expect(result.files).toEqual({ 0: { scans: certificate } });
    });
  });
});
