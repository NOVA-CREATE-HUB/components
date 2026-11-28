import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useBulkImportFlow, useValidationFields } from "./useBulkImportFlow";
import { BulkImportStep } from "../../../types/bulk-import-modal";
import type { BulkImportField } from "../../../types/bulk-import-modal";

import * as validationModule from "../utils/validateRowsChunked";
import * as mappingModule from "../utils/mapRowsToRecords";

const fields = [
  { key: "email", label: "Email", required: true, type: "email" as const },
  { key: "full_name", label: "Full name", required: true },
];

describe("useBulkImportFlow", () => {
  it("finishes a live callback that updates a later field's options without repeating it", async () => {
    const options = ["first"];
    const calls: string[] = [];

    const importFields: BulkImportField[] = [
      { key: "trigger", label: "Trigger", validate: (value) => {
        calls.push(value);
        options.push(value);

        return null;
      } },
      { key: "status", label: "Status", options },
    ];

    const rows = [{ trigger: "second", status: "second" }, { trigger: "third", status: "third" }];

    const { result } = renderHook(() => useBulkImportFlow({
      fields: importFields,
      open: true,
      defaultState: {
        step: BulkImportStep.VALIDATE_DATA,
        parsed: { rows: [["Trigger", "Status"], ["second", "second"], ["third", "third"]], fileName: "records.csv" },
        headerRowIndex: 0,
        sourceColumnMapping: { 0: "trigger", 1: "status" },
        editableRows: rows,
      },
    }));

    await waitFor(() => expect(result.current.canImport).toBe(true), { timeout: 1000 });
    expect(calls).toEqual(["second", "third"]);
  });

  async function validatedRows(importFields: BulkImportField[], values: string[]) {
    const { result, rerender } = renderHook(
      ({ currentFields }) => useBulkImportFlow({
        fields: currentFields,
        open: true,
        defaultState: {
          step: BulkImportStep.MATCH_COLUMNS,
          parsed: { rows: [["Value"], ...values.map((value) => [value])], fileName: "records.csv" },
          headerRowIndex: 0,
          sourceColumnMapping: { 0: "value" },
        },
      }),
      { initialProps: { currentFields: importFields } },
    );

    act(() => result.current.goNext());
    await waitFor(() => expect(result.current.isProcessingLarge).toBe(false));

    return { result, rerender };
  }

  it("reads a callback's replacement of a later field in the original input array", async () => {
    const calls: string[] = [];

    const importFields: BulkImportField[] = [
      { key: "value", label: "Value", validate: (value) => {
        calls.push(value);
        importFields[1] = { key: "missing", label: "Missing", required: false };

        return null;
      } },
      { key: "missing", label: "Missing", required: true },
    ];

    const { result } = await validatedRows(importFields, ["present"]);
    expect(result.current.canImport).toBe(true);
    expect(calls).toEqual(["present"]);
  });

  it("settles a callback failure after that callback changes a later rule", async () => {
    const options: string[] = [];
    const calls: string[] = [];

    const importFields: BulkImportField[] = [
      { key: "value", label: "Value", validate: (value) => {
        calls.push(value);
        options.push(value);

        throw new Error("Consumer validation failed");
      } },
      { key: "status", label: "Status", options },
    ];

    const { result } = await validatedRows(importFields, ["present"]);
    expect(result.current.canImport).toBe(false);
    expect(result.current.validationErrors).toMatchObject([{ row: 1, fieldKey: "value", message: "Consumer validation failed" }]);
    expect(calls).toEqual(["present"]);
  });

  it("preserves a callback's rule changes across a synchronous consumer rerender", async () => {
    const options: string[] = [];
    const calls: string[] = [];
    let rerenderConsumer = () => {};

    let reentered = false;

    const importFields: BulkImportField[] = [{ key: "value", label: "Value", validate: (value) => {
      calls.push(value);
      options.push(value);

      if (!reentered) {
        reentered = true;
        rerenderConsumer();
      }

      return null;
    } }, { key: "status", label: "Status", options }];

    const hook = renderHook(() => useBulkImportFlow({
      fields: importFields, open: true,
      defaultState: { step: BulkImportStep.VALIDATE_DATA, parsed: { rows: [["Value"], ["present"]], fileName: "records.csv" }, headerRowIndex: 0, sourceColumnMapping: { 0: "value" }, editableRows: [{ value: "present" }] },
    }));

    rerenderConsumer = () => hook.rerender();
    await waitFor(() => expect(hook.result.current.canImport).toBe(true));
    expect(calls).toEqual(["present"]);
  });

  it("revalidates an edited row and both sides of its old and new duplicate groups", async () => {
    const { result } = await validatedRows(
      [{ key: "value", label: "Value", unique: true }],
      ["same", "same", "other"],
    );

    expect(result.current.validationErrors.map((issue) => issue.row)).toEqual([2]);

    act(() => result.current.applyEdits({ "1:value": "other" }));
    await waitFor(() => expect(result.current.validationErrors.map((issue) => issue.row)).toEqual([3]));
    expect(result.current.buildResult().rows[0].value).toBe("other");
  });

  it("revalidates a clean dataset after an invalid edit", async () => {
    const { result } = await validatedRows(
      [{ key: "value", label: "Value", required: true }],
      ["present"],
    );

    expect(result.current.canImport).toBe(true);

    act(() => result.current.applyEdits({ "1:value": "" }));
    expect(result.current.canImport).toBe(false);
    await waitFor(() => expect(result.current.validationErrors).toMatchObject([{ row: 1, message: "Required field is empty" }]));
  });

  it("invalidates validation when a consumer replaces its callback", async () => {
    const { result, rerender } = await validatedRows(
      [{ key: "value", label: "Value", validate: () => "External rule rejected this value" }],
      ["present"],
    );

    expect(result.current.validationErrors).toHaveLength(1);

    rerender({ currentFields: [{ key: "value", label: "Value", validate: () => null }] });
    await waitFor(() => expect(result.current.validationErrors).toEqual([]));
    expect(result.current.canImport).toBe(true);
  });

  it("revalidates an in-place required rule change on the same fields array", async () => {
    const importFields: BulkImportField[] = [{ key: "value", label: "Value" }, { key: "missing", label: "Missing" }];
    const { result, rerender } = await validatedRows(importFields, ["present"]);
    expect(result.current.canImport).toBe(true);
    importFields[1].required = true;
    rerender({ currentFields: importFields });

    expect(result.current.canImport).toBe(false);
    await waitFor(() => expect(result.current.validationErrors[0]?.message).toBe("Required field is empty"));
  });

  it("revalidates in-place numeric and option rule changes", async () => {
    const importFields: BulkImportField[] = [{ key: "value", label: "Value", type: "integer", min: 0, options: ["1", "2"] }];
    const { result, rerender } = await validatedRows(importFields, ["1"]);
    importFields[0].min = 2;
    rerender({ currentFields: importFields });
    await waitFor(() => expect(result.current.validationErrors[0]?.message).toBe("Must be at least 2"));

    importFields[0].min = 0;
    importFields[0].options?.splice(0, 1, "3");
    rerender({ currentFields: importFields });
    await waitFor(() => expect(result.current.validationErrors[0]?.message).toBe("Must be one of: 3, 2"));
  });

  it("rechecks a callback when its semantic dependency changes its identity", async () => {
    let external = false;
    const validate = () => external ? "External dependency changed" : null;
    const importFields: BulkImportField[] = [{ key: "value", label: "Value", validate }];
    const { result, rerender } = await validatedRows(importFields, ["present"]);
    external = true;
    rerender({ currentFields: [{ ...importFields[0], validate: () => external ? "External dependency changed" : null }] });

    await waitFor(() => expect(result.current.validationErrors[0]?.message).toBe("External dependency changed"));
  });

  it("keeps a thrown validator attached to its row and recovers after editing or discarding it", async () => {
    const importFields: BulkImportField[] = [{ key: "value", label: "Value", validate: (value) => {
      if (value === "bad") throw new Error("This value could not be checked");

      return null;
    } }];

    const { result } = await validatedRows(importFields, ["bad", "valid"]);
    expect(result.current.canImport).toBe(false);
    expect(result.current.validationErrors).toMatchObject([{ row: 1, fieldKey: "value", message: "This value could not be checked" }]);

    act(() => result.current.discardSelectedRows([1]));
    await waitFor(() => expect(result.current.canImport).toBe(true));
    act(() => result.current.resetDiscardedRows());
    await waitFor(() => expect(result.current.canImport).toBe(false));
    act(() => result.current.applyEdits({ "1:value": "fixed" }));
    await waitFor(() => expect(result.current.canImport).toBe(true));
    expect(result.current.validationErrors).toEqual([]);
    expect(result.current.parseError).toBeNull();
  });

  it("updates uniqueness after discarding and restoring the first occurrence", async () => {
    const { result } = await validatedRows(
      [{ key: "value", label: "Value", unique: true }],
      ["same", "same"],
    );

    act(() => result.current.discardSelectedRows([1]));
    await waitFor(() => expect(result.current.canImport).toBe(true));
    expect(result.current.buildResult().errors).toEqual([]);

    act(() => result.current.resetDiscardedRows());
    await waitFor(() => expect(result.current.validationErrors.map((issue) => issue.row)).toEqual([2]));
    expect(result.current.canImport).toBe(false);
  });

  it("preserves edits when returning to an unchanged mapping", async () => {
    const { result } = await validatedRows(
      [{ key: "value", label: "Value" }],
      ["original"],
    );

    act(() => result.current.applyEdits({ "1:value": "edited" }));
    await waitFor(() => expect(result.current.isProcessingLarge).toBe(false));
    act(() => result.current.goBack());
    act(() => result.current.goNext());
    await waitFor(() => expect(result.current.isProcessingLarge).toBe(false));
    expect(result.current.editableRows[0].value).toBe("edited");
  });

  it("does not repopulate removed data after an older mapping job yields", async () => {
    const { result } = renderHook(() => useBulkImportFlow({
      fields: [{ key: "value", label: "Value" }],
      open: true,
      defaultState: {
        step: BulkImportStep.VALIDATE_DATA,
        parsed: { rows: [["Value"], ...Array.from({ length: 50_000 }, (_, index) => [String(index)])], fileName: "records.csv" },
        headerRowIndex: 0,
        sourceColumnMapping: { 0: "value" },
      },
    }));

    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
    act(() => result.current.removeFile());
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 350)); });

    expect(result.current.parsed).toBeNull();
    expect(result.current.editableRows).toEqual([]);
    expect(result.current.isProcessingLarge).toBe(false);
  });

  it("advances through steps when prerequisites are met", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({
        fields,
        open: true,
      }),
    );

    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    await act(async () => {
      await result.current.handleFile(file);
    });

    expect(result.current.parsed?.rows).toHaveLength(2);
    expect(result.current.step).toBe(BulkImportStep.SELECT_HEADER_ROW);
    expect(result.current.headerRowIndex).toBe(0);

    act(() => {
      result.current.goNext();
    });

    expect(result.current.step).toBe(BulkImportStep.MATCH_COLUMNS);
    expect(result.current.sourceColumnMapping).toEqual({
      0: "email",
      1: "full_name",
    });

    act(() => {
      result.current.goNext();
    });

    expect(result.current.step).toBe(BulkImportStep.VALIDATE_DATA);
    expect(result.current.mappedRows).toHaveLength(0);
    expect(result.current.editableRows).toHaveLength(1);
    expect(result.current.editableRows[0]?.email).toBe("a@example.com");
  });

  it("commits a header row draft via goNext", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({ fields, open: true }),
    );

    const csv = "Email,Full name\na@example.com,Ada Lovelace\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    await act(async () => {
      await result.current.handleFile(file);
    });

    act(() => {
      result.current.goNext({ headerRowIndex: 1 });
    });

    expect(result.current.step).toBe(BulkImportStep.MATCH_COLUMNS);
    expect(result.current.headerRowIndex).toBe(1);
  });

  it("commits mapping and excluded columns draft via goNext", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({ fields, open: true }),
    );

    const csv = "Full name,Email,Notes\nAda Lovelace,a@example.com,extra\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    await act(async () => {
      await result.current.handleFile(file);
    });

    act(() => {
      result.current.goNext({ headerRowIndex: 0 });
    });

    act(() => {
      result.current.goNext({
        sourceColumnMapping: { 0: "full_name", 1: null, 2: null },
        excludedColumns: [2],
      });
    });

    expect(result.current.step).toBe(BulkImportStep.VALIDATE_DATA);
    expect(result.current.sourceColumnMapping[0]).toBe("full_name");
    expect(result.current.excludedColumns).toEqual([2]);
  });

  it("applies dirty cells to editableRows without re-validating", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({ fields, open: true }),
    );

    const csv =
      "Email,Full name\na@example.com,Ada Lovelace\nbad,Grace Hopper\n";

    const file = new File([csv], "students.csv", { type: "text/csv" });

    await act(async () => {
      await result.current.handleFile(file);
    });
    act(() => {
      result.current.goNext();
    });
    act(() => {
      result.current.goNext();
    });

    expect(result.current.step).toBe(BulkImportStep.VALIDATE_DATA);

    act(() => {
      result.current.applyEdits({ "2:email": "grace@example.com" });
    });

    expect(result.current.editableRows[1]?.email).toBe("grace@example.com");
  });

  it("applies multiple dirty cells in a single pass", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({ fields, open: true }),
    );

    const csv = "Email,Full name\na@example.com,Ada\n\n";
    const file = new File([csv], "students.csv", { type: "text/csv" });

    await act(async () => {
      await result.current.handleFile(file);
    });
    act(() => {
      result.current.goNext();
    });
    act(() => {
      result.current.goNext();
    });

    act(() => {
      result.current.applyEdits({
        "1:email": "fixed@example.com",
        "1:full_name": "Fixed Name",
      });
    });

    expect(result.current.editableRows[0]?.email).toBe("fixed@example.com");
    expect(result.current.editableRows[0]?.full_name).toBe("Fixed Name");
  });

  it("discards rows by id and excludes them from the built result", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({
        fields: [
          { key: "email", label: "Email", required: true },
          { key: "full_name", label: "Full name", required: true },
        ],
        open: true,
      }),
    );

    const csv =
      "Email,Full name\na@example.com,Ada Lovelace\nbad,Grace Hopper\n";

    const file = new File([csv], "students.csv", { type: "text/csv" });

    await act(async () => {
      await result.current.handleFile(file);
    });
    act(() => {
      result.current.goNext();
    });
    act(() => {
      result.current.goNext();
    });

    expect(result.current.editableRows).toHaveLength(2);

    act(() => {
      result.current.discardSelectedRows([2]);
    });

    const built = result.current.buildResult();
    expect(built.rows).toHaveLength(1);
    expect(built.rows[0]?.email).toBe("a@example.com");
  });

  it("stays on step 1 when file parsing fails", async () => {
    const { result } = renderHook(() =>
      useBulkImportFlow({
        fields,
        open: true,
      }),
    );

    const file = new File(["not,a,valid,extension"], "students.txt", {
      type: "text/plain",
    });

    await act(async () => {
      await result.current.handleFile(file);
    });

    expect(result.current.step).toBe(BulkImportStep.UPLOAD);
    expect(result.current.parsed).toBeNull();
    expect(result.current.parseError).not.toBeNull();
  });

  it("resets when the modal closes", async () => {
    const { result, rerender } = renderHook(
      ({ open }) => useBulkImportFlow({ fields, open }),
      { initialProps: { open: true } },
    );

    const file = new File(["Email\na@example.com\n"], "students.csv", {
      type: "text/csv",
    });

    await act(async () => {
      await result.current.handleFile(file);
    });

    rerender({ open: false });

    expect(result.current.step).toBe(BulkImportStep.UPLOAD);
    expect(result.current.parsed).toBeNull();
  });

  describe("file fields", () => {
    const scanFields = [
      { key: "email", label: "Email", required: true },
      { key: "scan", label: "Scan", type: "file" as const, required: true, multiple: true },
    ];

    async function openValidateStep() {
      const { result } = renderHook(() =>
        useBulkImportFlow({ fields: scanFields, open: true }),
      );

      const csv = "Email\na@example.com\nb@example.com\n";

      const file = new File([csv], "students.csv", { type: "text/csv" });

      await act(async () => {
        await result.current.handleFile(file);
      });
      act(() => {
        result.current.goNext();
      });
      act(() => {
        result.current.goNext();
      });

      return result;
    }

    it("keeps every file of a row in order and the first one in files", async () => {
      const result = await openValidateStep();
      const first = new File(["1"], "a.pdf", { type: "application/pdf" });
      const second = new File(["2"], "b.pdf", { type: "application/pdf" });

      act(() => {
        result.current.setRowFiles(0, "scan", [first, second]);
      });

      const built = result.current.buildResult();
      expect(built.fileLists).toEqual({ 0: { scan: [first, second] } });
      expect(built.files).toEqual({ 0: { scan: first } });
    });

    it("removes a row's files when given an empty list", async () => {
      const result = await openValidateStep();
      const scan = new File(["1"], "a.pdf", { type: "application/pdf" });

      act(() => {
        result.current.setRowFiles(0, "scan", [scan]);
      });
      act(() => {
        result.current.setRowFiles(0, "scan", []);
      });

      expect(result.current.rowFileLists[0]?.scan).toBeUndefined();
    });

    it("removes a row's file when setRowFile is given null", async () => {
      const result = await openValidateStep();
      const scan = new File(["1"], "a.pdf", { type: "application/pdf" });

      act(() => {
        result.current.setRowFile(0, "scan", scan);
      });
      act(() => {
        result.current.setRowFile(0, "scan", null);
      });

      expect(result.current.rowFiles[0]?.scan).toBeUndefined();
      expect(result.current.rowFileLists[0]?.scan).toBeUndefined();
    });

    it("brings back File is required once a row has no files", async () => {
      const result = await openValidateStep();
      const scan = new File(["1"], "a.pdf", { type: "application/pdf" });

      act(() => {
        result.current.setRowFiles(0, "scan", [scan]);
      });
      expect(
        result.current.validationErrors.some((e) => e.row === 1 && e.message === "File is required"),
      ).toBe(false);

      act(() => {
        result.current.setRowFiles(0, "scan", []);
      });
      expect(
        result.current.validationErrors.some(
          (e) => e.row === 1 && e.fieldKey === "scan" && e.message === "File is required",
        ),
      ).toBe(true);
    });
  });
});


afterEach(() => vi.restoreAllMocks());

describe("review regressions", () => {
  it("retains a schema across equivalent arrays with stable callbacks and equivalent regexes", () => {
    const validate = () => null;
    const makeFields = (): BulkImportField[] => [{ key: "value", label: "Value", validate, pattern: /^ok$/i }];
    const hook = renderHook(({ rules }) => useValidationFields(rules), { initialProps: { rules: makeFields() } });
    const first = hook.result.current;
    hook.rerender({ rules: makeFields() });
    expect(hook.result.current).toBe(first);
    hook.rerender({ rules: [{ key: "value", label: "Value", validate, pattern: /^ok$/ }] });
    expect(hook.result.current).not.toBe(first);
  });

  it.each([
    new DOMException("Technical file-system details", "NotReadableError"),
    new Error("Cannot find package papaparse imported from an internal path"),
  ])("does not expose unexpected file-read errors", async (failure) => {
    const hook = renderHook(() => useBulkImportFlow({ fields, open: true }));
    const file = new File(["Value\nok"], "records.csv");
    Object.defineProperty(file, "text", { value: () => Promise.reject(failure) });
    await act(async () => hook.result.current.handleFile(file));
    expect(hook.result.current.parseError).toBe("Failed to parse the uploaded file.");
  });
});


it("does not abort an in-flight validation for equivalent parent props", async () => {
  const session = validationModule.createValidationSession();
  const finishes: Array<() => void> = [];
  const validate = vi.spyOn(session, "validate").mockImplementation(() => new Promise((resolve) => finishes.push(() => resolve([]))));
  vi.spyOn(validationModule, "createValidationSession").mockReturnValue(session);
  const rule = () => null;
  const makeFields = (): BulkImportField[] => [{ key: "value", label: "Value", validate: rule, pattern: /^ok$/ }];

  const hook = renderHook(({ rules }) => useBulkImportFlow({ fields: rules, open: true, defaultState: {
    step: BulkImportStep.VALIDATE_DATA, parsed: { rows: [["Value"], ["ok"]], fileName: "records.csv" },
    headerRowIndex: 0, sourceColumnMapping: { 0: "value" }, editableRows: [{ value: "ok" }],
  } }), { initialProps: { rules: makeFields() } });

  await waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
  const signal = validate.mock.calls[0][0].signal;
  hook.rerender({ rules: makeFields() });
  hook.rerender({ rules: makeFields() });
  expect(signal?.aborted).toBe(false);
  expect(validate).toHaveBeenCalledTimes(1);
  await act(async () => finishes[0]());
  await waitFor(() => expect(hook.result.current.canImport).toBe(true));
});

it("keeps unexpected mapping details out of the upload error", async () => {
  vi.spyOn(mappingModule, "mapRowsToRecordsChunked").mockRejectedValue(new Error("Private mapping failure"));

  const hook = renderHook(() => useBulkImportFlow({ fields, open: true, defaultState: {
    parsed: { rows: [["Value"], ["ok"]], fileName: "records.csv" }, headerRowIndex: 0, sourceColumnMapping: { 0: "value" },
  } }));

  await waitFor(() => expect(hook.result.current.parseError).toBe("Failed to parse the uploaded file."));
});

it("keeps unexpected validation details out of the upload error", async () => {
  const session = validationModule.createValidationSession();
  vi.spyOn(session, "validate").mockRejectedValue(new Error("Private validation failure"));
  vi.spyOn(validationModule, "createValidationSession").mockReturnValue(session);

  const hook = renderHook(() => useBulkImportFlow({ fields, open: true, defaultState: {
    step: BulkImportStep.VALIDATE_DATA, parsed: { rows: [["Value"], ["ok"]], fileName: "records.csv" },
    headerRowIndex: 0, sourceColumnMapping: { 0: "value" }, editableRows: [{ value: "ok" }],
  } }));

  await waitFor(() => expect(hook.result.current.parseError).toBe("Failed to parse the uploaded file."));
  expect(hook.result.current.canImport).toBe(false);
});
