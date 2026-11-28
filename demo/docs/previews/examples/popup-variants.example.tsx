import { Button, Input, Modal } from "@nova-create-hub/components";
import { useState } from "react";

const description =
  "Keep your messages short, but make sure they cover everything you need to say.";

export function PopupVariantsExample() {
  const [active, setActive] = useState<string | null>(null);
  const close = () => setActive(null);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
      {/* One action fills the row. */}
      <Button variant="secondary" onClick={() => setActive("one")}>One button</Button>
      <Modal
        open={active === "one"}
        onOpenChange={close}
        title="Title"
        actions={[{ label: "Got it" }]}
      />

      {/* Two split it. */}
      <Button variant="secondary" onClick={() => setActive("two")}>Two buttons</Button>
      <Modal
        open={active === "two"}
        onOpenChange={close}
        title="Title"
        description={description}
        actions={[
          { label: "Confirm", variant: "primary" },
          { label: "Cancel", variant: "outline" },
        ]}
      />

      {/* Three take a third each. */}
      <Button variant="secondary" onClick={() => setActive("three")}>Three buttons</Button>
      <Modal
        open={active === "three"}
        onOpenChange={close}
        title="Title"
        description={description}
        actions={[
          { label: "Approve", variant: "primary" },
          { label: "Return", variant: "outline" },
          { label: "Reject", variant: "primary-destructive" },
        ]}
      />

      {/* A body between the description and the buttons. */}
      <Button variant="secondary" onClick={() => setActive("input")}>With an input</Button>
      <Modal
        open={active === "input"}
        onOpenChange={close}
        title="Title"
        description={description}
        actions={[
          { label: "Save", variant: "primary" },
          { label: "Cancel", variant: "outline" },
        ]}
      >
        <Input placeholder="Placeholder" />
      </Modal>

      {/* Message only: no actions, closed with the X. */}
      <Button variant="secondary" onClick={() => setActive("message")}>Message only</Button>
      <Modal
        open={active === "message"}
        onOpenChange={close}
        title="Title"
        description={description}
      />
    </div>
  );
}
