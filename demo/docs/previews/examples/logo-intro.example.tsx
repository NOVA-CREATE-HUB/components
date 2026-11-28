import { useState } from "react";
import { Button, LogoIntro } from "@nova-create-hub/components";

export function LogoIntroExample() {
  // Remounting the seal replays the construction.
  const [run, setRun] = useState(0);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      <LogoIntro key={run} size={160} label="Opening the portal" showLabel />
      <Button variant="outline" size="sm" onClick={() => setRun((current) => current + 1)}>
        Replay
      </Button>
    </div>
  );
}
