import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OfficialDocument } from "./OfficialDocument";

describe("OfficialDocument", () => {
  it("renders the letterhead, body, signatures and footer", () => {
    render(
      <OfficialDocument
        issuer="NOVA CREATE HUB"
        subtitle="NOVA CREATE HUB · Official record of minutes"
        title="Minutes of the 12th Council meeting"
        signatures={[
          { name: "Jane Doe", role: "Chairperson", signature: "data:image/png;base64,AAAA" },
          { name: "John Smith", role: "Registrar" },
        ]}
        footer="Official record, archived 08 October 2026"
      >
        <h2>1. Call to order</h2>
        <p>The meeting was called to order at 10:02.</p>
      </OfficialDocument>,
    );

    expect(screen.getByText("NOVA CREATE HUB")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Minutes of the 12th Council meeting",
    );
    expect(screen.getByRole("heading", { name: "1. Call to order" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Signature of Jane Doe" })).toBeInTheDocument();
    expect(screen.getByText("Not yet signed")).toBeInTheDocument();
    expect(screen.getByText("Official record, archived 08 October 2026")).toBeInTheDocument();
  });

  it("puts the approvals in a grid at the end, with signatures or initials", () => {
    render(
      <OfficialDocument
        issuer="NOVA CREATE HUB"
        approvals={[
          { name: "Ama Mensah", role: "Head of department", status: "approved" },
          {
            name: "Esi Owusu",
            role: "Director General",
            status: "approved",
            signature: "data:image/png;base64,AAAA",
          },
          { name: "Kofi Boateng", role: "Registrar", status: "pending" },
        ]}
        footer="Archived"
      >
        <p>Body</p>
      </OfficialDocument>,
    );

    const grid = screen.getByText("Approvals").closest("section");

    if (!grid) throw new Error("The approvals grid did not render.");

    expect(grid).toHaveClass("nova-official-document__approvals");
    expect(screen.getByRole("img", { name: "Initialled by Ama Mensah" })).toHaveTextContent("AM");
    expect(screen.getByRole("img", { name: "Signature of Esi Owusu" })).toBeInTheDocument();
    expect(screen.getByText("Awaiting approval")).toBeInTheDocument();
    // Last thing before the footer.
    expect(grid.nextElementSibling?.tagName).toBe("FOOTER");
  });

  it("prints and goes back from the toolbar", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    render(
      <OfficialDocument issuer="NOVA CREATE HUB" onBack={onBack} backLabel="Back to minutes">
        <p>Body</p>
      </OfficialDocument>,
    );

    await user.click(screen.getByRole("button", { name: "Print / Save as PDF" }));
    await user.click(screen.getByRole("button", { name: "Back to minutes" }));

    expect(print).toHaveBeenCalledOnce();
    expect(onBack).toHaveBeenCalledOnce();
    print.mockRestore();
  });

  it("leaves out the toolbar and signatures when not asked for", () => {
    render(
      <OfficialDocument issuer="NOVA CREATE HUB" printable={false}>
        <p>Body</p>
      </OfficialDocument>,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText("Signatures")).not.toBeInTheDocument();
  });
});
