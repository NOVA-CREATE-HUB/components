import {
  Button,
  OfficialDocument,
  SignaturePopup,
  appendSignature,
  signatureMetadataSchema,
  signaturesFromMetadata,
  type SignatureResult,
} from "@nova-create-hub/components";
import { useState } from "react";

// What the backend returned: the record's metadata, signatures included.
const recordMetadata = {
  meeting: "12th Council meeting",
  signatures: [
    {
      name: "Jane Doe",
      role: "Chairperson",
      kind: "signature",
      signedAt: "2026-10-08T10:30:00.000Z",
      signature: {
        version: 1,
        width: 300,
        height: 120,
        strokes: [
          [
            [20, 70],
            [35, 40],
            [45, 85],
            [70, 50],
            [95, 75],
            [130, 55],
          ],
        ],
        capturedAt: "2026-10-08T10:30:00.000Z",
      },
    },
  ],
};

export function OfficialDocumentExample() {
  // The record's metadata as held after each save. Signing appends to it.
  const [metadata, setMetadata] = useState(() => signatureMetadataSchema.parse(recordMetadata));
  const [signing, setSigning] = useState(false);
  const signed = signaturesFromMetadata.parse(metadata);
  const registrarSigned = signed.some((record) => record.role === "Registrar");

  const sign = (result: SignatureResult) => {
    setMetadata((current) =>
      appendSignature(current, {
        name: "John Smith",
        role: "Registrar",
        kind: "countersignature",
        signedAt: new Date().toISOString(),
        signature: result.source === "drawn" ? result.data : result.signature,
      }),
    );
    setSigning(false);
  };

  return (
    <>
    <SignaturePopup
      open={signing}
      onOpenChange={setSigning}
      onSign={sign}
      title="Countersign the minutes"
      description="Your signature is added to the record as Registrar."
    />
    <OfficialDocument
      toolbarActions={
        registrarSigned ? null : (
          <Button size="sm" variant="outline" onClick={() => setSigning(true)}>
            Sign as Registrar
          </Button>
        )
      }
      issuer="NOVA CREATE HUB"
      subtitle="NOVA CREATE HUB · Official record of minutes"
      logoSrc="/nova-logo.png"
      watermark="/nova-logo.png"
      onBack={() => undefined}
      backLabel="Back to minutes"
      signatures={
        registrarSigned
          ? signed
          : [...signed, { name: "John Smith", role: "Registrar", kind: "countersignature" }]
      }
      approvals={[
        // Approved without signing: shows initials.
        {
          name: "Ama Mensah",
          role: "Head of department",
          status: "approved",
          decidedAt: "2026-10-06T09:30:00.000Z",
        },
        {
          name: "Esi Owusu",
          role: "Legal counsel",
          status: "approved",
          decidedAt: "2026-10-07T11:15:00.000Z",
          signature: {
            version: 1,
            width: 300,
            height: 120,
            strokes: [
              [
                [20, 80],
                [50, 45],
                [70, 90],
                [100, 50],
                [140, 70],
              ],
            ],
            capturedAt: "2026-10-07T11:15:00.000Z",
          },
        },
        { name: "Director General", role: "Director General", status: "pending" },
      ]}
      footer={registrarSigned ? "Official record: signed and countersigned." : "Draft record: not yet countersigned."}
    >
      <h2>1. Call to order</h2>
      <p>
        The meeting was called to order at 10:02 by Jane Doe. The agenda was moved, seconded and
        approved by a majority vote.
      </p>
      <h2>2. Approval of previous minutes</h2>
      <ul>
        <li>
          <strong>Discussion:</strong> the minutes of 15 September 2026 were reviewed.
        </li>
        <li>
          <strong>Action:</strong> approved as distributed, with no objections.
        </li>
      </ul>
    </OfficialDocument>
    </>
  );
}
