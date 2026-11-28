import { createRef } from "react";
import { useForm } from "react-hook-form";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { requiredElement } from "../../test/required-element";
import { DateSelector } from "./DateSelector";

describe("DateSelector", () => {
  it("renders a trigger button", () => {
    render(<DateSelector />);
    const trigger = screen.getByRole("button", { name: /select date/i });
    expect(trigger).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<DateSelector ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("applies aria-invalid when invalid", () => {
    render(<DateSelector invalid />);
    const trigger = screen.getByRole("button", { name: /select date/i });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
  });

  it("disables the trigger", () => {
    render(<DateSelector disabled />);
    const trigger = screen.getByRole("button", { name: /select date/i });
    expect(trigger).toBeDisabled();
  });

  it("merges className", () => {
    const { container } = render(<DateSelector className="custom" />);
    const root = container.firstElementChild;
    expect(root).toHaveClass("custom");
    expect(root).toHaveClass("nova-date-selector");
  });

  it("shows placeholder when no date is selected", () => {
    render(<DateSelector placeholder="Pick a day" />);
    expect(screen.getByText("Pick a day")).toBeInTheDocument();
  });

  it("shows selected date in the trigger", () => {
    const date = new Date(2026, 5, 15); // June 15, 2026
    render(<DateSelector value={date} />);
    expect(screen.getByText("15 Jun 2026")).toBeInTheDocument();
  });

  it("writes the date as day, short month, year by default", () => {
    render(<DateSelector value={new Date(2026, 10, 30)} />);
    expect(screen.getByRole("button")).toHaveTextContent("30 Nov 2026");
  });

  it("restores the pre-2.8 field text with locale en-US", () => {
    render(<DateSelector value={new Date(2026, 10, 30)} locale="en-US" />);
    expect(screen.getByRole("button")).toHaveTextContent("Nov 30, 2026");
  });

  it("scrolls the calendar and keeps Apply and Cancel in view", async () => {
    const user = userEvent.setup();
    render(<DateSelector />);

    await user.click(screen.getByRole("button"));
    const popover = requiredElement(document.querySelector<HTMLElement>(".nova-date-selector__calendar"));
    const calendar = requiredElement(popover.querySelector<HTMLElement>(":scope > .nova-calendar-display"));
    const footer = requiredElement(popover.querySelector<HTMLElement>(".nova-date-selector__footer"));

    expect(getComputedStyle(popover).display).toBe("flex");
    expect(getComputedStyle(calendar).overflowY).toBe("auto");
    expect(getComputedStyle(calendar).minHeight).toBe("0px");
    expect(getComputedStyle(footer).flexShrink).toBe("0");
  });

  it("opens calendar on trigger click", async () => {
    const user = userEvent.setup();
    render(<DateSelector />);

    const trigger = screen.getByRole("button", { name: /select date/i });
    await user.click(trigger);

    // Calendar should be visible
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("calls onChange when a day is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<DateSelector confirm={false} onChange={onChange} />);

    const trigger = screen.getByRole("button", { name: /select date/i });
    await user.click(trigger);

    // Click the first available current-month day
    const days = screen.getAllByRole("gridcell");

    const enabledDay = days.find(
      (d) => !d.hasAttribute("disabled"),
    );

    expect(enabledDay).toBeDefined();

    await user.click(enabledDay!);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.any(Date));
  });

  it("closes calendar after date selection when confirm is off", async () => {
    const user = userEvent.setup();
    render(<DateSelector confirm={false} />);

    const trigger = screen.getByRole("button", { name: /select date/i });
    await user.click(trigger);
    expect(screen.getByRole("grid")).toBeInTheDocument();

    const days = screen.getAllByRole("gridcell");
    const enabledDay = days.find((d) => !d.hasAttribute("disabled"));
    await user.click(enabledDay!);

    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("does not open when disabled", async () => {
    const user = userEvent.setup();
    render(<DateSelector disabled />);

    const trigger = screen.getByRole("button", { name: /select date/i });
    await user.click(trigger);

    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("navigates months with prev/next buttons", async () => {
    const user = userEvent.setup();
    render(<DateSelector />);

    await user.click(screen.getByRole("button", { name: /select date/i }));

    const month = () => screen.getByRole("combobox", { name: /select month/i }).textContent;
    const before = month();

    await user.click(screen.getByRole("button", { name: /next month/i }));
    expect(month()).not.toBe(before);

    await user.click(screen.getByRole("button", { name: /previous month/i }));
    expect(month()).toBe(before);
  });

  // Uncontrolled mode
  it("supports uncontrolled mode with defaultValue", () => {
    const date = new Date(2026, 5, 15);
    render(<DateSelector defaultValue={date} />);
    expect(screen.getByText("15 Jun 2026")).toBeInTheDocument();
  });

  it("updates display when selecting in uncontrolled mode", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateSelector confirm={false} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));

    const days = screen.getAllByRole("gridcell");
    const enabledDay = days.find((d) => !d.hasAttribute("disabled"));
    await user.click(enabledDay!);

    expect(onChange).toHaveBeenCalledWith(expect.any(Date));
    // Trigger should now show the selected date
    expect(screen.queryByText(/select date/i)).not.toBeInTheDocument();
  });

  // RHF integration
  it("works with react-hook-form controlled", async () => {
    const user = userEvent.setup();

    function Form() {
      const form = useForm<{ date: Date | null }>({
        defaultValues: { date: new Date(2026, 5, 1) },
      });

      return (
        <form onSubmit={form.handleSubmit(() => {})}>
          <DateSelector
            confirm={false}
            value={form.watch("date") ?? undefined}
            onChange={(d) => form.setValue("date", d)}
          />
          <span data-testid="value">
            {form.watch("date")?.toISOString() ?? "null"}
          </span>
        </form>
      );
    }

    render(<Form />);
    expect(screen.getByTestId("value")).not.toHaveTextContent("null");

    // Open and pick a different date
    await user.click(screen.getByRole("button"));
    const days = screen.getAllByRole("gridcell");
    const enabledDay = days.find((d) => !d.hasAttribute("disabled"));
    await user.click(enabledDay!);

    expect(screen.getByTestId("value")).not.toHaveTextContent("null");
  });

  // ── Confirm: Cancel and Apply ──

  it("only commits on Apply", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateSelector onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    const day = screen.getAllByRole("gridcell").find((d) => !d.hasAttribute("disabled"));
    await user.click(day!);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("grid")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.any(Date));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("keeps Apply off until a day is chosen", async () => {
    const user = userEvent.setup();
    render(<DateSelector />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("drops the pending day on Cancel", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateSelector onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    const day = screen.getAllByRole("gridcell").find((d) => !d.hasAttribute("disabled"));
    await user.click(day!);
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText(/select date/i)).toBeInTheDocument();
  });

  it("has no footer when confirm is off", async () => {
    const user = userEvent.setup();
    render(<DateSelector confirm={false} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
  });

  it("takes custom footer labels", async () => {
    const user = userEvent.setup();
    render(<DateSelector cancelLabel="Close" applyLabel="Choose" />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose" })).toBeInTheDocument();
  });

  // ── Header: month and year dropdowns ──

  it("jumps to a month and a year from the header dropdowns", async () => {
    const user = userEvent.setup();
    render(<DateSelector defaultValue={new Date(2026, 5, 15)} />);

    await user.click(screen.getByRole("button", { name: "15 Jun 2026" }));

    await user.click(screen.getByRole("combobox", { name: /select month/i }));
    await user.click(await screen.findByRole("option", { name: "December" }));
    expect(screen.getByRole("combobox", { name: /select month/i })).toHaveTextContent("December");

    await user.click(screen.getByRole("combobox", { name: /select year/i }));
    await user.click(await screen.findByRole("option", { name: "2024" }));
    expect(screen.getByRole("combobox", { name: /select year/i })).toHaveTextContent("2024");
  });

  it("limits the year dropdown to minYear and maxYear", async () => {
    const user = userEvent.setup();
    render(<DateSelector minYear={2000} maxYear={2030} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    await user.click(screen.getByRole("combobox", { name: /select year/i }));

    expect(await screen.findByRole("option", { name: "2000" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "1999" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "2031" })).not.toBeInTheDocument();
  });

  it("disables days outside min and max", async () => {
    const user = userEvent.setup();
    const now = new Date();
    render(<DateSelector min={new Date(now.getFullYear(), now.getMonth(), 15)} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    const disabled = screen.getAllByRole("gridcell").filter((d) => d.hasAttribute("disabled"));
    expect(disabled.length).toBeGreaterThan(0);
  });

  it("returns to the selected month when the popover reopens", async () => {
    const user = userEvent.setup();
    render(<DateSelector defaultValue={new Date(2026, 5, 15)} />);

    const trigger = screen.getByRole("button", { name: "15 Jun 2026" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: /next month/i }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await user.click(trigger);
    expect(screen.getByRole("combobox", { name: /select month/i })).toHaveTextContent("June");
  });
});

describe("DateSelector accessible name", () => {
  const picked = new Date(2026, 9, 12);

  it("joins aria-label with the picked date", () => {
    render(<DateSelector aria-label="Submitted from" value={picked} />);
    expect(screen.getByRole("button", { name: "Submitted from: 12 Oct 2026" })).toBeInTheDocument();
  });

  it("uses aria-label alone before a date is picked", () => {
    render(<DateSelector aria-label="Submitted from" />);
    expect(screen.getByRole("button", { name: "Submitted from" })).toBeInTheDocument();
  });

  it("joins aria-labelledby with the trigger's text", () => {
    render(
      <>
        <span id="from-label">Submitted from</span>
        <DateSelector aria-labelledby="from-label" value={picked} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Submitted from 12 Oct 2026" })).toBeInTheDocument();
  });

  it("names the trigger after the date it is given once picked", async () => {
    const user = userEvent.setup();
    render(<DateSelector aria-label="Submitted from" confirm={false} defaultValue={picked} />);
    await user.click(screen.getByRole("button", { name: "Submitted from: 12 Oct 2026" }));
    const day15 = screen.getAllByRole("gridcell").find((cell) => cell.textContent === "15");
    await user.click(day15!);
    expect(screen.getByRole("button", { name: /^Submitted from: 15 Oct 2026$/ })).toBeInTheDocument();
  });

  it("puts id, name and aria-describedby on the trigger", () => {
    render(
      <>
        <span id="from-hint">Inclusive</span>
        <DateSelector id="from" name="from" aria-describedby="from-hint" />
      </>,
    );
    const trigger = screen.getByRole("button", { name: /select date/i });
    expect(trigger).toHaveAttribute("id", "from");
    expect(trigger).toHaveAttribute("data-name", "from");
    expect(trigger).toHaveAccessibleDescription("Inclusive");
  });

  it("keeps the visible text as the name when no label is given", () => {
    render(<DateSelector value={picked} />);
    expect(screen.getByRole("button", { name: "12 Oct 2026" })).not.toHaveAttribute("aria-label");
  });
});
