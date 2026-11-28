import { useMemo, useState } from "react";
import { Button, CalendarView } from "@nova-create-hub/components";
import type { CalendarViewEvent } from "@nova-create-hub/components";

function isoDay(offset: number): string {
  const base = new Date();
  const date = new Date(base.getFullYear(), base.getMonth(), offset);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

export function CalendarViewExample() {
  const [selected, setSelected] = useState<Date | null>(null);

  // Sample events are placed in the current month so the demo is never empty.
  const events = useMemo<CalendarViewEvent[]>(
    () => [
      { id: "1", title: "Tribunal hearing", start: isoDay(6), time: "09:30", tone: "info" },
      { id: "2", title: "Board meeting", start: isoDay(6), time: "14:00", tone: "success" },
      { id: "3", title: "Filing deadline", start: isoDay(6), tone: "error" },
      { id: "4", title: "Examiner briefing", start: isoDay(12), time: "11:00" },
      { id: "5", title: "Accreditation visit", start: isoDay(15), end: isoDay(17), tone: "warning" },
      { id: "6", title: "Results release", start: isoDay(24), tone: "success" },
    ],
    [],
  );

  return (
    <CalendarView
      events={events}
      selectedDate={selected}
      onSelectDate={setSelected}
      onEventClick={(event) => console.log("Open", event.title)}
      headerActions={<Button variant="primary" size="sm">New event</Button>}
    />
  );
}
