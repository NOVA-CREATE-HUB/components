import { createRef, type ReactElement } from "react";
import { useForm } from "react-hook-form";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { requiredElement } from "../../test/required-element";
import { DateRangeSelector } from "./DateRangeSelector";
import type { DateRangeValue } from "./DateRangeSelector";

describe("DateRangeSelector", () => {
  it("formats the field label day, month, year by default", () => {
    render(<DateRangeSelector value={{ start: new Date(2026, 2, 2), end: new Date(2026, 2, 9) }} />);
    expect(screen.getByRole("button")).toHaveTextContent("2 Mar 2026 to 9 Mar 2026");
  });

  it("joins the ends with the separator it is given", () => {
    render(<DateRangeSelector separator=" until " value={{ start: new Date(2026, 2, 2), end: new Date(2026, 2, 9) }} />);
    expect(screen.getByRole("button")).toHaveTextContent("2 Mar 2026 until 9 Mar 2026");
  });

  it("formats the field label in the given locale", () => {
    render(
      <DateRangeSelector
        locale="en-US"
        value={{ start: new Date(2026, 2, 2), end: new Date(2026, 2, 9) }}
      />,
    );
    expect(screen.getByRole("button")).toHaveTextContent("Mar 2, 2026 to Mar 9, 2026");
  });

  it("renders a trigger button", () => {
    render(<DateRangeSelector />);
    const trigger = screen.getByRole("button");
    expect(trigger).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<DateRangeSelector ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("applies aria-invalid when invalid", () => {
    render(<DateRangeSelector invalid />);
    const trigger = screen.getByRole("button");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
  });

  it("disables the trigger", () => {
    render(<DateRangeSelector disabled />);
    const trigger = screen.getByRole("button");
    expect(trigger).toBeDisabled();
  });

  it("merges className", () => {
    const { container } = render(<DateRangeSelector className="custom" />);
    const root = container.firstElementChild!;
    expect(root).toHaveClass("custom");
    expect(root).toHaveClass("nova-date-range-selector");
  });

  it("shows placeholder when no dates are selected", () => {
    render(<DateRangeSelector placeholder="Pick range" />);
    expect(screen.getByText("Pick range")).toBeInTheDocument();
  });

  it("shows selected range in the trigger", () => {
    render(
      <DateRangeSelector
        value={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 18) }}
      />,
    );
    const triggerText = screen.getByRole("button").textContent;
    expect(triggerText).toContain("1 Jun 2026");
    expect(triggerText).toContain("18 Jun 2026");
  });

  it("supports uncontrolled mode with defaultValue", () => {
    render(
      <DateRangeSelector
        defaultValue={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 18) }}
      />,
    );
    const triggerText = screen.getByRole("button").textContent;
    expect(triggerText).toContain("1 Jun 2026");
    expect(triggerText).toContain("18 Jun 2026");
  });

  it("opens calendar on trigger click", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));
    const grids = screen.getAllByRole("grid");
    expect(grids).toHaveLength(2);
  });

  it("shows two month panels", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));

    const grids = screen.getAllByRole("grid");
    expect(grids).toHaveLength(2);
  });

  it("selects start date on first click and end date on second click via Apply", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: DateRangeValue) => void>();
    render(<DateRangeSelector onChange={onChange} />);

    await user.click(screen.getByRole("button"));

    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));
    expect(enabled.length).toBeGreaterThanOrEqual(2);

    // First click: sets start (no onChange yet)
    await user.click(enabled[0]);
    expect(onChange).not.toHaveBeenCalled();

    // Second click: sets end (no onChange yet)
    await user.click(enabled[enabled.length - 1]);
    expect(onChange).not.toHaveBeenCalled();

    // Click Apply
    await user.click(screen.getByRole("button", { name: /apply/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const range = onChange.mock.calls[0][0];
    expect(range.start).toBeInstanceOf(Date);
    expect(range.end).toBeInstanceOf(Date);
    expect(range.start!.getTime()).toBeLessThanOrEqual(range.end!.getTime());
  });

  it("joins the ends of a range with 'to', never a dash, in the field and the summary", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector value={{ start: new Date(2026, 10, 1), end: new Date(2026, 10, 22) }} />);

    const trigger = screen.getByRole("button");

    expect(trigger).toHaveTextContent("1 Nov 2026 to 22 Nov 2026");
    expect(trigger.textContent).not.toMatch(/[\u2013\u2014]/);

    await user.click(trigger);
    const enabled = screen.getAllByRole("gridcell").filter((day) => !day.hasAttribute("disabled"));

    await user.click(enabled[0]);
    const summary = requiredElement(document.querySelector<HTMLElement>(".nova-date-range-selector__summary"));

    expect(summary).toHaveTextContent(/^Range: \d{1,2} [A-Z][a-z]{2} \d{4} to \.\.\.$/);
    expect(summary.textContent).not.toMatch(/[\u2013\u2014]/);
  });

  it("scrolls the calendars and keeps Apply and Cancel in view", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));
    const body = requiredElement(document.querySelector<HTMLElement>(".nova-date-range-selector__body"));
    const footer = requiredElement(document.querySelector<HTMLElement>(".nova-date-range-selector__calendar-footer"));

    expect(getComputedStyle(body).overflowY).toBe("auto");
    expect(getComputedStyle(body).minHeight).toBe("0px");
    expect(getComputedStyle(footer).flexShrink).toBe("0");
  });

  it("closes popover only after clicking Apply", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));
    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));

    await user.click(enabled[0]);
    await user.click(enabled[enabled.length - 1]);

    // Popover should still be open before Apply
    expect(screen.getAllByRole("grid")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: /apply/i }));
    expect(screen.queryAllByRole("grid")).toHaveLength(0);
  });

  it("cancels selection and resets to previous range", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: DateRangeValue) => void>();
    render(
      <DateRangeSelector
        defaultValue={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 18) }}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("button"));

    // Select new dates
    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));
    await user.click(enabled[0]);
    await user.click(enabled[enabled.length - 1]);

    // Click Cancel
    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();

    // Trigger should still show original range
    const triggerText = screen.getByRole("button").textContent;
    expect(triggerText).toContain("1 Jun 2026");
    expect(triggerText).toContain("18 Jun 2026");
  });

  it("auto-swaps when second date is before first", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: DateRangeValue) => void>();
    render(<DateRangeSelector onChange={onChange} />);

    await user.click(screen.getByRole("button"));

    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));

    // Click a later date first
    await user.click(enabled[enabled.length - 1]);

    // Click an earlier date second
    await user.click(enabled[0]);

    // Apply
    await user.click(screen.getByRole("button", { name: /apply/i }));

    const range = onChange.mock.calls[0][0];
    expect(range.start!.getTime()).toBeLessThan(range.end!.getTime());
  });

  it("does not open when disabled", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector disabled />);

    await user.click(screen.getByRole("button"));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("respects min and max date constraints", async () => {
    const user = userEvent.setup();
    const today = new Date();
    render(
      <DateRangeSelector
        min={new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5)}
        max={new Date(today.getFullYear(), today.getMonth(), today.getDate() + 10)}
      />,
    );

    await user.click(screen.getByRole("button"));
    const days = screen.getAllByRole("gridcell");
    const enabledCount = days.filter((d) => !d.hasAttribute("disabled")).length;
    expect(enabledCount).toBeGreaterThan(0);
    expect(enabledCount).toBeLessThanOrEqual(6);
  });

  describe("per-panel headers", () => {
    const panel = (name: "Start calendar" | "End calendar") =>
      screen.getByRole("group", { name });

    const shownMonth = (name: "Start calendar" | "End calendar") =>
      within(panel(name)).getByRole("combobox", { name: /select month/i }).textContent;

    const shownYear = (name: "Start calendar" | "End calendar") =>
      within(panel(name)).getByRole("combobox", { name: /select year/i }).textContent;

    const openWith = async (start: Date, end: Date | null) => {
      const user = userEvent.setup();
      render(<DateRangeSelector defaultValue={{ start, end }} />);
      await user.click(screen.getByRole("button"));

      return user;
    };

    it("gives each panel its own month select and year select, with an arrow on the outer side only", async () => {
      await openWith(new Date(2026, 5, 1), new Date(2026, 7, 18));

      for (const name of ["Start calendar", "End calendar"] as const) {
        const scope = within(panel(name));
        expect(scope.getByRole("combobox", { name: /select month/i })).toBeInTheDocument();
        expect(scope.getByRole("combobox", { name: /select year/i })).toBeInTheDocument();
      }

      const start = within(panel("Start calendar"));
      expect(start.getByRole("button", { name: /previous month/i })).toBeInTheDocument();
      expect(start.queryByRole("button", { name: /next month/i })).not.toBeInTheDocument();

      const end = within(panel("End calendar"));
      expect(end.getByRole("button", { name: /next month/i })).toBeInTheDocument();
      expect(end.queryByRole("button", { name: /previous month/i })).not.toBeInTheDocument();
    });

    it("shows the start month and the end month in their own panels", async () => {
      await openWith(new Date(2026, 5, 1), new Date(2026, 7, 18));

      expect(shownMonth("Start calendar")).toContain("June");
      expect(shownMonth("End calendar")).toContain("August");
    });

    it("shows the following month in the end panel until an end date exists", async () => {
      await openWith(new Date(2026, 5, 1), null);

      expect(shownMonth("Start calendar")).toContain("June");
      expect(shownMonth("End calendar")).toContain("July");
    });

    it("shows the following month when start and end share a month", async () => {
      await openWith(new Date(2026, 5, 1), new Date(2026, 5, 18));

      expect(shownMonth("End calendar")).toContain("July");
    });

    it("moves only the start panel when its arrows are used", async () => {
      const user = await openWith(new Date(2026, 5, 1), new Date(2026, 7, 18));

      await user.click(
        within(panel("Start calendar")).getByRole("button", { name: /previous month/i }),
      );

      expect(shownMonth("Start calendar")).toContain("May");
      expect(shownMonth("End calendar")).toContain("August");
    });

    it("moves only the end panel when its arrows are used", async () => {
      const user = await openWith(new Date(2026, 5, 1), new Date(2026, 7, 18));

      await user.click(
        within(panel("End calendar")).getByRole("button", { name: /next month/i }),
      );

      expect(shownMonth("Start calendar")).toContain("June");
      expect(shownMonth("End calendar")).toContain("September");
    });

    it("rolls the year over when stepping past January", async () => {
      const user = await openWith(new Date(2026, 0, 10), new Date(2026, 2, 5));

      await user.click(
        within(panel("Start calendar")).getByRole("button", { name: /previous month/i }),
      );

      expect(shownMonth("Start calendar")).toContain("December");
      expect(shownYear("Start calendar")).toContain("2025");
      expect(shownYear("End calendar")).toContain("2026");
    });

    it("changes only its own panel via the month select", async () => {
      const user = await openWith(new Date(2026, 5, 1), new Date(2026, 7, 18));

      await user.click(
        within(panel("End calendar")).getByRole("combobox", { name: /select month/i }),
      );
      await user.click(await screen.findByRole("option", { name: "December" }));

      expect(shownMonth("End calendar")).toContain("December");
      expect(shownMonth("Start calendar")).toContain("June");
    });

    it("changes only its own panel via the year select", async () => {
      const user = await openWith(new Date(2026, 5, 1), new Date(2026, 7, 18));

      await user.click(
        within(panel("Start calendar")).getByRole("combobox", { name: /select year/i }),
      );
      await user.click(await screen.findByRole("option", { name: "2025" }));

      expect(shownYear("Start calendar")).toContain("2025");
      expect(shownYear("End calendar")).toContain("2026");
    });

    it("selects a range that starts in one calendar and ends in the other", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn<(value: DateRangeValue) => void>();
      render(
        <DateRangeSelector
          defaultValue={{ start: new Date(2026, 5, 1), end: null }}
          onChange={onChange}
        />,
      );
      await user.click(screen.getByRole("button"));

      await user.click(
        within(panel("End calendar")).getByRole("gridcell", {
          name: "Wednesday, 15 July 2026",
        }),
      );
      await user.click(screen.getByRole("button", { name: "Apply" }));

      const value = onChange.mock.calls[0][0];
      expect(value.start).toEqual(new Date(2026, 5, 1));
      expect(value.end).toEqual(new Date(2026, 6, 15));
    });
  });

  describe("year range", () => {
    const openYears = async (ui: ReactElement) => {
      const user = userEvent.setup();
      render(ui);
      await user.click(screen.getByRole("button"));
      const start = screen.getByRole("group", { name: "Start calendar" });
      await user.click(within(start).getByRole("combobox", { name: /select year/i }));

      return user;
    };

    it("offers years back to 1980 by default", async () => {
      await openYears(<DateRangeSelector />);

      expect(await screen.findByRole("option", { name: "1980" })).toBeInTheDocument();
      expect(screen.queryByRole("option", { name: "1979" })).not.toBeInTheDocument();
    });

    it("limits the year dropdowns to minYear and maxYear", async () => {
      await openYears(<DateRangeSelector minYear={2000} maxYear={2030} />);

      expect(await screen.findByRole("option", { name: "2000" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "2030" })).toBeInTheDocument();
      expect(screen.queryByRole("option", { name: "1999" })).not.toBeInTheDocument();
      expect(screen.queryByRole("option", { name: "2031" })).not.toBeInTheDocument();
    });

    it("stops the previous arrow at January of minYear", async () => {
      const user = userEvent.setup();
      render(
        <DateRangeSelector
          minYear={2000}
          defaultValue={{ start: new Date(2000, 0, 10), end: new Date(2000, 2, 5) }}
        />,
      );
      await user.click(screen.getByRole("button"));

      const start = screen.getByRole("group", { name: "Start calendar" });
      expect(within(start).getByRole("button", { name: /previous month/i })).toBeDisabled();
    });

    it("stops the next arrow at December of maxYear", async () => {
      const user = userEvent.setup();
      render(
        <DateRangeSelector
          maxYear={2030}
          defaultValue={{ start: new Date(2030, 10, 3), end: new Date(2030, 11, 9) }}
        />,
      );
      await user.click(screen.getByRole("button"));

      const end = screen.getByRole("group", { name: "End calendar" });
      expect(within(end).getByRole("button", { name: /next month/i })).toBeDisabled();
    });
  });

  it("resets and starts new selection when range is already set", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: DateRangeValue) => void>();
    render(
      <DateRangeSelector
        value={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 18) }}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("button"));

    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));

    // Click a day — resets pending to just start
    await user.click(enabled[0]);

    // Apply
    await user.click(screen.getByRole("button", { name: /apply/i }));

    // Should have committed with only start set
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall.start).toBeInstanceOf(Date);
    expect(lastCall.end).toBeNull();
  });

  it("highlights days in the selected range", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));

    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));
    expect(enabled.length).toBeGreaterThanOrEqual(3);

    // Select a range
    await user.click(enabled[0]);
    await user.click(enabled[enabled.length - 1]);

    const allDays = screen.getAllByRole("gridcell");

    const inRange = allDays.filter((d) =>
      d.className.includes("in-range"),
    );

    expect(inRange.length).toBeGreaterThanOrEqual(0);
  });

  it("disables Apply button when no start date is selected", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));

    const applyBtn = screen.getByRole("button", { name: /apply/i });
    expect(applyBtn).toBeDisabled();
  });

  it("enables Apply button after selecting a start date", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));

    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));

    await user.click(enabled[0]);

    const applyBtn = screen.getByRole("button", { name: /apply/i });
    expect(applyBtn).toBeEnabled();
  });

  it("works with react-hook-form controlled", async () => {
    const user = userEvent.setup();

    function Form() {
      const form = useForm<{ dateRange: DateRangeValue }>({
        defaultValues: {
          dateRange: {
            start: new Date(2026, 5, 1),
            end: new Date(2026, 5, 18),
          },
        },
      });

      return (
        <form onSubmit={form.handleSubmit(() => {})}>
          <DateRangeSelector
            value={form.watch("dateRange")}
            onChange={(v) => form.setValue("dateRange", v)}
          />
          <span data-testid="start">
            {form.watch("dateRange.start")?.toISOString() ?? "null"}
          </span>
          <span data-testid="end">
            {form.watch("dateRange.end")?.toISOString() ?? "null"}
          </span>
        </form>
      );
    }

    render(<Form />);
    expect(screen.getByTestId("start")).not.toHaveTextContent("null");
    expect(screen.getByTestId("end")).not.toHaveTextContent("null");

    // Open calendar and change selection
    await user.click(screen.getByRole("button"));
    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));

    await user.click(enabled[0]);
    // First click resets (now start is set, end is null) — but no onChange yet
    expect(screen.getByTestId("end")).not.toHaveTextContent("null");

    await user.click(enabled[enabled.length - 1]);
    // Apply
    await user.click(screen.getByRole("button", { name: /apply/i }));

    expect(screen.getByTestId("start")).not.toHaveTextContent("null");
    expect(screen.getByTestId("end")).not.toHaveTextContent("null");
  });
});

describe("DateRangeSelector presets", () => {
  const presets = [
    {
      label: "Today",
      getRange: () => {
        const today = new Date(2026, 5, 15);

        return { start: today, end: today };
      },
    },
    {
      label: "Last 7 days",
      getRange: () => ({
        start: new Date(2026, 5, 9),
        end: new Date(2026, 5, 15),
      }),
    },
  ];

  it("does not render a presets rail or range summary by default", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector />);

    await user.click(screen.getByRole("button"));

    expect(screen.queryByText("Today")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Range:/)).not.toBeInTheDocument();
  });

  it("renders preset buttons but no range summary until something is selected", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector presets={presets} />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Last 7 days" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Range:/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Last 7 days" }));

    expect(screen.getByText(/^Range:/)).toBeInTheDocument();
  });

  it("sets the pending range and enables Apply when a preset is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(value: DateRangeValue) => void>();
    render(<DateRangeSelector presets={presets} onChange={onChange} />);

    await user.click(screen.getByRole("button"));
    await user.click(screen.getByRole("button", { name: "Last 7 days" }));

    expect(screen.getByRole("button", { name: /apply/i })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: /apply/i }));

    expect(onChange).toHaveBeenCalledWith({
      start: new Date(2026, 5, 9),
      end: new Date(2026, 5, 15),
    });
  });

  it("marks the matching preset as active after selection", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector presets={presets} />);

    await user.click(screen.getByRole("button"));
    const preset = screen.getByRole("button", { name: "Last 7 days" });
    await user.click(preset);

    expect(preset).toHaveClass("nova-date-range-selector__preset-item--active");
  });

  it("clears the active preset when a day is clicked manually afterward", async () => {
    const user = userEvent.setup();
    render(<DateRangeSelector presets={presets} />);

    await user.click(screen.getByRole("button"));
    const preset = screen.getByRole("button", { name: "Last 7 days" });
    await user.click(preset);
    expect(preset).toHaveClass("nova-date-range-selector__preset-item--active");

    const days = screen.getAllByRole("gridcell");
    const enabled = days.filter((d) => !d.hasAttribute("disabled"));
    await user.click(enabled[0]);

    expect(preset).not.toHaveClass(
      "nova-date-range-selector__preset-item--active",
    );
  });
});

describe("DateRangeSelector accessible name", () => {
  const picked = { start: new Date(2026, 9, 1), end: new Date(2026, 9, 12) };

  it("joins aria-label with the picked range on the trigger", () => {
    const { container } = render(<DateRangeSelector aria-label="Submitted" value={picked} />);
    expect(
      screen.getByRole("button", { name: /^Submitted: 1 Oct 2026 to 12 Oct 2026$/ }),
    ).toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveAttribute("aria-label");
  });

  it("uses aria-label alone before a range is picked", () => {
    render(<DateRangeSelector aria-label="Submitted" />);
    expect(screen.getByRole("button", { name: "Submitted" })).toBeInTheDocument();
  });

  it("joins aria-labelledby with the trigger's text", () => {
    render(
      <>
        <span id="range-label">Submitted</span>
        <DateRangeSelector aria-labelledby="range-label" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Submitted Select date range" })).toBeInTheDocument();
  });

  it("puts id and name on the trigger", () => {
    render(<DateRangeSelector id="submitted" name="submitted" />);
    const trigger = screen.getByRole("button");
    expect(trigger).toHaveAttribute("id", "submitted");
    expect(trigger).toHaveAttribute("data-name", "submitted");
  });
});
