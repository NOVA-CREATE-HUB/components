import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DotsLoader } from "./DotsLoader";

describe("DotsLoader", () => {
  it("renders three dots and an accessible status label", () => {
    const { container } = render(<DotsLoader />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(container.querySelectorAll(".nova-dots-loader__dot")).toHaveLength(3);
    expect(container.querySelector(".nova-dots-loader__dots")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("applies size, colour and label", () => {
    render(<DotsLoader size="sm" color="red" label="Signing in" />);

    const status = screen.getByRole("status");
    expect(status).toHaveClass("nova-dots-loader--sm");
    expect(status).toHaveTextContent("Signing in");
    expect(status).toHaveAttribute("style", "color: red;");
  });

  it("forwards ref and merges className", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<DotsLoader ref={ref} className="custom" />);

    expect(ref.current).toHaveClass("nova-dots-loader", "custom");
  });
});
