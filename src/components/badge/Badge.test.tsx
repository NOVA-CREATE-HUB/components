import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Badge } from "./Badge";

describe("Badge", () => {
  it.each([
    ["neutral", "nova-badge--neutral"],
    ["brand", "nova-badge--brand"],
    ["success", "nova-badge--success"],
    ["fail", "nova-badge--fail"],
    ["info", "nova-badge--info"],
    ["amber", "nova-badge--amber"],
  ] as const)("applies the %s variant class", (variant, expectedClass) => {
    render(<Badge variant={variant}>{variant}</Badge>);

    expect(screen.getByText(variant)).toHaveClass("nova-badge", expectedClass);
  });

  it("merges className and classNames.root without dropping base classes", () => {
    render(
      <Badge variant="neutral" className="custom-root" classNames={{ root: "extra-root" }}>
        Tagged
      </Badge>,
    );

    const badge = screen.getByText("Tagged");
    expect(badge).toHaveClass("nova-badge", "nova-badge--neutral", "custom-root", "extra-root");
  });

  it("forwards ref to the root span", () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <Badge variant="neutral" ref={ref}>
        Ref
      </Badge>,
    );

    expect(ref.current).toBeInstanceOf(HTMLSpanElement);
    expect(ref.current).toHaveTextContent("Ref");
  });
});
