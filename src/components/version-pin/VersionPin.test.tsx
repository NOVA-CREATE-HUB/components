import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VersionPin } from "./VersionPin";

describe("VersionPin", () => {
  it("stamps data-nova-version and data-nova-version", () => {
    const { container } = render(
      <VersionPin version="2.2">
        <span>pinned</span>
      </VersionPin>,
    );

    expect(screen.getByText("pinned")).toBeInTheDocument();
    const root = container.querySelector(".nova-version-pin")!;
    expect(root).toHaveAttribute("data-nova-version", "2.2");
  });

  it("merges className and classNames.root", () => {
    const { container } = render(
      <VersionPin version="1.22" className="custom" classNames={{ root: "inner" }}>
        x
      </VersionPin>,
    );

    const root = container.querySelector(".nova-version-pin")!;
    expect(root).toHaveClass("custom");
    expect(root).toHaveClass("inner");
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<VersionPin ref={ref} version="2.3">x</VersionPin>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});
