import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScoreMeter } from "./ScoreMeter";

const BANDS = [
  { rank: 1, label: "Low", threshold: 4 },
  { rank: 2, label: "Medium", threshold: 9 },
  { rank: 3, label: "High", threshold: 16 },
  { rank: 4, label: "Critical", threshold: 25 },
];

describe("ScoreMeter", () => {
  it("names the band the score falls in", () => {
    render(<ScoreMeter label="Inherent exposure" score={12} max={25} bands={BANDS} />);

    expect(screen.getByText("12 of 25 · High")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Inherent exposure" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Inherent exposure: 12 of 25 · High");
  });

  it("draws one region per band, and none without bands", () => {
    const { container, rerender } = render(<ScoreMeter label="Score" score={3} max={25} bands={BANDS} />);

    expect(container.querySelectorAll(".nova-score-meter__band")).toHaveLength(4);
    rerender(<ScoreMeter label="Score" score={3} max={25} />);
    expect(container.querySelectorAll(".nova-score-meter__band")).toHaveLength(0);
    expect(screen.getByText("3 of 25")).toBeInTheDocument();
  });

  it("uses a supplied band colour", () => {
    const { container } = render(
      <ScoreMeter label="Score" score={20} max={25} bands={BANDS} bandColour={(rank) => `var(--band-${rank})`} />,
    );

    const fill = container.querySelector<HTMLElement>(".nova-score-meter__fill");

    expect(fill?.style.backgroundColor).toBe("var(--band-4)");
    expect(fill?.style.width).toBe("80%");
  });

  it("marks an invalid score", () => {
    render(<ScoreMeter label="Score" score={30} max={25} invalid />);

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-invalid", "true");
  });
});
