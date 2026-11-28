import { Button, Modal, Textarea } from "@nova-create-hub/components";
import { useState } from "react";

export function PopupExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Transfer to RMS</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Transfer LEAT/2026/ACC/0011 to RMS?"
        description="The complete file goes across: decision, directions, hearing record, minutes, and the document and recording references."
        actions={[
          { label: "Transfer to RMS", variant: "primary", onClick: () => {} },
          { label: "Cancel", variant: "outline" },
        ]}
      >
        <Textarea placeholder="Anything the record should carry with it..." />
      </Modal>
    </>
  );
}
