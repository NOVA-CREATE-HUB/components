import { useState } from "react";
import { Button, ConfirmPopup, Textarea } from "@nova-create-hub/components";

export function ConfirmPopupExample() {
  const [reason, setReason] = useState("");

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {/* A destructive confirmation: title, description, a button label, what it does. */}
      <ConfirmPopup
        trigger={<Button variant="destructive">Delete user</Button>}
        title="Delete Ama Serwaa?"
        description="This removes the account and cannot be undone."
        destructive
        confirmLabel="Delete user"
        onConfirm={() => console.log("deleted")}
      />

      {/* A regular confirmation with an input in the body. */}
      <ConfirmPopup
        trigger={<Button variant="outline">Deactivate user</Button>}
        title="Deactivate Ama Serwaa?"
        description="They lose access until someone reactivates the account."
        confirmLabel="Deactivate"
        confirmDisabled={reason.trim() === ""}
        onOpenChange={(open) => !open && setReason("")}
        onConfirm={() => console.log("deactivated:", reason)}
      >
        <Textarea
          aria-label="Reason for deactivating"
          placeholder="Reason (required)"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </ConfirmPopup>

      {/* One button, and a promise: the button shows loading until it settles. */}
      <ConfirmPopup
        trigger={<Button variant="secondary">Publish</Button>}
        title="Publish the report?"
        cancelLabel={null}
        confirmLabel="Publish"
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1200))}
      />
    </div>
  );
}
