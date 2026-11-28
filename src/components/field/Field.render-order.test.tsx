import { Fragment } from "react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button/Button";
import { Input } from "../input/Input";
import { Tooltip } from "../tooltip/Tooltip";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "./Field";

function Row({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

describe("Field control render order", () => {
  it.each(["server", "client"])("keeps static sibling validation on %s render", (mode) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      for (const nested of [false, true]) {
        const field = <Field><FieldControl>{nested ? <div><section><Button>Clear</Button><Input /></section></div> : <div><Button>Clear</Button><Input /></div>}</FieldControl></Field>;

        if (mode === "server") renderToString(field);
        else render(field).unmount();

        expect(errors).not.toHaveBeenCalled();
      }
    } finally {
      errors.mockRestore();
    }
  });

  it.each([
    ["Row", false],
    ["Row", true],
    ["Tooltip", false],
    ["Tooltip", true],
  ])("defers assignment before an opaque %s with children (nested: %s)", (name, nested) => {
    const field = () => {
      const opaque = name === "Row" ? <Row><Input /></Row> : <Tooltip content="Enter your email."><Input type="text" /></Tooltip>;

      return <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <FieldControl><div>{nested ? <Fragment><section>{opaque}</section></Fragment> : opaque}<Button>Clear</Button></div></FieldControl>
        <FieldDescription>Use your work email.</FieldDescription>
        <FieldError>Email is required.</FieldError>
      </Field>;
    };

    const server = render(<div dangerouslySetInnerHTML={{ __html: renderToString(field()) }} />);

    const serverButton = within(server.container).getByRole("button");

    expect(server.container.querySelector("label")?.control).toBeNull();
    expect(serverButton).not.toHaveAttribute("id");
    expect(serverButton).not.toHaveAttribute("aria-invalid");
    expect(serverButton).not.toHaveAttribute("aria-describedby");
    server.unmount();

    render(field());

    const input = screen.getByRole("textbox");
    const button = screen.getByRole("button", { name: "Clear" });

    expect(screen.getByLabelText("Email")).toBe(input);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use your work email. Email is required.");
    expect(button).not.toHaveAttribute("id");
    expect(button).not.toHaveAttribute("aria-invalid");
    expect(button).not.toHaveAttribute("aria-describedby");
  });

  it("keeps a later button's own attributes when assignment is deferred", () => {
    const field = <Field invalid><FieldLabel>Email</FieldLabel><FieldControl><div>
      <Row><Input /></Row>
      <Button id="clear-action" aria-invalid={false} aria-describedby="clear-help">Clear</Button>
    </div></FieldControl><FieldError>Email is required.</FieldError><p id="clear-help">Remove the entered email.</p></Field>;

    const server = render(<div dangerouslySetInnerHTML={{ __html: renderToString(field) }} />);

    const serverButton = within(server.container).getByRole("button");

    expect(serverButton).toHaveAttribute("id", "clear-action");
    expect(serverButton).toHaveAttribute("aria-invalid", "false");
    expect(serverButton).toHaveAccessibleDescription("Remove the entered email.");
    server.unmount();

    render(field);

    const button = screen.getByRole("button", { name: "Clear" });

    expect(button).toHaveAttribute("id", "clear-action");
    expect(button).toHaveAttribute("aria-invalid", "false");
    expect(button).toHaveAccessibleDescription("Remove the entered email.");
    expect(screen.getByLabelText("Email")).toBe(screen.getByRole("textbox"));
  });
});
