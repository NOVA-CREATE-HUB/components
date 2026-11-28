import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NovaLogo } from "./NovaLogo";

describe("NovaLogo", () => {
  it("sets its height in CSS, so a reset such as img { height: auto } cannot undo it", () => {
    render(<NovaLogo layout="lockup" surface="light" height={40} />);

    expect(screen.getByRole("img", { name: "NOVA CREATE HUB" })).toHaveStyle({ height: "40px" });
  });

  it("keeps its shape when a reset caps its width", () => {
    render(<NovaLogo layout="lockup" surface="light" height={56} />);

    expect(getComputedStyle(screen.getByRole("img", { name: "NOVA CREATE HUB" })).objectFit).toBe("contain");
  });
});
