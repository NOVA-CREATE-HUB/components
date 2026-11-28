import { renderToString } from "react-dom/server";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "../badge/Badge";
import { Button } from "../button/Button";
import { Input } from "../input/Input";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "./Field";

function EmailInput({ visible = true }: { visible?: boolean }) {
  return visible ? <Input /> : null;
}

describe("Field render-to-DOM handoff", () => {
  it.each([
    [false, undefined],
    [false, false],
    [false, true],
    [true, undefined],
    [true, false],
    [true, true],
  ])("restores a speculative action's own attributes (native: %s, own invalid: %s)", (native, ownInvalid) => {
    const action = native
      ? <button id="clear-action" aria-invalid={ownInvalid} aria-describedby="clear-help">Clear</button>
      : <Button id="clear-action" aria-invalid={ownInvalid} aria-describedby="clear-help">Clear</Button>;

    const field = (invalid: boolean) => <Field invalid={invalid}>
      <FieldLabel>Email</FieldLabel>
      <FieldControl><div><EmailInput />{action}</div></FieldControl>
      <FieldDescription>Use your work email.</FieldDescription>
      <FieldError>{invalid ? "Email is required." : null}</FieldError>
      <p id="clear-help">Remove the entered email.</p>
    </Field>;

    const { rerender } = render(field(true));
    const button = screen.getByRole("button", { name: "Clear" });

    for (const invalid of [true, false, true]) {
      rerender(field(invalid));

      expect(screen.getByLabelText("Email")).toBe(screen.getByRole("textbox"));
      expect(button).toHaveAttribute("id", "clear-action");
      expect(button).toHaveAccessibleDescription("Remove the entered email.");

      if (ownInvalid === undefined) expect(button).not.toHaveAttribute("aria-invalid");
      else expect(button).toHaveAttribute("aria-invalid", String(ownInvalid));
    }
  });

  it("restores an action when a childless app control appears after mount", () => {
    const field = (visible: boolean) => <Field invalid>
      <FieldLabel>Email</FieldLabel>
      <FieldControl><div><EmailInput visible={visible} /><Button id="clear-action" aria-invalid={false} aria-describedby="clear-help">Clear</Button></div></FieldControl>
      <FieldError>Email is required.</FieldError>
      <p id="clear-help">Remove the entered email.</p>
    </Field>;

    const { container, rerender } = render(field(true));
    const button = container.querySelector("button");

    for (const visible of [false, true, false, true]) {
      rerender(field(visible));

      expect(container.querySelector("button")).toBe(button);

      if (!visible) {
        expect(screen.getByLabelText("Email")).toBe(button);
        expect(button).toHaveAttribute("aria-invalid", "true");
      } else {
        expect(screen.getByLabelText("Email")).toBe(screen.getByRole("textbox"));
        expect(button).toHaveAttribute("id", "clear-action");
        expect(button).toHaveAttribute("aria-invalid", "false");
        expect(button).toHaveAccessibleDescription("Remove the entered email.");
      }
    }
  });

  it.each([
    ["text", "New"],
    ["number", 17],
    ["text array", ["New", " ", "record"]],
  ])("keeps a wrapped input labelled before hydration after a text-only Badge (%s)", (_name, text) => {
    const server = render(<div dangerouslySetInnerHTML={{ __html: renderToString(
      <Field invalid><FieldLabel>Email</FieldLabel><FieldControl><div><Badge variant="info">{text}</Badge><Input /></div></FieldControl><FieldError>Email is required.</FieldError></Field>,
    ) }} />);

    const input = within(server.container).getByLabelText("Email");

    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Email is required.");
    expect(server.container.querySelector(".nova-badge")).not.toHaveAttribute("id");
  });
});
