import { memo } from "react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Input } from "../input/Input";
import { Button } from "../button/Button";
import type { InputHTMLAttributes } from "react";
import { Combobox } from "../combobox/Combobox";
import { DateSelector } from "../date-selector/DateSelector";
import { DateRangeSelector } from "../date-range-selector/DateRangeSelector";
import { TimeSelector } from "../time-selector/TimeSelector";
import { OtpInput } from "../otp-input/OtpInput";
import { PhoneNumberInput } from "../phone-number-input/PhoneNumberInput";
import { Radio } from "../radio-group/Radio";
import { RadioGroup } from "../radio-group/RadioGroup";
import { Textarea } from "../textarea/Textarea";
import { UploadField } from "../upload-field/UploadField";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "./Field";

const AnonymousIcon = memo(() => <svg aria-hidden="true" />);

function serverMarkup(children: ReactNode) {
  return render(<div dangerouslySetInnerHTML={{ __html: renderToString(children) }} />).container;
}

describe("Field control contract", () => {
  it("keeps wrapped UploadField invalid styling and native validation attributes", () => {
    const { container, rerender } = render(
      <Field invalid>
        <FieldLabel>Evidence</FieldLabel>
        <FieldControl><div><UploadField aria-label="Upload evidence" /></div></FieldControl>
        <FieldError>Evidence is required.</FieldError>
      </Field>,
    );

    expect(container.querySelector(".nova-upload-field")).toHaveClass("nova-upload-field--invalid");
    expect(screen.getByLabelText("Evidence")).toHaveAttribute("type", "file");
    expect(screen.getByLabelText("Evidence")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Evidence")).toHaveAccessibleDescription("Evidence is required.");

    rerender(<Field><FieldLabel>Evidence</FieldLabel><FieldControl><div><UploadField aria-label="Upload evidence" /></div></FieldControl></Field>);
    expect(container.querySelector(".nova-upload-field")).not.toHaveClass("nova-upload-field--invalid");
  });

  it("marks every wrapped OTP cell invalid", () => {
    render(<Field invalid><FieldLabel>Verification code</FieldLabel><FieldControl><div><OtpInput length={4} /></div></FieldControl></Field>);

    const cells = screen.getAllByRole("textbox");

    expect(cells).toHaveLength(4);

    for (const cell of cells) {
      expect(cell).toHaveAttribute("aria-invalid", "true");
      expect(cell).toHaveClass("nova-input--invalid");
    }

    expect(screen.getByLabelText("Verification code")).toBe(cells[0]);
  });

  it("keeps the counted textarea's invalid classes", () => {
    const { container } = render(<Field invalid><FieldLabel>Note</FieldLabel><FieldControl><div><Textarea showCount /></div></FieldControl></Field>);

    expect(screen.getByLabelText("Note")).toHaveClass("nova-textarea--invalid");
    expect(container.querySelector(".nova-textarea-group")).toHaveClass("nova-textarea-group--invalid");
  });

  it("keeps the rich editor's invalid class and accessible name", async () => {
    const { container } = render(<Field invalid><FieldLabel>Policy</FieldLabel><FieldControl><div><Textarea richText /></div></FieldControl><FieldError>Policy is required.</FieldError></Field>);

    const editor = await screen.findByRole("textbox", { name: "Policy" });

    expect(editor).toHaveAttribute("aria-invalid", "true");
    expect(container.querySelector(".nova-rich-text")).toHaveClass("nova-rich-text--invalid");
    expect(editor).toHaveAccessibleDescription("Policy is required.");
  });

  it.each([false, true])("labels the phone input rather than its prefix button (wrapped: %s)", async (wrapped) => {
    const phone = <PhoneNumberInput />;

    render(<Field invalid><FieldLabel>Phone</FieldLabel><FieldControl>{wrapped ? <div>{phone}</div> : phone}</FieldControl><FieldDescription>Include your mobile number.</FieldDescription><FieldError>Phone is required.</FieldError></Field>);

    const input = screen.getByLabelText("Phone");

    expect(input).toHaveAttribute("type", "tel");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Include your mobile number. Phone is required.");
    await userEvent.click(screen.getByText("Phone"));
    expect(input).toHaveFocus();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it.each([false, true])("names the library RadioGroup (wrapped: %s)", (wrapped) => {
    const group = <RadioGroup><Radio value="internal" label="Internal" /><Radio value="public" label="Public" /></RadioGroup>;

    render(<Field invalid><FieldLabel id="audience-label">Audience</FieldLabel><FieldControl>{wrapped ? <div>{group}</div> : group}</FieldControl><FieldError>Choose an audience.</FieldError></Field>);

    const control = screen.getByLabelText("Audience");

    expect(control).toBe(screen.getByRole("radiogroup", { name: "Audience" }));
    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAccessibleDescription("Choose an audience.");
  });

  it("renders the wrapped Input's label association and invalid state before hydration", () => {
    const MemoInput = memo(Input);

    const container = serverMarkup(
      <Field invalid><FieldLabel>Email</FieldLabel><FieldControl><div><AnonymousIcon /><MemoInput /></div></FieldControl><FieldError>Email is required.</FieldError></Field>,
    );

    const input = within(container).getByLabelText("Email");

    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveClass("nova-input--invalid");
    expect(input).toHaveAccessibleDescription("Email is required.");
    expect(container.querySelector("svg")).not.toHaveAttribute("id");
  });

  it("renders a RadioGroup's custom field label before hydration", () => {
    const container = serverMarkup(<Field><FieldLabel id="server-label">Audience</FieldLabel><FieldControl><RadioGroup><Radio value="internal" label="Internal" /></RadioGroup></FieldControl></Field>);

    expect(within(container).getByRole("radiogroup", { name: "Audience" })).toHaveAttribute("aria-labelledby", "server-label");
  });

  it.each([
    ["Date", <DateSelector key="date" />],
    ["Date range", <DateRangeSelector key="range" />],
    ["Time", <TimeSelector key="time" />],
    ["Owner", <Combobox key="owner" aria-label="Owner" options={[]} value={null} onValueChange={() => {}} />],
  ])("renders the wrapped %s control's label before hydration", (label, control) => {
    const container = serverMarkup(<Field invalid><FieldLabel>{label}</FieldLabel><FieldControl><div><AnonymousIcon />{control}</div></FieldControl></Field>);

    const controlElement = within(container).getByLabelText(label);

    expect(controlElement).toHaveAttribute("aria-invalid", "true");
    expect(controlElement).toHaveAttribute("id", within(container).getByText(label, { selector: "label" }).getAttribute("for"));
  });

  it("keeps an outer field from claiming a nested field's control", () => {
    const view = render(
      <Field><FieldLabel>Outer</FieldLabel><FieldControl><div>
        <Field><FieldLabel>Inner</FieldLabel><FieldControl><div><Input /></div></FieldControl></Field>
      </div></FieldControl></Field>,
    );

    try {
      expect(screen.getByLabelText("Inner")).toBe(screen.getByRole("textbox"));
      const label = screen.getByText<HTMLLabelElement>("Outer");
      expect(label.control).toBeNull();
    } finally {
      // Disconnect observers before this test yields even when ownership is broken.
      view.unmount();
    }
  });

  it("keeps one label target when an opaque control precedes a known button", () => {
    function ConsumerInput(props: InputHTMLAttributes<HTMLInputElement>) {
      return <input {...props} />;
    }

    const { container } = render(<Field><FieldLabel>Custom input</FieldLabel><FieldControl><div><ConsumerInput /><Button>Clear</Button></div></FieldControl></Field>);
    const input = screen.getByRole("textbox");

    expect(screen.getByLabelText("Custom input")).toBe(input);
    expect(container.querySelectorAll(`[id="${input.id}"]`)).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Clear" })).not.toHaveAttribute("id");
  });

  it("does not describe a control with a hint an opaque component does not render", () => {
    function HiddenHint({ children: _children }: { children: ReactNode }) {
      return null;
    }

    render(<Field><FieldLabel>Email</FieldLabel><FieldControl><Input /></FieldControl><HiddenHint><FieldDescription>Not rendered.</FieldDescription></HiddenHint></Field>);

    expect(screen.queryByText("Not rendered.")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-describedby");
  });

  it.each([false, true])("preserves a RadioGroup's explicit accessible name (wrapped: %s)", (wrapped) => {
    const group = <RadioGroup aria-label="Delivery preference"><Radio value="email" label="Email" /></RadioGroup>;

    render(<Field><FieldLabel>Contact</FieldLabel><FieldControl>{wrapped ? <div>{group}</div> : group}</FieldControl></Field>);

    expect(screen.getByRole("radiogroup")).toHaveAccessibleName("Delivery preference");
  });
});
