import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "./Field";
import { DateSelector } from "../date-selector";
import { DateRangeSelector } from "../date-range-selector";
import { TimeSelector } from "../time-selector";
import { Combobox } from "../combobox";

const controls: [string, ReactNode][] = [
  ["End date", <DateSelector />],
  ["End time", <TimeSelector />],
  ["Active dates", <DateRangeSelector />],
  ["Owner", <Combobox aria-label="Owner" options={[]} value={null} onValueChange={vi.fn()} />],
];

describe("Field picker integration", () => {
  it.each(controls)("names and describes %s with its validation error", (label, control) => {
    render(<Field invalid><FieldLabel>{label}</FieldLabel><FieldControl>{control}</FieldControl><FieldDescription>Choose the relevant value.</FieldDescription><FieldError>This value is required.</FieldError></Field>);
    const button = screen.getByRole("button", { name: label });
    expect(screen.getByLabelText(label)).toBe(button);
    expect(button).toHaveAttribute("aria-invalid", "true");
    expect(button).toHaveAccessibleDescription("Choose the relevant value. This value is required.");
  });
});

it("does not repeat the Field id across grouped controls", () => {
  const { container } = render(<Field><FieldLabel>Scheduled at</FieldLabel><FieldControl><div><DateSelector aria-label="Date" /><TimeSelector aria-label="Time" /></div></FieldControl></Field>);
  const ids = Array.from(container.querySelectorAll("[id]"), (node) => node.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(screen.getByLabelText("Scheduled at")).toBe(screen.getByRole("button", { name: "Date" }));
  expect(screen.getByRole("button", { name: "Date" }).id).not.toBe(screen.getByRole("button", { name: "Time" }).id);
});
