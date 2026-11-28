import { z } from "zod";
import type { CountryCode } from "libphonenumber-js";
import { requiredElement } from "../../test/required-element";
import { useState, type ReactElement } from "react";
import { Controller, useController, useForm, type Control } from "react-hook-form";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PhoneNumberInput } from "./PhoneNumberInput";
import { countries } from "../../utils/countries";

type Form = { phone: string };

type User = ReturnType<typeof userEvent.setup>;

interface HarnessProps {
  defaultCountry?: CountryCode;
  initial?: string;
}

/** One E.164 readout beside the input, whichever way the value is owned. */
function Readout({ value }: { value: string }) {
  return <output data-testid="value">{value}</output>;
}

function Uncontrolled({ defaultCountry }: HarnessProps) {
  const [value, setValue] = useState("");

  return (
    <>
      <PhoneNumberInput defaultCountry={defaultCountry} onChange={setValue} />
      <Readout value={value} />
    </>
  );
}

function WithState({ defaultCountry, initial = "" }: HarnessProps) {
  const [value, setValue] = useState(initial);

  return (
    <>
      <PhoneNumberInput defaultCountry={defaultCountry} value={value} onChange={setValue} />
      <button type="button" onClick={() => setValue("+447400123456")}>
        set UK
      </button>
      <button type="button" onClick={() => setValue("")}>
        clear
      </button>
      <Readout value={value} />
    </>
  );
}

function FormShell({
  defaultCountry,
  initial = "",
  field,
}: HarnessProps & { field: (control: Control<Form>) => ReactElement }) {
  const form = useForm<Form>({ defaultValues: { phone: initial } });

  return (
    <form>
      {field(form.control)}
      <button type="button" onClick={() => form.setValue("phone", "+447400123456")}>
        set UK
      </button>
      <button type="button" onClick={() => form.reset({ phone: "" })}>
        clear
      </button>
      <Readout value={form.watch("phone")} />
      <span data-default-country={defaultCountry} hidden />
    </form>
  );
}

function WithController({ defaultCountry, initial }: HarnessProps) {
  return (
    <FormShell
      defaultCountry={defaultCountry}
      initial={initial}
      field={(control) => (
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <PhoneNumberInput
              defaultCountry={defaultCountry}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}
    />
  );
}

function UseControllerField({
  control,
  defaultCountry,
}: {
  control: Control<Form>;
  defaultCountry?: HarnessProps["defaultCountry"];
}) {
  const { field } = useController({ control, name: "phone" });

  return (
    <PhoneNumberInput defaultCountry={defaultCountry} value={field.value} onChange={field.onChange} />
  );
}

function WithUseController({ defaultCountry, initial }: HarnessProps) {
  return (
    <FormShell
      defaultCountry={defaultCountry}
      initial={initial}
      field={(control) => <UseControllerField control={control} defaultCountry={defaultCountry} />}
    />
  );
}

const harnesses = [
  ["uncontrolled", Uncontrolled],
  ["controlled with useState", WithState],
  ["react-hook-form Controller", WithController],
  ["react-hook-form useController", WithUseController],
] as const;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function numberInput() {
  return screen.getByRole<HTMLInputElement>("textbox");
}

function prefixButton() {
  return requiredElement(document.querySelector<HTMLButtonElement>(".nova-phone-number-input__prefix"));
}

function value() {
  return screen.getByTestId("value").textContent;
}

async function pickCountry(user: User, code: string) {
  const country = countries.find((c) => c.code === code)!;
  await user.click(prefixButton());
  await user.click(
    await screen.findByRole("option", {
      name: new RegExp(`${escapeRegExp(country.name)}\\s*${escapeRegExp(country.dialCode)}$`),
    }),
  );

  return country;
}

function expectCountryShown(code: string) {
  const country = countries.find((c) => c.code === code)!;
  expect(prefixButton()).toHaveTextContent(country.dialCode);
  expect(prefixButton().querySelector(`svg[aria-label="${country.name} flag"]`)).not.toBeNull();
}

// A real national number for each country, as a person types it (with the trunk prefix).
const samples = [
  { code: "US", typed: "4165550123", national: "4165550123", shown: "416 555 0123" },
  { code: "GB", typed: "07400123456", national: "7400123456", shown: "7400 123456" },
  { code: "NG", typed: "08031234567", national: "8031234567", shown: "803 123 4567" },
  { code: "FR", typed: "0612345678", national: "612345678", shown: "6 12 34 56 78" },
  { code: "IN", typed: "09876543210", national: "9876543210", shown: "98765 43210" },
  { code: "DE", typed: "015112345678", national: "15112345678", shown: "1511 2345678" },
  { code: "ZA", typed: "0821234567", national: "821234567", shown: "82 123 4567" },
  { code: "KE", typed: "0712345678", national: "712345678", shown: "712 345678" },
] as const;

describe.each(harnesses)("PhoneNumberInput, %s", (_name, Harness) => {
  describe("changing the country", () => {
    it.each(samples)("shows the right code and flag for $code", async ({ code }) => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);
      expectCountryShown("GH");

      await pickCountry(user, code);

      expectCountryShown(code);
    });

    it.each(samples)("builds the E.164 from the picked $code code", async (sample) => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      const country = await pickCountry(user, sample.code);
      await user.type(numberInput(), sample.typed);

      expectCountryShown(sample.code);
      expect(value()).toBe(`${country.dialCode}${sample.national}`);
      expect(numberInput()).toHaveValue(sample.shown);
    });

    it("keeps the number and swaps the code when the country changes", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GB" />);

      await user.type(numberInput(), "7400123456");
      expect(value()).toBe("+447400123456");

      await pickCountry(user, "NG");

      expectCountryShown("NG");
      expect(value()).toBe("+2347400123456");
    });

    it("marks only the picked country as selected in the list", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await pickCountry(user, "FR");
      await user.click(prefixButton());

      const selected = await screen.findAllByRole("option", { selected: true });
      expect(selected).toHaveLength(1);
      expect(selected[0]).toHaveTextContent("France");
    });
  });

  describe("the leading 0", () => {
    it.each([
      { code: "GH", typed: "0241234567", shown: "24 123 4567", e164: "+233241234567" },
      { code: "GB", typed: "07400123456", shown: "7400 123456", e164: "+447400123456" },
      { code: "NG", typed: "08031234567", shown: "803 123 4567", e164: "+2348031234567" },
      { code: "FR", typed: "0612345678", shown: "6 12 34 56 78", e164: "+33612345678" },
    ])("is not shown for $code but never reaches the E.164", async (sample) => {
      const user = userEvent.setup();
      render(<Harness defaultCountry={z.enum(["GH", "GB", "NG", "FR", "US"]).parse(sample.code)} />);

      await user.type(numberInput(), sample.typed);

      expect(numberInput()).toHaveValue(sample.shown);
      expect(numberInput().value.startsWith("0")).toBe(false);
      expect(value()).toBe(sample.e164);
    });

    it("is dropped from a pasted national number", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await user.click(numberInput());
      await user.paste("024 123 4567");

      expect(numberInput()).toHaveValue("24 123 4567");
      expect(value()).toBe("+233241234567");
    });

    it("shows nothing for a lone 0", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await user.type(numberInput(), "0");

      expect(numberInput()).toHaveValue("");
      expect(value()).toBe("");
    });

    it("keeps typing after the 0", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await user.type(numberInput(), "02");
      expect(numberInput()).toHaveValue("2");
      await user.type(numberInput(), "41234567");

      expect(numberInput()).toHaveValue("24 123 4567");
      expect(value()).toBe("+233241234567");
    });

    it("keeps a 0 that belongs to the number (Italy)", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await pickCountry(user, "IT");
      await user.type(numberInput(), "0612345678");

      expect(numberInput()).toHaveValue("06 1234 5678");
      expect(value()).toBe("+390612345678");
    });
  });

  describe("the length limit", () => {
    it.each([
      { code: "GH", typed: "0241234567891234", e164: "+233241234567", shown: "24 123 4567" },
      { code: "US", typed: "41655501239999", e164: "+14165550123", shown: "416 555 0123" },
      { code: "GB", typed: "0740012345699999", e164: "+447400123456", shown: "7400 123456" },
    ])("stops $code at the longest number it allows", async (sample) => {
      const user = userEvent.setup();
      render(<Harness defaultCountry={z.enum(["GH", "GB", "NG", "FR", "US"]).parse(sample.code)} />);

      await user.type(numberInput(), sample.typed);

      expect(value()).toBe(sample.e164);
      expect(numberInput()).toHaveValue(sample.shown);
    });

    it("trims a pasted number to the limit", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await user.click(numberInput());
      await user.paste("0241234567999999");

      expect(value()).toBe("+233241234567");
      expect(numberInput()).toHaveValue("24 123 4567");
    });

    it("ignores letters and symbols", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await user.type(numberInput(), "02a4-1b2 3(4)5.67");

      expect(value()).toBe("+233241234567");
    });

    it("accepts a number at the limit and lets it be edited", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="GH" />);

      await user.type(numberInput(), "0241234567");
      await user.keyboard("{Backspace}{Backspace}");
      expect(value()).toBe("+2332412345");

      await user.type(numberInput(), "89");
      expect(value()).toBe("+233241234589");
    });

    it("trims the number to a country with a shorter limit", async () => {
      const user = userEvent.setup();
      render(<Harness defaultCountry="US" />);

      await user.type(numberInput(), "4165550123");
      expect(value()).toBe("+14165550123");

      await pickCountry(user, "GH");

      expect(value()).toBe("+233416555012");
    });
  });
});

describe.each(harnesses.slice(1))("PhoneNumberInput, %s, driven from outside", (_name, Harness) => {
  it("follows a value set from outside to another country", async () => {
    const user = userEvent.setup();
    render(<Harness defaultCountry="GH" />);

    await user.click(screen.getByRole("button", { name: "set UK" }));

    expectCountryShown("GB");
    expect(numberInput()).toHaveValue("7400 123456");
    expect(value()).toBe("+447400123456");
  });

  it("clears the number when the value is cleared and keeps the country", async () => {
    const user = userEvent.setup();
    render(<Harness defaultCountry="GH" />);

    await pickCountry(user, "NG");
    await user.type(numberInput(), "08031234567");
    await user.click(screen.getByRole("button", { name: "clear" }));

    expect(numberInput()).toHaveValue("");
    expect(value()).toBe("");
    expectCountryShown("NG");
  });

  it("opens on an initial value with its country and number", () => {
    render(<Harness defaultCountry="GH" initial="+2348031234567" />);

    expectCountryShown("NG");
    expect(numberInput()).toHaveValue("803 123 4567");
  });

  it("can be edited after an outside change", async () => {
    const user = userEvent.setup();
    render(<Harness defaultCountry="GH" />);

    await user.click(screen.getByRole("button", { name: "set UK" }));
    await user.type(numberInput(), "9");
    // Already 10 digits, the most a UK number takes, so the extra digit is refused.
    expect(value()).toBe("+447400123456");

    await user.keyboard("{Backspace}");
    await user.type(numberInput(), "7");
    expect(value()).toBe("+447400123457");
  });
});
