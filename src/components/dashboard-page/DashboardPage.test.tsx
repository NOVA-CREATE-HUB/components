import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { DashboardPage } from "./DashboardPage";

function Nothing() {
  return null;
}

describe("DashboardPage", () => {
  it("draws the header, the one notice, metrics, quick actions and rows in order", () => {
    const { container } = render(
      <MemoryRouter>
        <DashboardPage
          title="Home"
          description="Work for the current role"
          notice={<p>Top notice</p>}
          metrics={[{ key: "open", label: "Open risks", value: 4 }]}
          quickActions={[{ id: "new", label: "New risk", icon: <span /> }]}
          rows={[{ key: "charts", layout: "wide-narrow", cards: [<section key="a">Chart</section>, <section key="b">Worklist</section>] }]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Home" })).toBeInTheDocument();
    const text = container.textContent ?? "";

    expect(text.indexOf("Top notice")).toBeLessThan(text.indexOf("Open risks"));
    expect(text.indexOf("New risk")).toBeLessThan(text.indexOf("Chart"));
    expect(text.indexOf("Top notice")).toBeLessThan(text.indexOf("Chart"));
    expect(container.querySelector(".nova-dashboard-grid--wide-narrow")).not.toBeNull();
  });

  it("leaves out sections it was not given", () => {
    const { container } = render(<DashboardPage title="Home" />);

    expect(container.querySelector(".nova-metric-cards")).toBeNull();
    expect(container.querySelector(".nova-dashboard-grid")).toBeNull();
  });

  it("holds the metric strip at placeholders while loading", () => {
    const { container } = render(<DashboardPage title="Home" metricsLoading />);

    expect(container.querySelectorAll(".nova-metric-card--loading")).toHaveLength(4);
  });

  it("drops a card that renders nothing, so its row empties", () => {
    const { container } = render(<DashboardPage title="Home" rows={[{ key: "gated", cards: [<Nothing key="a" />] }]} />);

    expect(container.querySelector(".nova-dashboard-grid")).toBeEmptyDOMElement();
  });
});
