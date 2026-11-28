import { createRef, useState } from "react";
import { useForm } from "react-hook-form";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Modal } from "../modal";
import { PhoneNumberInput } from "./PhoneNumberInput";
import { countries } from "../../utils/countries";

describe("PhoneNumberInput", () => {
  it("renders prefix button with default country (Ghana)", () => {
    render(<PhoneNumberInput />);
    expect(screen.getByText("+233")).toBeInTheDocument();
  });

  it("renders the Ghana flag icon by default", () => {
    render(<PhoneNumberInput />);
    expect(screen.getByRole("img", { name: "Ghana flag" })).toBeInTheDocument();
  });

  it("renders a tel input with an example number of the selected country", () => {
    render(<PhoneNumberInput defaultCountry="US" />);
    const input = screen.getByPlaceholderText("201 555 0123");
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute("type", "tel");
  });

  it("changes the placeholder with the country, and shows none when given an empty one", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PhoneNumberInput />);

    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "23 123 4567");

    await user.click(screen.getByText("+233").closest("button")!);
    await user.click(screen.getByRole("option", { name: /Nigeria/ }));

    expect(screen.getByPlaceholderText("802 123 4567")).toBeInTheDocument();
    unmount();

    render(<PhoneNumberInput placeholder="" />);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("placeholder");
  });

  it.each([
    ["JM", "+1876"],
    ["BS", "+1242"],
  ])("leaves the area code the dial code already holds out of the %s example", (country, dialCode) => {
    render(<PhoneNumberInput defaultCountry={country} />);

    const hint = screen.getByRole("textbox").getAttribute("placeholder") ?? "";

    expect(hint).not.toBe("");
    expect(hint.replace(/\D/g, "").startsWith(dialCode.slice(2))).toBe(false);
    expect(hint.replace(/\D/g, "")).toHaveLength(7);
  });

  it("forwards ref to the tel input", () => {
    const ref = createRef<HTMLInputElement>();
    render(<PhoneNumberInput ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current).toHaveAttribute("type", "tel");
  });

  it("applies invalid styling and aria-invalid", () => {
    render(<PhoneNumberInput invalid />);
    expect(
      document.querySelector(".nova-phone-number-input--invalid"),
    ).toBeInTheDocument();
    expect(document.querySelector(".nova-phone-number-input")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("applies disabled styling", () => {
    render(<PhoneNumberInput defaultCountry="US" disabled />);
    expect(
      document.querySelector(".nova-phone-number-input--disabled"),
    ).toBeInTheDocument();
  });

  it("disables prefix button and input when disabled", () => {
    render(<PhoneNumberInput defaultCountry="US" disabled />);
    expect(screen.getByText("+1").closest("button")).toBeDisabled();
    expect(screen.getByPlaceholderText("201 555 0123")).toBeDisabled();
  });

  it("does not open dropdown when disabled", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" disabled />);
    await user.click(screen.getByText("+1").closest("button")!);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("merges classNames onto parts", () => {
    render(
      <PhoneNumberInput
        className="custom-classname"
        classNames={{
          root: "custom-root",
          prefix: "custom-prefix",
          input: "custom-input",
        }}
      />,
    );
    expect(
      document.querySelector(".nova-phone-number-input"),
    ).toHaveClass("custom-root");
    expect(
      document.querySelector(".nova-phone-number-input"),
    ).toHaveClass("custom-classname");
    expect(
      document.querySelector(".nova-phone-number-input__prefix"),
    ).toHaveClass("custom-prefix");
    expect(
      document.querySelector(".nova-phone-number-input__input"),
    ).toHaveClass("custom-input");
  });

  it("emits E.164 and shows formatted display when typing US number", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <PhoneNumberInput defaultCountry="US" onChange={onChange} />,
    );

    const input = screen.getByPlaceholderText("201 555 0123");
    await user.type(input, "555");

    // onChange receives E.164
    expect(onChange).toHaveBeenLastCalledWith("+1555", expect.anything());
    // Input shows formatted display
    expect(input).toHaveValue("555");
  });

  it("strips non-digit chars and formats", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <PhoneNumberInput defaultCountry="US" onChange={onChange} />,
    );

    const input = screen.getByPlaceholderText("201 555 0123");
    await user.type(input, "abc555def");

    expect(onChange).toHaveBeenLastCalledWith("+1555", expect.anything());
    expect(input).toHaveValue("555");
  });

  it("shows formatted local number in input for controlled UK value", () => {
    render(<PhoneNumberInput value="+447400123456" onChange={() => {}} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("7400 123456");
  });

  it("auto-selects country from controlled value dial code", () => {
    render(<PhoneNumberInput value="+233241234567" onChange={() => {}} />);
    expect(screen.getByText("+233")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Ghana flag" })).toBeInTheDocument();
  });

  it("falls back to default country when value has no matching dial code", () => {
    render(<PhoneNumberInput defaultCountry="US" value="5551234" onChange={() => {}} />);
    expect(screen.getByText("+1")).toBeInTheDocument();
    const input = screen.getByPlaceholderText("201 555 0123");
    expect(input).toHaveValue("555 123 4");
  });

  it("opens dropdown on prefix click", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("shows expanded aria-expanded on prefix when open", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    const prefix = screen.getByText("+1").closest("button")!;
    expect(prefix).toHaveAttribute("aria-expanded", "false");
    await user.click(prefix);
    expect(prefix).toHaveAttribute("aria-expanded", "true");
  });

  it("closes dropdown on Escape key", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes dropdown on blur", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("filters countries when typing in search", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);

    const searchInput = await screen.findByPlaceholderText(
      "Search country...",
    );

    await user.type(searchInput, "afghan");
    expect(screen.getByText("Afghanistan")).toBeInTheDocument();
    expect(screen.queryByText("United States")).not.toBeInTheDocument();
  });

  it("filters countries by dial code", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);

    const searchInput = await screen.findByPlaceholderText(
      "Search country...",
    );

    await user.type(searchInput, "+44");
    expect(screen.getByText("United Kingdom")).toBeInTheDocument();
  });

  it("selects a different country from dropdown", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PhoneNumberInput defaultCountry="US" onChange={onChange} />);
    await user.click(screen.getByText("+1").closest("button")!);

    const gbOption = await screen.findByRole("option", {
      name: /United Kingdom/,
    });

    await user.click(gbOption);
    expect(screen.getByText("+44")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "United Kingdom flag" }),
    ).toBeInTheDocument();
  });

  it("closes dropdown after selecting a country", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);

    const gbOption = await screen.findByRole("option", {
      name: /United Kingdom/,
    });

    await user.click(gbOption);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("emits E.164 when changing country with existing local number", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PhoneNumberInput defaultCountry="US" onChange={onChange} />);

    const input = screen.getByPlaceholderText("201 555 0123");
    await user.type(input, "2025551234");
    expect(onChange).toHaveBeenLastCalledWith("+12025551234", expect.anything());

    await user.click(screen.getByText("+1").closest("button")!);

    const gbOption = await screen.findByRole("option", {
      name: /United Kingdom/,
    });

    await user.click(gbOption);

    expect(onChange).toHaveBeenLastCalledWith("+442025551234", {
      countryCode: "GB",
      dialCode: "+44",
      nationalNumber: "2025551234",
      e164: "+442025551234",
    });
  });

  it("clears search after selecting a country", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);

    const searchInput = await screen.findByPlaceholderText(
      "Search country...",
    );

    await user.type(searchInput, "united");

    const gbOption = await screen.findByRole("option", {
      name: /United Kingdom/,
    });

    await user.click(gbOption);
    await user.click(screen.getByText("+44").closest("button")!);

    const reopenedSearch = await screen.findByPlaceholderText(
      "Search country...",
    );

    expect(reopenedSearch).toHaveValue("");
  });

  it("uses custom defaultCountry", () => {
    render(<PhoneNumberInput defaultCountry="GB" />);
    expect(screen.getByText("+44")).toBeInTheDocument();
  });

  it("rotates chevron when open", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    expect(
      document.querySelector(".nova-phone-number-input__chevron--open"),
    ).not.toBeInTheDocument();
    await user.click(screen.getByText("+1").closest("button")!);
    await screen.findByRole("listbox");
    expect(
      document.querySelector(".nova-phone-number-input__chevron--open"),
    ).toBeInTheDocument();
  });

  it("renders country options with flags and dial codes in dropdown", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="US" />);
    await user.click(screen.getByText("+1").closest("button")!);
    const options = await screen.findAllByRole("option");
    expect(options.length).toBe(countries.length);
    expect(
      options[0].querySelector(".nova-phone-number-input__option-flag"),
    ).toBeInTheDocument();
    expect(options[0].textContent).toContain("+93");
  });

  it("marks the selected country option", async () => {
    const user = userEvent.setup();
    render(<PhoneNumberInput defaultCountry="GB" />);
    await user.click(screen.getByText("+44").closest("button")!);

    const selectedOption = await screen.findByRole("option", {
      name: /United Kingdom/,
    });

    expect(selectedOption).toHaveAttribute("aria-selected", "true");
  });

  it("manages internal state in uncontrolled mode", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PhoneNumberInput defaultCountry="US" onChange={onChange} />);

    const input = screen.getByPlaceholderText("201 555 0123");
    await user.type(input, "2025551234");

    expect(onChange).toHaveBeenLastCalledWith("+12025551234", expect.anything());
  });

  it("initializes country from defaultCountry in uncontrolled mode", () => {
    render(<PhoneNumberInput defaultCountry="GH" />);
    expect(screen.getByText("+233")).toBeInTheDocument();
  });

  it("formats Ghana number as user types and emits correct E.164", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PhoneNumberInput defaultCountry="GH" onChange={onChange} />);

    const input = screen.getByPlaceholderText("23 123 4567");
    await user.type(input, "0531234567");

    // Emits correct E.164 with no extra leading 0
    expect(onChange).toHaveBeenLastCalledWith("+233531234567", {
      countryCode: "GH",
      dialCode: "+233",
      nationalNumber: "531234567",
      e164: "+233531234567",
    });
    // Input shows properly formatted national number
    expect(input).toHaveValue("53 123 4567");
  });

  it("displays controlled Ghana number with formatting", () => {
    render(<PhoneNumberInput value="+233241234567" onChange={() => {}} />);

    expect(screen.getByText("+233")).toBeInTheDocument();
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("24 123 4567");
  });

  it("formats France number and emits E.164", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PhoneNumberInput defaultCountry="FR" onChange={onChange} />);

    const input = screen.getByRole("textbox");
    await user.type(input, "0612345678");

    expect(onChange).toHaveBeenLastCalledWith("+33612345678", expect.anything());
    expect(input).toHaveValue("6 12 34 56 78");
  });

  it("works with react-hook-form controlled", async () => {
    const user = userEvent.setup();

    function Form() {
      const form = useForm<{ phone: string }>({
        defaultValues: { phone: "+12025551234" },
      });

      return (
        <form onSubmit={form.handleSubmit(() => {})}>
          <PhoneNumberInput
            defaultCountry="US"
            value={form.watch("phone")}
            onChange={(v) => form.setValue("phone", v ?? "")}
          />
          <span data-testid="value">{form.watch("phone")}</span>
        </form>
      );
    }

    render(<Form />);
    expect(screen.getByTestId("value")).toHaveTextContent("+12025551234");

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "5550000");

    expect(screen.getByTestId("value")).toHaveTextContent("+15550000");
  });

  describe("controlled country", () => {
    function Controlled({
      initial = "",
      defaultCountry,
    }: {
      initial?: string;
      defaultCountry?: "US";
    }) {
      const [value, setValue] = useState(initial);

      return <PhoneNumberInput value={value} onChange={setValue} defaultCountry={defaultCountry} />;
    }

    async function pickCountry(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
      await user.click(screen.getByRole("button", { name: /\+\d+/ }));
      await user.click(await screen.findByRole("option", { name }));
    }

    it("keeps a country picked while the field is empty", async () => {
      const user = userEvent.setup();
      render(<Controlled />);

      await pickCountry(user, /Nigeria/);

      expect(screen.getByText("+234")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: "Nigeria flag" })).toBeInTheDocument();
    });

    it("keeps the picked country when its dial code is shared", async () => {
      const user = userEvent.setup();
      render(<Controlled defaultCountry="US" />);

      await user.type(screen.getByPlaceholderText("201 555 0123"), "4165550123");
      await pickCountry(user, /Canada/);

      expect(screen.getByRole("img", { name: "Canada flag" })).toBeInTheDocument();
      expect(screen.getByRole("textbox")).toHaveValue("416 555 0123");
    });

    it("follows a value that carries another dial code", () => {
      const { rerender } = render(<PhoneNumberInput value="+233241234567" onChange={() => {}} />);
      expect(screen.getByText("+233")).toBeInTheDocument();

      rerender(<PhoneNumberInput value="+447400123456" onChange={() => {}} />);

      expect(screen.getByText("+44")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: "United Kingdom flag" })).toBeInTheDocument();
    });

    it("keeps typing after a country is picked", async () => {
      const user = userEvent.setup();
      render(<Controlled />);

      await pickCountry(user, /Nigeria/);
      await user.type(screen.getByRole("textbox"), "8031234567");

      expect(screen.getByText("+234")).toBeInTheDocument();
      expect(screen.getByRole("textbox")).toHaveValue("803 123 4567");
    });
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
        <Modal open title="Phone number" onOpenChange={() => {}}>
          <PhoneNumberInput />
        </Modal>,
      );
      await userEvent.click(screen.getByRole("button", { name: /Ghana|\+233/ }));
      const list = document.querySelector<HTMLElement>(".nova-phone-number-input__list");

      if (!list) throw new Error("country list did not render");
      list.style.overflowY = "auto";

      const wheel = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
      document.querySelector(".nova-phone-number-input__option")?.dispatchEvent(wheel);

      expect(wheel.defaultPrevented).toBe(false);
    });
  });
});
