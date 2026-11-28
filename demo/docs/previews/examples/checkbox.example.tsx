import { useState } from "react";
import { Checkbox } from "@nova-create-hub/components";

export function CheckboxExample() {
  const [terms, setTerms] = useState(false);
  const [updates, setUpdates] = useState(true);
  const [email, setEmail] = useState(true);
  const [sms, setSms] = useState(false);

  // Some of the channels chosen: the group box is mixed and draws a dash.
  const channels = email && sms ? true : email || sms ? "indeterminate" : false;

  const setChannels = (checked: boolean) => {
    setEmail(checked);
    setSms(checked);
  };

  return (
    <>
      <Checkbox
        label="Accept terms and conditions"
        checked={terms}
        onCheckedChange={setTerms}
      />
      <Checkbox
        label="Send me product updates"
        checked={updates}
        onCheckedChange={setUpdates}
      />
      <Checkbox label="All channels" checked={channels} onCheckedChange={setChannels} />
      <Checkbox label="Email" checked={email} onCheckedChange={setEmail} />
      <Checkbox label="SMS" checked={sms} onCheckedChange={setSms} />
      <Checkbox label="Disabled option" disabled />
    </>
  );
}
