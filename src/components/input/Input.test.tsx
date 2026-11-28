import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Input } from "./Input";

describe("Input", () => {
  it("forwards ref to the native input", () => {
    const ref = createRef<HTMLInputElement>();

    render(<Input ref={ref} defaultValue="hello" />);

    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current?.value).toBe("hello");
  });

  it("applies invalid styling and aria-invalid", () => {
    render(<Input invalid aria-label="Email" />);

    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveClass("nova-input--invalid");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("applies disabled styling", () => {
    render(<Input disabled aria-label="Email" />);

    expect(screen.getByRole("textbox", { name: "Email" })).toHaveClass("nova-input--disabled");
  });
});

describe("Input trailing content", () => {
  let stylesheet: HTMLStyleElement;

  beforeEach(() => {
    stylesheet = document.createElement("style");
    stylesheet.textContent = readFileSync(resolve(__dirname, "styles/input.css"), "utf8");
    document.head.append(stylesheet);
  });

  afterEach(() => stylesheet.remove());

  it("lets a unit word take its intrinsic width while keeping icons at 20px", () => {
    render(<Input aria-label="Duration" leadingIcon={<svg data-testid="leading" />} trailingIcon={<span>business days</span>} />);
    const leading = screen.getByTestId("leading");
    const unit = screen.getByText("business days");

    expect(window.getComputedStyle(unit.parentElement!).width).toBe("auto");
    expect(window.getComputedStyle(unit.parentElement!).minWidth).toBe("20px");
    expect(window.getComputedStyle(unit.parentElement!).whiteSpace).toBe("nowrap");
    expect(window.getComputedStyle(leading.parentElement!).width).toBe("20px");
    expect(window.getComputedStyle(leading).width).toBe("20px");
  });

  it("keeps a trailing SVG at its original icon size", () => {
    render(<Input aria-label="Search" trailingIcon={<svg data-testid="trailing" />} />);

    expect(window.getComputedStyle(screen.getByTestId("trailing")).width).toBe("20px");
  });
});
