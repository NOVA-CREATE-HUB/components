import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ApprovalStep } from "../../types/approval-chain";
import { ApprovalChain } from "./ApprovalChain";
import { approvalsToSignatures } from "./approvalSignatures";

describe("approvalsToSignatures", () => {
  it("keeps approved and pending steps, signed or initialled, and drops the rest", () => {
    const slots = approvalsToSignatures([
      {
        name: "Ama Mensah",
        role: "Head of department",
        status: "approved",
        decidedAt: "2026-10-07T09:30:00.000Z",
      },
      {
        name: "Esi Owusu",
        role: "Director General",
        status: "approved",
        decidedAt: "2026-10-08T09:30:00.000Z",
        signature: "data:image/png;base64,AAAA",
      },
      { name: "Kofi Boateng", role: "Registrar", status: "returned" },
      { name: "Kofi Boateng", role: "Registrar", status: "pending" },
      { name: "Yaw Asare", role: "Legal", status: "skipped" },
    ]);

    expect(slots).toEqual([
      {
        name: "Ama Mensah",
        role: "Head of department",
        kind: "approval",
        signedAt: "2026-10-07T09:30:00.000Z",
        initialled: true,
      },
      {
        name: "Esi Owusu",
        role: "Director General",
        kind: "approval",
        signedAt: "2026-10-08T09:30:00.000Z",
        signature: "data:image/png;base64,AAAA",
      },
      { name: "Kofi Boateng", role: "Registrar", kind: "approval" },
    ]);
  });
});

const steps: ApprovalStep[] = [
  {
    name: "Ama Mensah",
    role: "Head of department",
    status: "approved",
    decidedAt: "2026-10-07T09:30:00.000Z",
  },
  { name: "Kofi Boateng", role: "Registrar", status: "pending" },
  { name: "Director General", role: "Director General", status: "pending" },
];

describe("ApprovalChain", () => {
  it("marks the first pending step as the one waiting now", () => {
    render(<ApprovalChain steps={steps} />);

    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[2]).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Awaiting decision")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("stops waiting once a step rejects", () => {
    render(
      <ApprovalChain
        steps={[
          { name: "Ama Mensah", role: "Head of department", status: "rejected", note: "Wrong form" },
          { name: "Kofi Boateng", role: "Registrar", status: "pending" },
        ]}
      />,
    );

    expect(screen.queryByText("Awaiting decision")).not.toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
    expect(screen.getByText("Wrong form")).toBeInTheDocument();
  });

  it("shows the signature on an approved sign-off step", () => {
    render(
      <ApprovalChain
        steps={[
          {
            name: "Ama Mensah",
            role: "Director General",
            status: "approved",
            signature: "data:image/png;base64,AAAA",
          },
        ]}
        statusLabels={{ approved: "Signed off" }}
      />,
    );

    expect(screen.getByRole("img", { name: "Signature of Ama Mensah" })).toBeInTheDocument();
    expect(screen.getByText("Signed off")).toBeInTheDocument();
  });
});

describe("ApprovalChain clock and zone", () => {
  it("pins decision timestamps to Accra using a 00 to 23 clock", () => {
    render(<ApprovalChain locale="en-US" steps={[{ name: "Reviewer", role: "Owner", status: "approved", decidedAt: "2026-11-04T00:05:00Z" }]} />);
    expect(screen.getByText(/00:05/)).toBeInTheDocument();
    expect(screen.queryByText(/AM|PM/)).not.toBeInTheDocument();
  });

  it("allows an explicit decision timestamp zone", () => {
    render(<ApprovalChain timeZone="America/New_York" steps={[{ name: "Reviewer", role: "Owner", status: "approved", decidedAt: "2026-11-04T13:00:00Z" }]} />);
    expect(screen.getByText(/08:00/)).toBeInTheDocument();
  });
});
