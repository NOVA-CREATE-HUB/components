import { describe, expect, it } from "vitest";
import type { BulkImportField } from "../../../types/bulk-import-modal";
import { createValidationFields, createValidationSession, resolveValidationFields, validateRowsChunked } from "./validateRowsChunked";
import { validateMappedRows } from "./validateMappedRows";

describe("chunked validation", () => {
  it("keeps getRow changes to later rules live", async () => {
    const options = ["first"];
    const fields: BulkImportField[] = [{ key: "status", label: "Status", options }];
    const rows = [{ status: "second" }];

    expect(await validateRowsChunked({ rows, fields, getRow: (row) => {
      options.push(row.status);

      return row;
    } })).toEqual([]);
  });

  it("does not accept an external rule change touched again by its validator", async () => {
    const input: BulkImportField[] = [{ key: "value", label: "Value", validate: () => {
      input[1].min = (input[1].min ?? 0) + 1;

      return null;
    } }, { key: "amount", label: "Amount", type: "integer", min: 0 }];

    const fields = createValidationFields(input);
    const rows = [{ value: "one", amount: "50" }, { value: "two", amount: "50" }];
    const session = createValidationSession();

    const first = await session.validate({ rows, fields, chunk_size: 1, onProgress: (percentage) => {
      if (percentage === 50) input[1].min = 100;
    } });

    expect(first.map((entry) => entry.row)).toEqual([2]);
    const current = resolveValidationFields(fields);
    expect(current).not.toBe(fields);
    expect(current).not.toBeNull();

    if (!current) throw new Error("The changed rule must have a current revision.");
    const refreshed = await session.validate({ rows, fields: current });
    expect(refreshed.map((entry) => entry.row)).toEqual([1, 2]);
  });

  it("preserves a callback's changes to a later field's options", async () => {
    const options = ["first"];

    const fields: BulkImportField[] = [
      { key: "trigger", label: "Trigger", validate: (value) => { options.push(value);

 return null; } },
      { key: "status", label: "Status", options },
    ];

    const rows = [{ trigger: "second", status: "second" }, { trigger: "third", status: "third" }];
    expect(await validateRowsChunked({ rows, fields })).toEqual([]);
  });

  it("preserves validation order, exact duplicate values and custom callback semantics", async () => {
    const calls: string[] = [];

    const fields: BulkImportField[] = [
      { key: "id", label: "ID", required: true, unique: true },
      { key: "status", label: "Status", options: ["active", "pending"], optionsIgnoreCase: true },
      { key: "custom", label: "Custom", minLength: 2, validate: (value) => { calls.push(value);

 return value === "bad" ? "Rejected" : null; } },
    ];

    const rows = [
      { id: "same", status: "ACTIVE", custom: " bad " },
      { id: "same", status: "missing", custom: "x" },
      { id: " same ", status: "pending", custom: "okay" },
      { id: "", status: "", custom: "" },
    ];

    const expected = validateMappedRows(rows, fields);
    calls.length = 0;
    expect(await validateRowsChunked({ rows, fields, chunk_size: 2 })).toEqual(expected);
    expect(calls).toEqual(["bad", "okay"]);
  });

  it("updates all affected duplicate owners without re-reading unaffected rows", async () => {
    const fields: BulkImportField[] = [{ key: "id", label: "ID", unique: true }];
    const rows = [{ id: "same" }, { id: "same" }, { id: "other" }, { id: "unaffected" }];
    const session = createValidationSession();
    await session.validate({ rows, fields });
    const next = [{ id: "other" }, ...rows.slice(1)];
    const read: number[] = [];

    const issues = await session.validate({ rows: next, fields, changedRows: [0], getRowIsPure: true, getRow: (row, index) => { read.push(index);

 return row; } });

    expect(issues).toEqual(validateMappedRows(next, fields));
    expect(issues.map((issue) => issue.row)).toEqual([3]);
    expect(read).not.toContain(3);
  });

  it("rechecks external validators across rows on an edit", async () => {
    let externalValue = "allowed";
    const calls: string[] = [];

    const fields: BulkImportField[] = [{ key: "value", label: "Value", validate: (value) => { calls.push(value);

 return externalValue === "allowed" ? null : "External dependency changed"; } }];

    const rows = [{ value: "one" }, { value: "two" }];
    const session = createValidationSession();
    await session.validate({ rows, fields });
    externalValue = "blocked";
    calls.length = 0;

    const issues = await session.validate({ rows: [{ value: "edited" }, rows[1]], fields, changedRows: [0] });
    expect(calls).toEqual(["edited", "two"]);
    expect(issues.map((issue) => issue.row)).toEqual([1, 2]);
  });

  it("does not commit a cancelled validation generation", async () => {
    const session = createValidationSession();
    const controller = new AbortController();
    const rows = Array.from({ length: 1000 }, () => ({ value: "" }));
    const fields: BulkImportField[] = [{ key: "value", label: "Value", required: true }];

    await expect(session.validate({ rows, fields, signal: controller.signal, chunk_size: 32, onProgress: () => controller.abort() })).rejects.toMatchObject({ name: "AbortError" });
    const complete = await session.validate({ rows, fields });
    expect(complete).toHaveLength(1000);
    expect(complete[complete.length - 1]?.row).toBe(1000);
  });
});
