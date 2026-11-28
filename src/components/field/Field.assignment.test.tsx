import { Children, Fragment } from "react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button/Button";
import { Input } from "../input/Input";
import { Popover, PopoverTrigger } from "../popover/Popover";
import { Switch } from "../switch/Switch";
import { Tooltip } from "../tooltip/Tooltip";
import { Field, FieldControl, FieldError, FieldLabel } from "./Field";

function OnlyChild({ children }: { children: ReactNode }) {
  return Children.only(children);
}

describe("Field render-time control assignment", () => {
  it.each([
    ["Tooltip", <Tooltip key="tooltip" content="Enter your email."><Input type="text" /></Tooltip>],
    ["Popover trigger", <Popover key="popover"><PopoverTrigger asChild><Input type="text" /></PopoverTrigger></Popover>],
    ["Children.only wrapper", <OnlyChild key="only"><Input /></OnlyChild>],
  ])("preserves the single child of an opaque %s", (_name, control) => {
    const field = <Field invalid><FieldLabel>Email</FieldLabel><FieldControl><div>{control}</div></FieldControl><FieldError>Email is required.</FieldError></Field>;

    expect(() => renderToString(field)).not.toThrow();
    render(field);

    expect(screen.getByLabelText("Email")).toBe(screen.getByRole("textbox"));
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Email is required.");
  });

  it.each([false, true])("keeps the input node, value, focus and ref when the first control changes (nested: %s)", async (nested) => {
    const inputRef = vi.fn();

    const field = (show: boolean) => {
      const input = <Input ref={inputRef} defaultValue="" />;

      return <Field><FieldLabel>Email</FieldLabel><FieldControl><div>
        {show ? <Button>Clear</Button> : null}
        {nested ? <section>{input}</section> : input}
      </div></FieldControl></Field>;
    };

    const { rerender } = render(field(false));

    const input = screen.getByRole("textbox");

    await userEvent.type(input, "saved@example.com");
    inputRef.mockClear();

    for (const show of [true, false]) {
      rerender(field(show));

      expect(screen.getByRole("textbox")).toBe(input);
      expect(input).toHaveValue("saved@example.com");
      expect(input).toHaveFocus();
      expect(inputRef).not.toHaveBeenCalled();
    }
  });

  it("keeps a keyed uncontrolled switch checked and focused when its predecessor is removed", async () => {
    const field = (values: string[], show = false) => (
      <Field><FieldLabel>Delivery</FieldLabel><FieldControl><div>
        {show ? <Button>Options</Button> : null}
        <section>{values.map((value) => <Switch key={value} aria-label={value} defaultChecked={false} />)}</section>
      </div></FieldControl></Field>
    );

    const { rerender } = render(field(["Email", "SMS"]));
    const sms = screen.getByRole("switch", { name: "SMS" });

    await userEvent.click(sms);
    expect(sms).toBeChecked();
    rerender(field(["Email", "SMS"], true));
    expect(screen.getByRole("switch", { name: "SMS" })).toBe(sms);
    rerender(field(["SMS"]));

    expect(screen.getByRole("switch", { name: "SMS" })).toBe(sms);
    expect(sms).toBeChecked();
    expect(sms).toHaveFocus();
  });

  it.each([false, true])("preserves the Input's own invalid state when the Field is valid (wrapped: %s)", (wrapped) => {
    const field = (invalid: boolean) => {
      const input = <Input aria-invalid />;

      return <Field invalid={invalid}><FieldLabel>Email</FieldLabel><FieldControl>{wrapped ? <div>{input}</div> : input}</FieldControl></Field>;
    };

    const { rerender } = render(field(false));
    const input = screen.getByRole("textbox");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveClass("nova-input--invalid");
    rerender(field(true));
    rerender(field(false));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveClass("nova-input--invalid");
  });

  it.each([false, true])("preserves a native control's own invalid state (wrapped: %s)", (wrapped) => {
    const input = <input aria-invalid="true" />;

    render(<Field><FieldLabel>Email</FieldLabel><FieldControl>{wrapped ? <div>{input}</div> : input}</FieldControl></Field>);

    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("assigns attributes through host elements and fragments before hydration", () => {
    const { container } = render(<div dangerouslySetInnerHTML={{ __html: renderToString(
      <Field invalid><FieldLabel>Email</FieldLabel><FieldControl><div><Fragment><section><Input aria-describedby="consumer-hint" /></section></Fragment></div></FieldControl><FieldError>Email is required.</FieldError></Field>,
    ) }} />);

    const input = container.querySelector("input");
    const label = container.querySelector("label");

    expect(label?.control).toBe(input);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input?.getAttribute("aria-describedby")?.split(" ")).toContain("consumer-hint");
    expect(input).toHaveAccessibleDescription("Email is required.");
  });
});
