import { createRef } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CalendarViewEvent } from "../../types/calendar-view";
import { CalendarView } from "./CalendarView";
import { buildMonthGrid, dayKey, groupEventsByDay, parseDay } from "./utils";

const OCTOBER = new Date(2026, 9, 1);

const events: CalendarViewEvent[] = [
  { id: "a", title: "Hearing", start: "2026-10-14", time: "09:30", tone: "info" },
  { id: "b", title: "Board meeting", start: "2026-10-14", tone: "success" },
  { id: "c", title: "Filing deadline", start: "2026-10-14", tone: "error" },
  { id: "d", title: "Retreat", start: "2026-10-20", end: "2026-10-22" },
];

function cell(day: string) {
  return document.querySelector<HTMLElement>(`[data-day="${day}"]`)!;
}

describe("calendar-view utils", () => {
  it("builds six full weeks starting on the chosen weekday", () => {
    const monday = buildMonthGrid(OCTOBER, 1);
    expect(monday).toHaveLength(42);
    expect(monday[0].getDay()).toBe(1);
    expect(dayKey(monday[0])).toBe("2026-09-28");

    const sunday = buildMonthGrid(OCTOBER, 0);
    expect(sunday[0].getDay()).toBe(0);
    expect(dayKey(sunday[0])).toBe("2026-09-27");
  });

  it("reads ISO day strings as local dates", () => {
    const parsed = parseDay("2026-10-14");
    expect([parsed.getFullYear(), parsed.getMonth(), parsed.getDate()]).toEqual([2026, 9, 14]);
  });

  it("places a multi-day event on every day it covers", () => {
    const grid = buildMonthGrid(OCTOBER, 1);
    const byDay = groupEventsByDay(events, grid[0], grid[41]);
    expect(byDay.get("2026-10-20")?.map((event) => event.id)).toEqual(["d"]);
    expect(byDay.get("2026-10-21")?.map((event) => event.id)).toEqual(["d"]);
    expect(byDay.get("2026-10-22")?.map((event) => event.id)).toEqual(["d"]);
    expect(byDay.get("2026-10-23")).toBeUndefined();
  });
});

describe("CalendarView", () => {
  it("renders the month title, weekday headers and 42 days", () => {
    render(<CalendarView defaultMonth={OCTOBER} />);

    expect(screen.getByRole("heading", { name: "October 2026" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(7);
    expect(screen.getAllByRole("gridcell")).toHaveLength(42);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
  });

  it("starts the week on Sunday when asked", () => {
    render(<CalendarView defaultMonth={OCTOBER} weekStartsOn={0} />);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
  });

  it("folds events past the limit into a +N more list", async () => {
    const user = userEvent.setup();
    render(<CalendarView defaultMonth={OCTOBER} events={events} />);

    const day = within(cell("2026-10-14"));
    expect(day.getByText("Hearing")).toBeInTheDocument();
    expect(day.queryByText("Filing deadline")).toBeNull();

    await user.click(day.getByRole("button", { name: "+2 more" }));
    expect(await screen.findByText("Filing deadline")).toBeInTheDocument();
  });

  it("calls onEventClick without selecting the day", async () => {
    const user = userEvent.setup();
    const onEventClick = vi.fn();
    const onSelectDate = vi.fn();
    render(
      <CalendarView
        defaultMonth={OCTOBER}
        events={events}
        onEventClick={onEventClick}
        onSelectDate={onSelectDate}
      />,
    );

    await user.click(within(cell("2026-10-14")).getByText("Hearing"));
    expect(onEventClick).toHaveBeenCalledWith(events[0]);
    expect(onSelectDate).not.toHaveBeenCalled();
  });

  it("selects a day and marks it", async () => {
    const user = userEvent.setup();
    const onSelectDate = vi.fn();
    render(<CalendarView defaultMonth={OCTOBER} onSelectDate={onSelectDate} />);

    await user.click(
      within(cell("2026-10-09")).getByRole("button", { name: /9 October 2026/ }),
    );
    expect(cell("2026-10-09")).toHaveAttribute("aria-selected", "true");
    expect(onSelectDate).toHaveBeenCalledTimes(1);
  });

  it("pages months and reports the first day", async () => {
    const user = userEvent.setup();
    const onMonthChange = vi.fn<(date: Date) => void>();
    render(<CalendarView defaultMonth={OCTOBER} onMonthChange={onMonthChange} />);

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("heading", { name: "November 2026" })).toBeInTheDocument();
    expect(dayKey(onMonthChange.mock.calls[0][0])).toBe("2026-11-01");

    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("heading", { name: "October 2026" })).toBeInTheDocument();
  });

  it("jumps to a month and a year from the dropdowns", async () => {
    const user = userEvent.setup();
    const onMonthChange = vi.fn<(date: Date) => void>();
    render(<CalendarView defaultMonth={OCTOBER} onMonthChange={onMonthChange} />);

    await user.click(screen.getByRole("combobox", { name: "Month" }));
    await user.click(screen.getByRole("option", { name: "March" }));
    expect(screen.getByRole("heading", { name: "March 2026" })).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Year" }));
    await user.click(screen.getByRole("option", { name: "2030" }));
    expect(screen.getByRole("heading", { name: "March 2030" })).toBeInTheDocument();
    expect(dayKey(onMonthChange.mock.calls[1][0])).toBe("2030-03-01");
  });

  it("keeps the visible year in the year list even outside the range", async () => {
    const user = userEvent.setup();
    render(<CalendarView defaultMonth={new Date(1900, 0, 1)} minYear={2000} maxYear={2001} />);

    await user.click(screen.getByRole("combobox", { name: "Year" }));
    expect(screen.getByRole("option", { name: "1900" })).toBeInTheDocument();
  });

  it("keeps a controlled month until the parent changes it", async () => {
    const user = userEvent.setup();
    render(<CalendarView month={OCTOBER} />);

    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("heading", { name: "October 2026" })).toBeInTheDocument();
  });

  it("moves focus across days with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<CalendarView defaultMonth={OCTOBER} />);

    await user.click(
      within(cell("2026-10-09")).getByRole("button", { name: /9 October 2026/ }),
    );
    await user.keyboard("{ArrowRight}");
    expect(
      within(cell("2026-10-10")).getByRole("button", { name: /10 October 2026/ }),
    ).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(
      within(cell("2026-10-17")).getByRole("button", { name: /17 October 2026/ }),
    ).toHaveFocus();
  });

  it("marks the grid busy while loading and hides events", () => {
    const { container } = render(
      <CalendarView defaultMonth={OCTOBER} events={events} loading />,
    );

    expect(container.querySelector("section")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Hearing")).toBeNull();
  });

  it("forwards ref and merges className", () => {
    const ref = createRef<HTMLElement>();
    render(<CalendarView ref={ref} defaultMonth={OCTOBER} className="custom" />);

    expect(ref.current).toHaveClass("nova-calendar-view", "custom");
  });
});
