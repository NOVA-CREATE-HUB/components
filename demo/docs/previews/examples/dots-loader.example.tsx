import { DotsLoader } from "@nova-create-hub/components";

export function DotsLoaderExample() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
      <DotsLoader size="sm" />
      <DotsLoader size="md" />
      <DotsLoader size="lg" />
      <DotsLoader size="lg" color="#ec6418" label="Saving" />
    </div>
  );
}
