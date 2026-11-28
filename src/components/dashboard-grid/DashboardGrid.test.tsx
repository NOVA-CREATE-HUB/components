import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardGrid } from "./DashboardGrid";

describe("DashboardGrid", () => {
  it("defaults to halves", () => {
    const { container } = render(<DashboardGrid><div /></DashboardGrid>);

    expect(container.firstChild).toHaveClass("nova-dashboard-grid", "nova-dashboard-grid--halves");
  });

  it("applies the chosen layout and className", () => {
    const { container } = render(<DashboardGrid layout="wide-narrow" className="extra"><div /></DashboardGrid>);

    expect(container.firstChild).toHaveClass("nova-dashboard-grid--wide-narrow", "extra");
  });

  it("renders an empty element when every child renders nothing", () => {
    const Nothing = () => null;
    const { container } = render(<DashboardGrid><Nothing /></DashboardGrid>);

    expect(container.firstChild).toBeEmptyDOMElement();
  });
});
