import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChartCard } from "./ChartCard";

const VIEWS = [
  { value: "matrix", label: "Matrix" },
  { value: "bands", label: "By band" },
];

describe("ChartCard", () => {
  it("renders the title, description and chart", () => {
    render(
      <ChartCard title="Risk matrix" description="Residual">
        <div>chart</div>
      </ChartCard>,
    );

    expect(screen.getByRole("heading", { name: "Risk matrix" })).toBeInTheDocument();
    expect(screen.getByText("Residual")).toBeInTheDocument();
    expect(screen.getByText("chart")).toBeInTheDocument();
  });

  it("draws no switcher for one view", () => {
    render(<ChartCard title="Risks" views={VIEWS.slice(0, 1)} view="matrix" />);

    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("switches views from the header tabs", async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    render(<ChartCard title="Risks" views={VIEWS} view="matrix" onViewChange={onViewChange} />);

    await user.click(screen.getByRole("tab", { name: "By band" }));
    expect(onViewChange).toHaveBeenCalledWith("bands");
  });

  it("names an icon-only tab by its label", () => {
    render(
      <ChartCard
        title="DSAR deadlines"
        views={[
          { value: "v", label: "Vertical bars", icon: <svg /> },
          { value: "h", label: "Horizontal bars", icon: <svg /> },
        ]}
        view="v"
      />,
    );

    expect(screen.getByRole("tab", { name: "Horizontal bars" })).toBeInTheDocument();
  });

  it("puts actions before the view tabs", () => {
    render(<ChartCard title="Risks" views={VIEWS} view="matrix" actions={<button type="button">Basis</button>} />);
    const basis = screen.getByRole("button", { name: "Basis" });
    const tabs = screen.getByRole("tablist");

    expect(basis.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("points every view tab at the card body", () => {
    const { container } = render(
      <ChartCard title="Risks" views={VIEWS} view="matrix">
        <div>chart</div>
      </ChartCard>,
    );

    const body = container.querySelector(".nova-chart-card__body");

    for (const tab of screen.getAllByRole("tab")) {
      expect(tab.getAttribute("aria-controls")).toBe(body?.id);
    }
  });
});
