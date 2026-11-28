import {
  Button,
  SignatureGrid,
  SignaturePopup,
  type SignatureRecord,
  type SignatureResult,
  type SignatureSlot,
} from "@nova-create-hub/components";
import { useState } from "react";

const registrar: SignatureRecord = {
  name: "John Smith",
  role: "Registrar",
  system: "Governance portal",
  kind: "countersignature",
  signedAt: "2026-10-08T11:40:00.000Z",
  signature: {
    version: 1,
    width: 300,
    height: 120,
    strokes: [
      [
        [20, 80],
        [40, 40],
        [60, 85],
        [80, 45],
        [110, 70],
        [150, 60],
        [190, 75],
      ],
      [
        [30, 95],
        [200, 92],
      ],
    ],
    capturedAt: "2026-10-08T11:40:00.000Z",
  },
};

export function SignatureExample() {
  const [open, setOpen] = useState(false);

  const [chair, setChair] = useState<SignatureSlot>({
    name: "Jane Doe",
    role: "Chairperson",
    system: "Governance portal",
  });

  const sign = (result: SignatureResult) => {
    // Store `result.data` (the JSON) on the record's metadata; it is what SignatureGrid draws.
    const signature = result.source === "drawn" ? result.data : result.signature;
    setChair((slot) => ({ ...slot, signature, signedAt: new Date().toISOString() }));
    setOpen(false);
  };

  return (
    <div style={{ display: "grid", gap: 24, width: "100%", maxWidth: 560 }}>
      <div>
        <Button onClick={() => setOpen(true)}>
          {chair.signature ? "Sign again" : "Sign as Chairperson"}
        </Button>
      </div>
      <SignatureGrid signatures={[chair, registrar]} />
      <SignaturePopup
        open={open}
        onOpenChange={setOpen}
        onSign={sign}
        title="Sign the minutes"
        description="Your signature is added to the official record and sent to the Registrar for countersignature. You cannot change the minutes after signing."
      />
    </div>
  );
}
