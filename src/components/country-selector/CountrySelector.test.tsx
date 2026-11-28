import { createRef } from "react";
import { useForm } from "react-hook-form";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Modal } from "../modal";
import { CountrySelector } from "./CountrySelector";

describe("CountrySelector", () => {
  it("renders with default country (Ghana)", () => {
    render(<CountrySelector />);
    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(screen.getByText("Ghana")).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<CountrySelector ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("applies aria-invalid when invalid", () => {
    render(<CountrySelector invalid />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-invalid", "true");
  });

  it("disables the trigger", () => {
    render(<CountrySelector disabled />);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("merges className on root", () => {
    const { container } = render(<CountrySelector className="custom" />);
    const root = container.firstElementChild!;
    expect(root).toHaveClass("custom");
    expect(root).toHaveClass("nova-country-selector");
  });

  it("opens popover and selects a country", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CountrySelector value="GH" onChange={onChange} />);

    await user.click(screen.getByRole("button"));
    const options = screen.getAllByRole("option");
    const nigeria = options.find((o) => o.textContent?.includes("Nigeria"));
    expect(nigeria).toBeInTheDocument();

    await user.click(nigeria!);
    expect(onChange).toHaveBeenCalledWith("NG");
  });

  it("filters countries by search", async () => {
    const user = userEvent.setup();
    render(<CountrySelector />);

    await user.click(screen.getByRole("button"));
    const searchInput = screen.getByPlaceholderText("Search country...");
    await user.type(searchInput, "France");

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("France");
  });

  it("shows placeholder when selected country is invalid", () => {
    render(<CountrySelector value="XX" placeholder="Pick one" />);
    const trigger = screen.getByRole("button");
    expect(trigger).toHaveTextContent("Pick one");
  });

  // RHF integration
  it("works with react-hook-form controlled", async () => {
    const user = userEvent.setup();

    function Form() {
      const form = useForm<{ country: string }>({
        defaultValues: { country: "GH" },
      });

      return (
        <form onSubmit={form.handleSubmit(() => {})}>
          <CountrySelector
            value={form.watch("country")}
            onChange={(v) => form.setValue("country", v ?? "")}
          />
          <span data-testid="value">{form.watch("country")}</span>
        </form>
      );
    }

    render(<Form />);
    expect(screen.getByTestId("value")).toHaveTextContent("GH");

    await user.click(screen.getByRole("button"));
    const options = screen.getAllByRole("option");
    const nigeria = options.find((o) => o.textContent?.includes("Nigeria"))!;
    await user.click(nigeria);

    expect(screen.getByTestId("value")).toHaveTextContent("NG");
  });

  describe("inside a dialog", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("lets the wheel scroll the country list instead of the dialog lock cancelling it", async () => {
      // jsdom has no layout: give the list a height it can scroll within.
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(6000);
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);

      render(
        <Modal open title="Pick a country" onOpenChange={() => {}}>
          <CountrySelector />
        </Modal>,
      );
      await userEvent.click(screen.getByRole("button", { name: /Ghana/ }));
      const list = document.querySelector<HTMLElement>(".nova-country-selector__list");

      if (!list) throw new Error("country list did not render");
      list.style.overflowY = "auto";

      const wheel = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
      screen.getByRole("option", { name: /Albania/ }).dispatchEvent(wheel);

      expect(wheel.defaultPrevented).toBe(false);
    });
  });
});
