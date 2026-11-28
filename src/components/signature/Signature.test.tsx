import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { SignatureCapture, SignatureData, SignatureRecord } from "../../types/signature";
import { Signature, SignatureBlock, SignatureGrid } from "./Signature";
import { SignaturePad } from "./SignaturePad";
import { SignaturePopup } from "./SignaturePopup";
import {
  SIGNATURES_METADATA_KEY,
  appendSignature,
  signatureBounds,
  signatureMetadataSchema,
  signaturesFromMetadata,
  signatureToSvg,
  strokeToPath,
} from "./signatureData";

const drawing: SignatureData = {
  version: 1,
  width: 400,
  height: 180,
  strokes: [
    [
      [20, 100],
      [60, 60],
      [120, 110],
    ],
    [[200, 90]],
  ],
  capturedAt: "2026-10-08T10:00:00.000Z",
};

const chair: SignatureRecord = {
  name: "Jane Doe",
  role: "Chairperson",
  kind: "signature",
  signedAt: "2026-10-08T10:02:00.000Z",
  signature: drawing,
};

function lastCapture(onChange: ReturnType<typeof vi.fn>): SignatureCapture {
  const capture = onChange.mock.lastCall?.[0];

  if (!capture) throw new Error("No capture was reported.");

  return capture;
}

describe("signature data", () => {
  it("turns strokes into paths, with a lone point as a dot", () => {
    expect(strokeToPath(drawing.strokes[0] ?? [])).toBe("M20 100L60 60L120 110");
    expect(strokeToPath([[5, 5]])).toBe("M5 5l0.1 0");
  });

  it("crops the bounds to the ink", () => {
    expect(signatureBounds(drawing, 0)).toEqual({ x: 20, y: 60, width: 180, height: 50 });
  });

  it("writes standalone SVG", () => {
    const svg = signatureToSvg(drawing, { color: "#123456" });

    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('stroke="#123456"');
    expect(svg.match(/<path /g)).toHaveLength(2);
  });

  it("reads valid signatures from metadata and leaves out the rest", () => {
    const records = signaturesFromMetadata.parse({
      title: "Minutes",
      [SIGNATURES_METADATA_KEY]: [chair, { name: "No role", signature: "x" }, "junk"],
    });

    expect(records).toEqual([chair]);
  });

  it("reads anything that is not metadata as no signatures", () => {
    expect(signaturesFromMetadata.parse(null)).toEqual([]);
    expect(signaturesFromMetadata.parse({ [SIGNATURES_METADATA_KEY]: "nope" })).toEqual([]);
  });

  it("appends without touching other keys or unreadable entries", () => {
    const metadata = signatureMetadataSchema.parse({
      title: "Minutes",
      [SIGNATURES_METADATA_KEY]: ["from a newer version"],
    });

    const registrar: SignatureRecord = {
      name: "John Smith",
      role: "Registrar",
      kind: "countersignature",
      signature: "data:image/png;base64,AAAA",
    };

    const next = appendSignature(metadata, registrar);

    expect(next).toMatchObject({ title: "Minutes" });
    expect(next[SIGNATURES_METADATA_KEY]).toEqual(["from a newer version", registrar]);
    expect(metadata[SIGNATURES_METADATA_KEY]).toEqual(["from a newer version"]);
    expect(signaturesFromMetadata.parse(next)).toEqual([registrar]);
  });
});

describe("Signature", () => {
  it("draws JSON as a named SVG", () => {
    const { container } = render(<Signature value={drawing} alt="Signature of Jane Doe" />);

    expect(screen.getByRole("img", { name: "Signature of Jane Doe" }).tagName).toBe("svg");
    expect(container.querySelectorAll("path")).toHaveLength(2);
  });

  it("shows an image URL as an image", () => {
    render(<Signature value="data:image/png;base64,AAAA" alt="Signature of John Smith" />);

    expect(screen.getByRole("img", { name: "Signature of John Smith" })).toHaveAttribute(
      "src",
      "data:image/png;base64,AAAA",
    );
  });
});

describe("SignatureBlock and SignatureGrid", () => {
  it("shows the mark, name, role and signed date", () => {
    render(<SignatureBlock entry={{ ...chair, system: "Governance portal" }} />);

    expect(screen.getByRole("img", { name: "Signature of Jane Doe" })).toBeInTheDocument();
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("Chairperson · Governance portal")).toBeInTheDocument();
    expect(screen.getByText("Signed 08 October 2026")).toBeInTheDocument();
  });

  it("labels the date by kind and takes overrides", () => {
    render(
      <SignatureBlock
        entry={{ ...chair, kind: "countersignature" }}
        kindLabels={{ countersignature: "Countersigned on" }}
      />,
    );

    expect(screen.getByText("Countersigned on 08 October 2026")).toBeInTheDocument();
  });

  it("shows initials for an approval made without a signature", () => {
    render(
      <SignatureBlock
        entry={{
          name: "Ama Serwaa Mensah",
          role: "Head of department",
          kind: "approval",
          initialled: true,
          signedAt: "2026-10-07T09:30:00.000Z",
        }}
      />,
    );

    expect(screen.getByRole("img", { name: "Initialled by Ama Serwaa Mensah" })).toHaveTextContent(
      "AM",
    );
    expect(screen.getByText("Approved 07 October 2026")).toBeInTheDocument();
  });

  it("says an approval is still awaited", () => {
    render(<SignatureBlock entry={{ name: "Kofi Boateng", role: "Registrar", kind: "approval" }} />);

    expect(screen.getByText("Awaiting approval")).toBeInTheDocument();
  });

  it("says a slot is not yet signed", () => {
    render(<SignatureBlock entry={{ name: "John Smith", role: "Registrar" }} />);

    expect(screen.getByText("Not yet signed")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("lays out every signature under a heading", () => {
    render(
      <SignatureGrid
        signatures={[chair, { name: "John Smith", role: "Registrar", kind: "countersignature" }]}
      />,
    );

    const grid = screen.getByText("Signatures").closest("section");

    if (!grid) throw new Error("The grid did not render.");
    expect(within(grid).getByText("Jane Doe")).toBeInTheDocument();
    expect(within(grid).getByText("John Smith")).toBeInTheDocument();
  });

  it("says when there are no signatures", () => {
    render(<SignatureGrid signatures={[]} heading={null} />);

    expect(screen.getByText("No signatures yet")).toBeInTheDocument();
    expect(screen.queryByText("Signatures")).not.toBeInTheDocument();
  });
});

function drawOn(canvas: HTMLElement) {
  fireEvent.pointerDown(canvas, { clientX: 10, clientY: 20, pointerId: 1, button: 0 });
  fireEvent.pointerMove(canvas, { clientX: 40, clientY: 30, pointerId: 1 });
  fireEvent.pointerUp(canvas, { clientX: 40, clientY: 30, pointerId: 1 });
}

describe("SignaturePad", () => {
  it("reports JSON, SVG and PNG when a stroke ends", () => {
    const onChange = vi.fn();
    render(<SignaturePad onChange={onChange} />);

    drawOn(screen.getByRole("img", { name: "Signature pad" }));

    const capture = lastCapture(onChange);
    expect(capture.data.version).toBe(1);
    expect(capture.data.strokes).toHaveLength(1);
    expect(capture.data.strokes[0]?.length).toBeGreaterThanOrEqual(2);
    expect(capture.svg).toContain("<svg");
    expect(capture.png).toMatch(/^data:image\/png/);
  });

  it("hides the placeholder once drawn and clears back to null", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SignaturePad onChange={onChange} />);
    const clear = screen.getByRole("button", { name: "Clear" });

    expect(screen.getByText("Draw the signature here")).toBeInTheDocument();
    expect(clear).toBeDisabled();

    drawOn(screen.getByRole("img", { name: "Signature pad" }));
    expect(screen.queryByText("Draw the signature here")).not.toBeInTheDocument();

    await user.click(clear);
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText("Draw the signature here")).toBeInTheDocument();
  });

  it("ignores drawing while disabled", () => {
    const onChange = vi.fn();
    render(<SignaturePad onChange={onChange} disabled />);

    drawOn(screen.getByRole("img", { name: "Signature pad" }));

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("SignaturePopup", () => {
  it("cannot be confirmed until something is drawn", async () => {
    const user = userEvent.setup();
    const onSign = vi.fn();
    render(<SignaturePopup open onOpenChange={vi.fn()} onSign={onSign} />);

    const sign = screen.getByRole("button", { name: "Sign" });
    expect(sign).toBeDisabled();

    drawOn(screen.getByRole("img", { name: "Signature pad" }));
    expect(sign).toBeEnabled();

    await user.click(sign);
    expect(onSign).toHaveBeenCalledWith(expect.objectContaining({ source: "drawn" }));
  });

  it("offers the saved signature first and can switch to drawing", async () => {
    const user = userEvent.setup();
    const onSign = vi.fn();

    const { rerender } = render(
      <SignaturePopup open onOpenChange={vi.fn()} onSign={onSign} savedSignature={drawing} />,
    );

    expect(screen.getByRole("img", { name: "Saved signature" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign" }));
    expect(onSign).toHaveBeenCalledWith({ source: "saved", signature: drawing });

    await user.click(screen.getByRole("button", { name: "Draw a new signature" }));
    expect(screen.getByRole("img", { name: "Signature pad" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign" })).toBeDisabled();

    // Closing and opening again goes back to the saved signature.
    rerender(
      <SignaturePopup open={false} onOpenChange={vi.fn()} onSign={onSign} savedSignature={drawing} />,
    );
    rerender(<SignaturePopup open onOpenChange={vi.fn()} onSign={onSign} savedSignature={drawing} />);
    expect(screen.getByRole("img", { name: "Saved signature" })).toBeInTheDocument();
  });

  it("closes from cancel", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<SignaturePopup open onOpenChange={onOpenChange} onSign={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
