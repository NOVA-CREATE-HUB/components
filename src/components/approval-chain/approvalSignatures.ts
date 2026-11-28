import type { ApprovalStep } from "../../types/approval-chain";
import type { SignatureSlot } from "../../types/signature";

/**
 * The approval steps as signing lines for a document's last page. An approved
 * step shows its signature, or its approver's initials when they approved
 * without signing; a pending step shows as awaiting approval. Rejected,
 * returned and skipped steps are decisions on the route, not approvals of the
 * document, so they stay in `ApprovalChain` and off the page.
 */
export function approvalsToSignatures(steps: ApprovalStep[]): SignatureSlot[] {
  return steps.flatMap((step): SignatureSlot[] => {
    const base = { id: step.id, name: step.name, role: step.role, kind: "approval" as const };

    if (step.status === "pending") return [base];

    if (step.status !== "approved") return [];

    return [
      step.signature === undefined
        ? { ...base, signedAt: step.decidedAt, initialled: true }
        : { ...base, signedAt: step.decidedAt, signature: step.signature },
    ];
  });
}
