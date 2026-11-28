import { useState } from "react";
import { UploadField } from "@nova-create-hub/components";

const sampleFile = new File(["Month,Requests\nOctober,12\nNovember,18\n"], "Monthly-requests.csv", {
  type: "text/csv",
});

export function UploadFieldInlineExample() {
  const [file, setFile] = useState<File | File[] | null>(sampleFile);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 640 }}>
      <UploadField
        aria-label="Upload request figures"
        variant="inline"
        accept=".csv"
        maxSize={5 * 1024 * 1024}
        onChange={(f) => console.log(f)}
      />
      <UploadField
        aria-label="Request figures"
        variant="inline"
        accept=".csv"
        maxSize={5 * 1024 * 1024}
        value={file}
        onChange={setFile}
      />
      <UploadField aria-label="Upload a file" variant="inline" disabled />
    </div>
  );
}
