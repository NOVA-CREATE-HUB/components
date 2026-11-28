import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./Avatar";

function initialsOf(name: string): string {
  const { container } = render(<Avatar name={name} />);

  return container.querySelector(".nova-avatar__initials")?.textContent ?? "";
}

describe("Avatar initials", () => {
  it.each([
    ["Ama Mensah", "AM"],
    ["Kwame Nkrumah Asante", "KA"],
    ["HRM Onboarding (system)", "HO"],
    ["Records bot [automated]", "RB"],
    ["(system)", "S"],
    ["Mary-Jane Watson", "MW"],
    ["Jean-Luc", "JL"],
    ["Kevin O'Brien", "KO"],
    ["Ama", "A"],
    ["  ama  ", "A"],
    ["Ωμέγα Άλφα", "ΩΆ"],
    ["Ёлка Пушкин", "ЁП"],
    ["王小明", "王"],
    ["Room 101", "R"],
    // Decomposed (NFD) accents keep their letter.
    ["Élodie Durand", "ÉD"],
    ["Ama Ménsah", "AM"],
  ])("reads %j as %j", (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });

  it.each(["", "   ", "123", "!!!", "- , .", "\u{1F642}"])(
    "shows the person icon, never a blank circle, for %j",
    (name) => {
      const { container } = render(<Avatar name={name} />);
      const initials = container.querySelector(".nova-avatar__initials");

      expect(initials?.textContent).toBe("");
      expect(initials?.querySelector("svg.nova-avatar__icon")).toBeInTheDocument();
    },
  );

  it("shows letters, not the icon, when the name has one", () => {
    const { container } = render(<Avatar name="Ama 123" />);

    expect(container.querySelector(".nova-avatar__initials")?.textContent).toBe("A");
    expect(container.querySelector(".nova-avatar__icon")).not.toBeInTheDocument();
  });

  it.each([undefined, null])("shows the icon and does not throw for a %s name", (name) => {
    const { container } = render(<Avatar name={name} />);

    expect(container.querySelector("svg.nova-avatar__icon")).toBeInTheDocument();
    expect(container.querySelector(".nova-avatar")).not.toHaveAttribute("role");
  });

  it.each([
    // "ß" uppercases to "SS"; one letter per initial.
    ["ßtraße Weg", "SW"],
    // "ǆ" uppercases to the single "Ǆ", which draws two letters.
    ["ǆemal Ǆak", "DD"],
    // A Thai vowel written before its consonant is not the initial.
    ["สมชาย ใจดี", "สจ"],
    // Arabic initials stay two letters instead of joining into one word.
    ["محمد علي", "م‌ع"],
  ])("reads %j as %j, one letter per initial", (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});

describe("Avatar accessible name", () => {
  it("names the initials avatar after the person", () => {
    render(<Avatar name="Ama Mensah" />);

    expect(screen.getByRole("img", { name: "Ama Mensah" })).toHaveTextContent("AM");
  });

  it("names the icon avatar after the person when there are no letters", () => {
    render(<Avatar name="123" />);

    expect(screen.getByRole("img", { name: "123" })).toBeInTheDocument();
  });

  it("leaves the name to the image's alt text when the image shows", () => {
    render(<Avatar name="Ama Mensah" src="/ama.png" />);

    expect(screen.getByRole("img", { name: "Ama Mensah" }).tagName).toBe("IMG");
  });

  it("stays silent with no name, and a caller can still hide it", () => {
    const { container } = render(
      <>
        <Avatar name="" />
        <Avatar name="Ama Mensah" aria-hidden="true" />
      </>,
    );

    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelectorAll(".nova-avatar")).toHaveLength(2);
  });
});
