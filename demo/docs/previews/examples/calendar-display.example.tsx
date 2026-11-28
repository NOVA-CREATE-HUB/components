import { useState } from "react";
import { CalendarDisplay, type CalendarDisplayView } from "@nova-create-hub/components";

export function CalendarDisplayExample() {
  const [view, setView] = useState<CalendarDisplayView>({ year: 2026, month: 7 });
  const [picked, setPicked] = useState<Date | null>(new Date(2026, 7, 11));

  return (
    <div style={{ width: 368, border: "1px solid var(--nova-border)", borderRadius: 16 }}>
      <CalendarDisplay
        view={view}
        onViewChange={setView}
        selected={picked}
        onSelect={setPicked}
        today={new Date(2026, 7, 6)}
      />
    </div>
  );
}
