import { UploadField } from "@nova-create-hub/components";

export function UploadFieldExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 480 }}>
      <UploadField
        aria-label="Upload a CSV"
        accept=".csv"
        maxSize={10 * 1024 * 1024}
        onChange={(f) => console.log(f)}
      />
      <UploadField aria-label="Upload a file" invalid />
      <UploadField aria-label="Upload a file" disabled />
    </div>
  );
}
