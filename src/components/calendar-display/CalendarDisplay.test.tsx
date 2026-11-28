import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CalendarDisplayView } from "../../types/calendar-display";
import { CalendarDisplay } from "./CalendarDisplay";

const JUNE: CalendarDisplayView = { year: 2026, month: 5 };

function Harness(props: Partial<React.ComponentProps<typeof CalendarDisplay>>) {
  const [view, setView] = useState(JUNE);

  return <CalendarDisplay view={view} onViewChange={setView} today={new Date(2026, 5, 10)} {...props} />;
}

describe("CalendarDisplay", () => {
  it("shows the month and year in dropdowns", () => {
    render(<Harness />);

    expect(screen.getByRole("combobox", { name: /select month/i })).toHaveTextContent("June");
    expect(screen.getByRole("combobox", { name: /select year/i })).toHaveTextContent("2026");
  });

  it("lays the month out Monday first in whole weeks", () => {
    render(<Harness />);

    const heads = screen.getAllByRole("columnheader");
    expect(heads.map((h) => h.getAttribute("aria-label"))).toEqual([
      "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
    ]);
    expect(screen.getAllByRole("gridcell").length % 7).toBe(0);
  });

  it("presses only days in the month", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);

    await user.click(screen.getByRole("gridcell", { name: /^\w+, 15 June 2026$/ }));
    expect(onSelect).toHaveBeenCalledWith(new Date(2026, 5, 15));

    const outside = screen.getAllByRole("gridcell").find((d) => d.className.includes("--outside"));
    expect(outside).toBeDisabled();
  });

  it("marks today and the chosen day", () => {
    render(<Harness selected={new Date(2026, 5, 20)} />);

    expect(screen.getByRole("gridcell", { name: /^\w+, 10 June 2026$/ })).toHaveAttribute("aria-current", "date");
    expect(screen.getByRole("gridcell", { name: /^\w+, 20 June 2026$/ })).toHaveAttribute("aria-selected", "true");
  });

  it("joins the days of a range and marks both ends", () => {
    render(<Harness range={{ start: new Date(2026, 5, 9), end: new Date(2026, 5, 12) }} />);

    const cell = (day: number) => screen.getByRole("gridcell", { name: new RegExp(`^\\w+, ${day} June 2026$`) });
    expect(cell(9)).toHaveAttribute("aria-selected", "true");
    expect(cell(12)).toHaveAttribute("aria-selected", "true");
    expect(cell(10)).toHaveClass("nova-calendar-display__day--in-range");
    expect(cell(11)).toHaveClass("nova-calendar-display__day--joined-left", "nova-calendar-display__day--joined-right");
  });

  it("steps months with the arrows and rolls the year", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    for (let i = 0; i < 7; i++) await user.click(screen.getByRole("button", { name: /next month/i }));
    expect(screen.getByRole("combobox", { name: /select month/i })).toHaveTextContent("January");
    expect(screen.getByRole("combobox", { name: /select year/i })).toHaveTextContent("2027");
  });

  it("drops an arrow when told to, and keeps the other", () => {
    render(<Harness showNext={false} />);

    expect(screen.getByRole("button", { name: /previous month/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /next month/i })).not.toBeInTheDocument();
  });

  it("changes month and year from the dropdowns", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("combobox", { name: /select month/i }));
    await user.click(await screen.findByRole("option", { name: "March" }));
    expect(screen.getByRole("combobox", { name: /select month/i })).toHaveTextContent("March");
    expect(within(screen.getByRole("grid")).getByRole("gridcell", { name: /^\w+, 15 March 2026$/ })).toBeInTheDocument();
  });

  it("stops at the first and last year", () => {
    render(<Harness view={{ year: 2000, month: 0 }} minYear={2000} />);

    expect(screen.getByRole("button", { name: /previous month/i })).toBeDisabled();
  });

  it("blocks days outside min and max", () => {
    render(<Harness min={new Date(2026, 5, 10)} max={new Date(2026, 5, 20)} />);

    expect(screen.getByRole("gridcell", { name: /^\w+, 9 June 2026$/ })).toBeDisabled();
    expect(screen.getByRole("gridcell", { name: /^\w+, 10 June 2026$/ })).toBeEnabled();
    expect(screen.getByRole("gridcell", { name: /^\w+, 21 June 2026$/ })).toBeDisabled();
  });
});
