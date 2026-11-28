import { useState } from "react";
import {
  Button,
  DateSelector,
  Field,
  FieldControl,
  FieldLabel,
  Modal,
  Textarea,
  TimeSelector,
} from "@nova-create-hub/components";

const MAX_MESSAGE = 200;

export function PopupCentredExample() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Schedule maintenance notice
      </Button>

      {/* Opened from state, with a form in the body. Centred, like every popup. */}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Schedule maintenance notice"
        description="Compose the notice and set the window. On confirmation the Comms System notifies every account holder at least 48 hours before the window starts."
        actions={[
          { label: "Cancel", variant: "outline" },
          { label: "Broadcast notice", variant: "primary" },
        ]}
      >
        <div className="popup-centred-body">
          <Field>
            <FieldLabel>Notice message</FieldLabel>
            <FieldControl>
              <div className="popup-centred-counted">
                <Textarea
                  rows={5}
                  maxLength={MAX_MESSAGE}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="eg. LEATS will be unavailable for scheduled maintenance...."
                />
                <span className="popup-centred-counted__count" aria-live="polite">
                  {message.length}/{MAX_MESSAGE}
                </span>
              </div>
            </FieldControl>
          </Field>

          <Field>
            <FieldLabel>Window Start (GMT)</FieldLabel>
            <FieldControl>
              <div className="popup-centred-pair">
                <DateSelector value={start} onChange={setStart} placeholder="Pick a date" />
                <TimeSelector placeholder="Pick a time" />
              </div>
            </FieldControl>
          </Field>

          <Field>
            <FieldLabel>Window End (GMT)</FieldLabel>
            <FieldControl>
              <div className="popup-centred-pair">
                <DateSelector value={end} onChange={setEnd} min={start ?? undefined} placeholder="Pick a date" />
                <TimeSelector placeholder="Pick a time" />
              </div>
            </FieldControl>
          </Field>
        </div>
      </Modal>
    </>
  );
}
