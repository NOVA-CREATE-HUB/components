import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardHeader } from "./Card";

describe("Card", () => {
  it("renders children", () => {
    render(<Card>Hello</Card>);
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("merges className on root", () => {
    const { container } = render(<Card className="custom">X</Card>);
    expect(container.firstElementChild).toHaveClass("custom");
    expect(container.firstElementChild).toHaveClass("nova-card");
  });

  it("forwards ref", () => {
    const ref = { current: null };
    render(<Card ref={ref}>X</Card>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("renders without extra wrappers", () => {
    const { container } = render(<Card>Just body</Card>);
    const root = container.firstElementChild!;
    expect(root.childNodes.length).toBe(1);
    expect(root.textContent).toBe("Just body");
  });

  it("is the default variant with no modifier class", () => {
    const { container } = render(<Card>X</Card>);
    const root = container.firstElementChild!;
    expect(root).not.toHaveClass("nova-card--panel");
    expect(root).not.toHaveClass("nova-card--bordered");
  });

  it("takes the panel and bordered variants, and bordered as a shorthand", () => {
    const { container, rerender } = render(<Card variant="panel">X</Card>);
    expect(container.firstElementChild).toHaveClass("nova-card--panel");
    rerender(<Card variant="bordered">X</Card>);
    expect(container.firstElementChild).toHaveClass("nova-card--bordered");
    rerender(<Card bordered>X</Card>);
    expect(container.firstElementChild).toHaveClass("nova-card--bordered");
    expect(container.firstElementChild).not.toHaveClass("nova-card--panel");
  });

  it("CardHeader spacing sets the gap under the header", () => {
    const { container } = render(
      <>
        <CardHeader>Default</CardHeader>
        <CardHeader spacing="compact">Compact</CardHeader>
        <CardHeader spacing="none">None</CardHeader>
      </>,
    );

    const [plain, compact, none] = Array.from(container.querySelectorAll(".nova-card__header"));

    expect(plain.className).not.toMatch(/--compact|--none/);
    expect(compact).toHaveClass("nova-card__header--compact");
    expect(none).toHaveClass("nova-card__header--none");
  });
});
