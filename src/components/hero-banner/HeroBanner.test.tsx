import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroBanner } from "./HeroBanner";

describe("HeroBanner", () => {
  it("renders greeting, name, and an explicit date", () => {
    render(
      <HeroBanner
        greeting="Good morning,"
        name="Joseph Ekow Acquah"
        date="Sunday, 30 August 2026"
      />,
    );
    expect(screen.getByText("Good morning,")).toBeInTheDocument();
    expect(screen.getByText("Joseph Ekow Acquah")).toBeInTheDocument();
    expect(screen.getByText("Sunday, 30 August 2026")).toBeInTheDocument();
  });

  it("defaults the date to today", () => {
    const expected = new Date().toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    render(<HeroBanner name="Joseph Ekow Acquah" />);
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("has no role line and does not take a role prop", () => {
    const { container } = render(<HeroBanner name="Ama" />);
    expect(container.querySelector(".nova-hero-banner__role")).toBeNull();
    // @ts-expect-error `role` is not a HeroBanner prop: the banner shows a name only.
    render(<HeroBanner name="Ama" role="Director General" />);
  });

  it("selects the image by variant index", () => {
    const { rerender } = render(
      <HeroBanner
        name="Ama"
        // Pinned: omitting defaultImageVariant randomizes the initial image.
        defaultImageVariant={0}
        images={[
          { src: "one.jpg", alt: "One" },
          { src: "two.jpg", alt: "Two" },
        ]}
      />,
    );

    expect(screen.getByRole("img", { name: "One" })).toBeInTheDocument();

    rerender(
      <HeroBanner
        name="Ama"
        images={[
          { src: "one.jpg", alt: "One" },
          { src: "two.jpg", alt: "Two" },
        ]}
        imageVariant={1}
      />,
    );
    expect(screen.getByRole("img", { name: "Two" })).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<HeroBanner ref={ref} name="Ama" />);
    expect(ref.current).toBeInstanceOf(HTMLElement);
  });
});
