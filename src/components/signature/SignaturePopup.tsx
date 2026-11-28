import { useState } from "react";
import type {
  SignatureCapture,
  SignaturePopupProps,
} from "../../types/signature";
import { Button } from "../button/Button";
import { Modal } from "../modal/Modal";
import { Signature } from "./Signature";
import { SignaturePad } from "./SignaturePad";
import "./styles/signature.css";

/**
 * The signing step: a centred popup with a signature pad, or the signer's
 * saved signature with a way to draw a new one. `onSign` hands back the JSON,
 * SVG and PNG of a fresh drawing, or says the saved one was used.
 */
export function SignaturePopup({
  open,
  onOpenChange,
  onSign,
  title = "Sign document",
  description,
  savedSignature,
  children,
  confirmLabel = "Sign",
  cancelLabel = "Cancel",
  redrawLabel = "Draw a new signature",
  signatureLabel = "Signature",
  loading = false,
  padHeight,
}: SignaturePopupProps) {
  const [drawn, setDrawn] = useState<SignatureCapture | null>(null);
  const [redraw, setRedraw] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Every opening starts clean: the saved signature first, no leftover ink.
  if (open !== wasOpen) {
    setWasOpen(open);

    if (open) {
      setDrawn(null);
      setRedraw(false);
    }
  }

  const useSaved = savedSignature !== undefined && !redraw;
  const ready = useSaved || drawn !== null;

  const confirm = () => {
    if (useSaved) {
      onSign({ source: "saved", signature: savedSignature });

      return;
    }

    if (drawn) onSign({ source: "drawn", ...drawn });
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      actions={[
        { label: cancelLabel, variant: "outline" },
        {
          label: confirmLabel,
          onClick: confirm,
          disabled: !ready,
          loading,
          closes: false,
        },
      ]}
    >
      <div className="nova-signature-popup">
        <span className="nova-signature-popup__label">{signatureLabel}</span>
        {useSaved ? (
          <div className="nova-signature-popup__saved">
            <div className="nova-signature-popup__saved-mark">
              <Signature value={savedSignature} alt="Saved signature" height={96} />
            </div>
            <div className="nova-signature-popup__saved-actions">
              <Button type="button" variant="ghost" size="sm" onClick={() => setRedraw(true)}>
                {redrawLabel}
              </Button>
            </div>
          </div>
        ) : (
          <SignaturePad onChange={setDrawn} height={padHeight} />
        )}
        {children}
      </div>
    </Modal>
  );
}
