import { ApprovalChain } from "@nova-create-hub/components";

export function ApprovalChainExample() {
  return (
    <div style={{ width: "100%", maxWidth: 480 }}>
      <ApprovalChain
        steps={[
          {
            name: "Ama Mensah",
            role: "Head of department",
            status: "approved",
            decidedAt: "2026-10-06T09:30:00.000Z",
          },
          {
            name: "Kofi Boateng",
            role: "Registrar",
            status: "returned",
            decidedAt: "2026-10-07T14:05:00.000Z",
            note: "Attach the signed delegation letter before this goes to the Director General.",
          },
          { name: "Kofi Boateng", role: "Registrar", status: "pending" },
          { name: "Director General", role: "Director General", status: "pending" },
        ]}
      />
    </div>
  );
}
