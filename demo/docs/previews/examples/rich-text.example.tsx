import { useState } from "react";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  OfficialDocument,
  RichTextContent,
  Textarea,
} from "@nova-create-hub/components";

const START =
  "<h2>1. Purpose</h2><p>This policy sets out how records are <strong>filed</strong> and kept.</p>" +
  "<h3>1.1 Scope</h3><ul><li><p>All directorates</p></li><li><p>All record types</p></li></ul>";

export function RichTextExample() {
  const [body, setBody] = useState(START);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Field>
        <FieldLabel>Policy text</FieldLabel>
        <FieldControl>
          <Textarea richText rows={8} value={body} onValueChange={setBody} placeholder="Write the policy" />
        </FieldControl>
        <FieldDescription>Headings, bold, italic, underline and lists.</FieldDescription>
      </Field>
      <OfficialDocument issuer="NOVA CREATE HUB" title="Records Management Policy" printable={false}>
        <RichTextContent html={body} />
      </OfficialDocument>
    </div>
  );
}
