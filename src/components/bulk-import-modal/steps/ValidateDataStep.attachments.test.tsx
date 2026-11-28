import { useCallback, useRef, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BulkImportField, BulkImportResult } from "../../../types/bulk-import-modal";
import { ValidateDataStep } from "./ValidateDataStep";

const fields: BulkImportField[] = [{ key: "evidence", label: "Evidence", type: "file", multiple: true }];

const rows = [{ name: "Sample record" }];

function emptyResult(): BulkImportResult {
  return { rows: [], errors: [], warnings: [], files: {}, fileLists: {} };
}

function Attachments({ initial, changed }: { initial: File[]; changed: (row: number, key: string, files: File[]) => void }) {
  const [files, setFiles] = useState(initial);
  const dirty = useRef<Record<string, string>>({});
  const result = useRef(emptyResult);

  const change = useCallback((row: number, key: string, next: File[]) => {
    changed(row, key, next);
    setFiles(next);
  }, [changed]);

  return <ValidateDataStep fields={fields} mappedRows={rows} errors={[]} discardedRows={[]} dirtyCellsRef={dirty} stepResultRef={result}
    rowFileLists={{ 0: { evidence: files } }} onRowFilesChange={change}
    onCanConfirmChange={() => {}} onDiscardSelectedRows={() => {}} onResetDiscardedRows={() => {}} />;
}

describe("Bulk Import attachment selection", () => {
  it("accepts UploadField's complete selection when adding, replacing and removing", async () => {
    const user = userEvent.setup();
    const first = new File(["first"], "first.txt", { type: "text/plain" });
    const second = new File(["second"], "second.txt", { type: "text/plain" });
    const replacement = new File(["replacement"], "replacement.txt", { type: "text/plain" });
    const changed = vi.fn();
    render(<Attachments initial={[first]} changed={changed} />);
    fireEvent.change(screen.getByLabelText("Evidence, row 1"), { target: { files: [second] } });
    expect(changed).toHaveBeenLastCalledWith(0, "evidence", [first, second]);
    await user.click(screen.getByRole("button", { name: "Replace first.txt" }));
    fireEvent.change(screen.getByLabelText("Replace file"), { target: { files: [replacement] } });
    expect(changed).toHaveBeenLastCalledWith(0, "evidence", [replacement, second]);
    await user.click(screen.getByRole("button", { name: "Remove second.txt" }));
    expect(changed).toHaveBeenLastCalledWith(0, "evidence", [replacement]);
  });
});
