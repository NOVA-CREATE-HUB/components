import { UploadField } from "@nova-create-hub/components";
import { useState } from "react";

export function UploadFieldMultipleExample() {
  const [files, setFiles] = useState<File[] | null>(null);

  return (
    <UploadField
      aria-label="Attach images or PDFs"
      multiple
      accept="image/*,.pdf"
      value={files}
      onChange={(v) => setFiles(Array.isArray(v) ? v : null)}
    />
  );
}
