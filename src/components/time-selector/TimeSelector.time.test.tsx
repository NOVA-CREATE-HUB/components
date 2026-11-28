import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TimeSelector } from "./TimeSelector";

afterEach(cleanup);

describe("TimeSelector wall-clock formatting", () => {
  it.each([{ hours: 0, minutes: 5, text: "00:05" }, { hours: 13, minutes: 0, text: "13:00" }])("defaults to $text without a meridiem", ({ hours, minutes, text }) => {
    render(<TimeSelector value={{ hours, minutes }} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("keeps a wall-clock value when its formatting zone is pinned", () => {
    render(<TimeSelector timeZone="America/New_York" value={{ hours: 13, minutes: 0 }} />);
    expect(screen.getByText("13:00")).toBeInTheDocument();
  });

  it("retains explicitly requested twelve-hour formatting", () => {
    render(<TimeSelector hourCycle={12} value={{ hours: 13, minutes: 0 }} />);
    expect(screen.getByText("01:00 PM")).toBeInTheDocument();
  });
});

describe("TimeSelector custom format options", () => {
  it("accepts timeStyle without combining it with component defaults", () => {
    render(<TimeSelector value={{ hours: 13, minutes: 5 }} formatOptions={{ timeStyle: "short" }} />);
    expect(screen.getByText("13:05")).toBeInTheDocument();
  });

  it("does not add minutes to an explicit hours-only format", () => {
    render(<TimeSelector value={{ hours: 13, minutes: 5 }} formatOptions={{ hour: "numeric" }} />);
    expect(screen.getByText("13")).toBeInTheDocument();
  });
});


it("retains time-only defaults for an explicitly empty formatOptions object", () => {
  render(<TimeSelector value={{ hours: 13, minutes: 5 }} formatOptions={{}} />);
  expect(screen.getByText("13:05:00")).toBeInTheDocument();
});
