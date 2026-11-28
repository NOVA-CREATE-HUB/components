import { requiredElementOfType } from "../../test/required-element";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MetricCards } from "./MetricCards";

describe("MetricCards", () => {
  it("renders children", () => {
    const { container } = render(
      <MetricCards>
        <div>Card 1</div>
        <div>Card 2</div>
      </MetricCards>,
    );

    expect(container.firstChild?.childNodes).toHaveLength(2);
  });

  it("renders with default class", () => {
    const { container } = render(<MetricCards><div>Card</div></MetricCards>);
    expect(container.firstChild).toHaveClass("nova-metric-cards");
  });

  it("accepts className and classNames", () => {
    const { container } = render(
      <MetricCards className="custom" classNames={{ root: "extra" }}>
        <div>Card</div>
      </MetricCards>,
    );

    const el = requiredElementOfType(container.firstChild, HTMLElement);
    expect(el.classList.contains("nova-metric-cards")).toBe(true);
    expect(el.classList.contains("custom")).toBe(true);
    expect(el.classList.contains("extra")).toBe(true);
  });

  it("forwards ref", () => {
    const ref = { current: null };
    render(
      <MetricCards ref={ref}>
        <div>Card</div>
      </MetricCards>,
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("defaults to the panel variant and takes transparent", () => {
    const { container, rerender } = render(<MetricCards><div>Card</div></MetricCards>);
    expect(container.firstChild).toHaveClass("nova-metric-cards--default");
    rerender(<MetricCards variant="transparent"><div>Card</div></MetricCards>);
    expect(container.firstChild).toHaveClass("nova-metric-cards--transparent");
    expect(container.firstChild).not.toHaveClass("nova-metric-cards--default");
  });

  it("uses the column ceiling when there are more cards than columns", () => {
    const cards = [1, 2, 3, 4, 5].map((n) => <div key={n}>Card {n}</div>);
    const { container, rerender } = render(<MetricCards>{cards}</MetricCards>);
    expect((requiredElementOfType(container.firstChild, HTMLElement)).style.getPropertyValue("--nova-metric-cards-columns")).toBe("4");
    rerender(<MetricCards columns={3} style={{ color: "red" }}>{cards}</MetricCards>);
    const el = requiredElementOfType(container.firstChild, HTMLElement);
    expect(el.style.getPropertyValue("--nova-metric-cards-columns")).toBe("3");
    expect(el.style.color).toBe("red");
  });

  it("shares the row when there are fewer cards than columns", () => {
    const { container } = render(
      <MetricCards columns={4}>
        <div>A</div>
        <div>B</div>
      </MetricCards>,
    );

    expect((requiredElementOfType(container.firstChild, HTMLElement)).style.getPropertyValue("--nova-metric-cards-columns")).toBe("2");
  });

  it("never lets the ceiling drop below one column", () => {
    const { container } = render(<MetricCards columns={0}><div>A</div><div>B</div></MetricCards>);
    expect((requiredElementOfType(container.firstChild, HTMLElement)).style.getPropertyValue("--nova-metric-cards-columns")).toBe("1");
  });

  it("falls back to four columns for a non-finite ceiling", () => {
    const cards = [1, 2, 3, 4, 5].map((n) => <div key={n}>Card {n}</div>);
    const { container } = render(<MetricCards columns={Number.NaN}>{cards}</MetricCards>);
    expect((requiredElementOfType(container.firstChild, HTMLElement)).style.getPropertyValue("--nova-metric-cards-columns")).toBe("4");
  });

  it("draws one card per item, linking the ones with an href", () => {
    render(
      <MemoryRouter>
        <MetricCards
          items={[
            { key: "open", label: "Open risks", value: 12, href: "/risks" },
            { key: "due", label: "Due this week", value: 3 },
          ]}
          animateValues={false}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: /open risks/i })).toHaveAttribute("href", "/risks");
    expect(screen.getByText("Due this week")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("shows Unavailable, never zero, for an item it could not read", () => {
    render(<MetricCards items={[{ key: "x", label: "Overdue", value: null }]} />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.queryByText("0")).toBeNull();
  });

  it("draws placeholderCount skeletons while loading", () => {
    const { container } = render(
      <MetricCards loading placeholderCount={3} items={[{ key: "x", label: "Overdue", value: 1 }]} />,
    );

    expect(container.querySelectorAll(".nova-metric-card--loading")).toHaveLength(3);
    expect(screen.queryByText("Overdue")).toBeNull();
    expect(container.firstChild).toHaveAttribute("aria-busy", "true");
  });
});
