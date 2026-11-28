import { ShieldWarningIcon } from "@phosphor-icons/react/ssr";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatIcon } from "./StatIcon";

describe("StatIcon", () => {
  it("is decorative and neutral by default", () => {
    const { container } = render(<StatIcon icon={ShieldWarningIcon} />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("nova-stat-icon--neutral");
  });

  it("colours by tone", () => {
    const { container } = render(<StatIcon icon={ShieldWarningIcon} tone="error" />);

    expect(container.querySelector("svg")).toHaveClass("nova-stat-icon--error");
  });
});
