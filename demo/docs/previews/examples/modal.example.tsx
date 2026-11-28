import { useState } from "react";
import {
  Button,
  Input,
  Modal,
  useModalSearchParam,
} from "@nova-create-hub/components";

const reviewItems = [
  "Update homepage hero copy",
  "Publish Q2 enrollment announcement",
  "Archive outdated policy PDFs",
  "Notify department heads by email",
];

export function ModalExample() {
  const { open, onOpenChange, openWith } = useModalSearchParam("review-changes");
  const [dirty, setDirty] = useState(false);
  const [wideOpen, setWideOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onClick={() => { setDirty(false); openWith(); }}>
        Review changes
      </Button>
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        title="Review changes"
        description="Confirm these items before publishing."
        preventClose={dirty}
        actions={[
          { label: "Cancel", variant: "outline", guarded: true },
          { label: "Publish", onClick: () => setDirty(false) },
        ]}
      >
        <ul>{reviewItems.map((item) => <li key={item}>{item}</li>)}</ul>
        <Input aria-label="Review note" placeholder="Add a review note" onChange={() => setDirty(true)} />
      </Modal>
      <Button variant="outline" onClick={() => setWideOpen(true)}>Check file</Button>
      <Modal
        size="wide"
        open={wideOpen}
        onOpenChange={setWideOpen}
        title="Check file"
        description="A wide modal holds a table or a document check."
        actions={[{ label: "Done" }]}
      >
        <ul>{reviewItems.map((item) => <li key={item}>{item}</li>)}</ul>
      </Modal>
      <Button variant="outline" onClick={() => setWorkspaceOpen(true)}>Open workspace</Button>
      <Modal
        size="max"
        open={workspaceOpen}
        onOpenChange={setWorkspaceOpen}
        title="Review workspace"
        description="The body scrolls inside the viewport while the header and actions stay visible."
        actions={[{ label: "Done" }]}
      >
        <ul>{reviewItems.map((item) => <li key={item}>{item}</li>)}</ul>
      </Modal>
      <Button variant="outline" onClick={() => setLockOpen(true)}>Session lock</Button>
      <Modal
        backdrop="blur"
        open={lockOpen}
        onOpenChange={setLockOpen}
        title="Are you still there?"
        description="You have been inactive for a while. Stay signed in to keep your work."
        actions={[{ label: "Stay signed in" }]}
      />
    </>
  );
}
