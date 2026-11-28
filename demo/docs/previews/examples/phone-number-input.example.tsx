import { useState } from "react";
import { PhoneNumberInput } from "@nova-create-hub/components";
import type { PhoneNumberChangeDetails } from "@nova-create-hub/components";

export function PhoneNumberInputExample() {
  const [details, setDetails] = useState<PhoneNumberChangeDetails | null>(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 360 }}>
      <div>
        <p style={{ margin: "0 0 8px", fontSize: 14, color: "var(--nova-text-secondary)" }}>Default</p>
        <PhoneNumberInput onChange={(_value, next) => setDetails(next)} />
        <pre
          aria-live="polite"
          style={{ margin: "8px 0 0", fontSize: 12, color: "var(--nova-text-secondary)", whiteSpace: "pre-wrap" }}
        >
          {details ? JSON.stringify(details, null, 2) : "Type a number to see what onChange receives."}
        </pre>
      </div>
      <div>
        <p style={{ margin: "0 0 8px", fontSize: 14, color: "var(--nova-text-secondary)" }}>Invalid</p>
        <PhoneNumberInput invalid />
      </div>
      <div>
        <p style={{ margin: "0 0 8px", fontSize: 14, color: "var(--nova-text-secondary)" }}>Disabled</p>
        <PhoneNumberInput disabled />
      </div>
    </div>
  );
}
