import { useRef, useState } from "react";
import { Button, Launchpad, SystemLaunchpadIcon, type LaunchpadApp } from "@nova-create-hub/components";

const sampleApps: LaunchpadApp[] = Array.from({ length: 15 }, (_, index) => ({
  id: `sample-${index + 1}`,
  name: `Sample portal ${index + 1}`,
  icon: <SystemLaunchpadIcon name={`Sample portal ${index + 1}`} />,
}));

export function LaunchpadFullscreenExample() {
  return (
    <Launchpad apps={sampleApps} presentation="expanded" triggerAsChild trigger={<Button style={{ width: "100%" }}>Open launchpad</Button>} />
  );
}

export function LaunchpadDirectEntryExample() {
  const [open, setOpen] = useState(false);
  const accessRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button ref={accessRef} style={{ width: "100%" }} onClick={() => setOpen(true)}>Open launchpad</Button>
      <Launchpad apps={sampleApps} presentation="expanded" hideTrigger open={open} onOpenChange={setOpen} returnFocusRef={accessRef} />
    </>
  );
}
