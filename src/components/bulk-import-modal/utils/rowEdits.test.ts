import { describe, expect, it } from "vitest";
import { applyRowEdits, indexRowEdits, readEditedRow } from "./rowEdits";

describe("row edits", () => {
  it("keeps untouched records and the original data unchanged", () => {
    const rows = [{ name: "First" }, { name: "Second" }, { name: "Third" }];
    const changed = applyRowEdits(rows, { "2:name": "Updated", "2:profile:label": "Label" });

    expect(changed).toEqual([{ name: "First" }, { name: "Updated", "profile:label": "Label" }, { name: "Third" }]);
    expect(changed[0]).toBe(rows[0]);
    expect(changed[2]).toBe(rows[2]);
    expect(rows[1]).toEqual({ name: "Second" });
  });

  it("reads a stable edit snapshot without scanning edits belonging to other rows", () => {
    const dirty = { "1:name": "Updated", "2:name": "Elsewhere" };
    const edits = indexRowEdits(dirty);
    dirty["1:name"] = "Later edit";

    expect(readEditedRow({ name: "Original" }, 0, edits)).toEqual({ name: "Updated" });
    const untouched = { name: "Untouched" };
    expect(readEditedRow(untouched, 3, edits)).toBe(untouched);
  });

  it("does not allocate a new row array when none of the edits change data", () => {
    const rows = [{ name: "First" }];
    expect(applyRowEdits(rows, {})).toBe(rows);
    expect(applyRowEdits(rows, { "1:name": "First", "20:name": "Missing" })).toBe(rows);
  });
});
