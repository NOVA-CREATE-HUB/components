import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { createRef, memo, useState } from "react";
import type { SVGProps } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Input } from "../input/Input";
import { StatIcon } from "../stat-icon/StatIcon";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "./Field";

// A minifier removes function names; neither this icon nor its memo wrapper has a displayName.
const MinifiedIcon = memo((props: SVGProps<SVGSVGElement>) => <svg {...props} />);

describe("Field", () => {
  it("associates the label with the control", () => {
    render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <FieldControl>
          <Input type="email" />
        </FieldControl>
      </Field>,
    );

    const input = screen.getByLabelText("Email");
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute("id");
  });

  it("wires aria-describedby for description and error", async () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <FieldControl>
          <Input type="email" />
        </FieldControl>
        <FieldDescription>We will never share your email.</FieldDescription>
        <FieldError>Email is required</FieldError>
      </Field>,
    );

    const input = screen.getByLabelText("Email");

    await waitFor(() => {
      const describedBy = input.getAttribute("aria-describedby");
      expect(describedBy).toBeTruthy();
      expect(describedBy?.split(" ")).toHaveLength(2);
    });

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("We will never share your email.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
  });

  it("does not render empty description or error", () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldControl>
          <Input />
        </FieldControl>
        <FieldDescription>{null}</FieldDescription>
        <FieldError>{undefined}</FieldError>
      </Field>,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["a Phosphor icon", <MagnifyingGlassIcon key="icon" data-testid="icon" />],
    ["a plain svg", <svg key="icon" data-testid="icon" />],
    ["an unnamed memo icon", <MinifiedIcon key="icon" data-testid="icon" />],
    ["a memoized Phosphor icon", (() => {
      const Icon = memo(MagnifyingGlassIcon);

      return <Icon key="icon" data-testid="icon" />;
    })()],
    ["a StatIcon", <span key="icon" data-testid="icon"><StatIcon icon={MagnifyingGlassIcon} /></span>],
  ])("gives the input, not %s before it, the label and invalid state", (_, icon) => {
    render(
      <Field invalid>
        <FieldLabel>Search</FieldLabel>
        <FieldControl>
          <div>
            {icon}
            <Input />
          </div>
        </FieldControl>
        <FieldError>Search is required</FieldError>
      </Field>,
    );

    const input = screen.getByLabelText("Search");

    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("icon")).not.toHaveAttribute("id");
    expect(screen.getByTestId("icon")).not.toHaveAttribute("aria-invalid");
  });

  it("keeps the label on the first control when a native button follows it", () => {
    render(
      <Field>
        <FieldLabel>Amount</FieldLabel>
        <FieldControl>
          <div>
            <Input />
            <button type="button">Clear</button>
          </div>
        </FieldControl>
      </Field>,
    );

    expect(screen.getByLabelText("Amount").tagName).toBe("INPUT");
    expect(screen.getByRole("button", { name: "Clear" })).not.toHaveAttribute("id");
  });

  it("gives a widget-role container the field's id and invalid state", () => {
    render(
      <Field invalid>
        <FieldLabel>Audience</FieldLabel>
        <FieldControl>
          <div>
            <MagnifyingGlassIcon />
            <div role="radiogroup" data-testid="group">
              <input type="radio" name="audience" aria-label="Internal" />
            </div>
          </div>
        </FieldControl>
      </Field>,
    );

    const group = screen.getByLabelText("Audience");

    expect(group).toBe(screen.getByRole("radiogroup", { name: "Audience" }));
    expect(group).toHaveAttribute("id", screen.getByText("Audience").getAttribute("for"));
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("radio", { name: "Internal" })).not.toHaveAttribute("aria-invalid");
  });

  it.each(["combobox", "switch", "button", "textbox"])("names a direct %s widget with its label", (role) => {
    render(
      <Field invalid>
        <FieldLabel id="widget-label">Setting</FieldLabel>
        <FieldControl><div role={role} tabIndex={0} /></FieldControl>
        <FieldError>A setting is required</FieldError>
      </Field>,
    );

    const control = screen.getByLabelText("Setting");

    expect(control).toBe(screen.getByRole(role, { name: "Setting" }));
    expect(control).toHaveAttribute("aria-labelledby", "widget-label");
    expect(control).toHaveAccessibleDescription("A setting is required");
    expect(control).toHaveAttribute("aria-invalid", "true");
  });

  it("skips hidden inputs and hidden subtrees before the visible control", () => {
    render(
      <Field>
        <FieldLabel>Visible</FieldLabel>
        <FieldControl>
          <div>
            <input type="hidden" />
            <span aria-hidden="true"><input /></span>
            <span hidden><input /></span>
            <Input />
          </div>
        </FieldControl>
      </Field>,
    );

    expect(screen.getByLabelText("Visible")).toBe(screen.getByRole("textbox"));
  });

  it("keeps wrapper refs and classes and merges the control's description", () => {
    const wrapper = createRef<HTMLDivElement>();

    render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <FieldControl className="field-control">
          <div ref={wrapper} className="consumer-wrapper">
            <MinifiedIcon />
            <Input aria-describedby="external-help" />
          </div>
        </FieldControl>
        <FieldDescription>Use a work address.</FieldDescription>
        <p id="external-help">We send a verification email.</p>
      </Field>,
    );

    expect(wrapper.current).toHaveClass("field-control", "consumer-wrapper");
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("We send a verification email. Use a work address.");
  });

  it("labels a control inserted by a child after mounting", async () => {
    function DelayedControl() {
      const [ready, setReady] = useState(false);

      return ready ? <Input /> : <button type="button" onClick={() => setReady(true)}>Continue</button>;
    }

    render(
      <Field invalid>
        <FieldLabel>Answer</FieldLabel>
        <FieldControl><div><MinifiedIcon /><DelayedControl /></div></FieldControl>
        <FieldError>Answer is required</FieldError>
      </Field>,
    );

    await userEvent.click(screen.getByRole("button"));

    await waitFor(() => {
      expect(screen.getByLabelText("Answer")).toBe(screen.getByRole("textbox"));
      expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    });
  });

  it("keeps field descriptions when a child updates its own attributes", async () => {
    function DescribedInput() {
      const [changed, setChanged] = useState(false);

      return <input aria-describedby={changed ? "changed-help" : "initial-help"} onChange={() => setChanged(true)} />;
    }

    render(
      <Field invalid>
        <FieldLabel>Code</FieldLabel>
        <FieldControl><div><DescribedInput /></div></FieldControl>
        <FieldError>Code is required</FieldError>
        <p id="initial-help">Original help.</p>
        <p id="changed-help">Updated help.</p>
      </Field>,
    );

    await userEvent.type(screen.getByLabelText("Code"), "x");

    await waitFor(() => expect(screen.getByLabelText("Code")).toHaveAccessibleDescription("Updated help. Code is required"));
  });

  it("supports fragments without putting the label on an icon", () => {
    render(
      <Field>
        <FieldLabel>Fragment field</FieldLabel>
        <FieldControl><><MinifiedIcon /><Input /></></FieldControl>
      </Field>,
    );

    expect(screen.getByLabelText("Fragment field")).toBe(screen.getByRole("textbox"));
  });

  it("clears the field's validation attributes when its error is removed", () => {
    function ValidatedField({ invalid }: { invalid: boolean }) {
      return <Field invalid={invalid}>
        <FieldLabel>Reference</FieldLabel>
        <FieldControl><div><MinifiedIcon /><Input /></div></FieldControl>
        <FieldError>{invalid ? "Reference is required" : null}</FieldError>
      </Field>;
    }

    const { rerender } = render(<ValidatedField invalid />);

    expect(screen.getByLabelText("Reference")).toHaveAttribute("aria-invalid", "true");
    rerender(<ValidatedField invalid={false} />);
    expect(screen.getByLabelText("Reference")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Reference")).not.toHaveAttribute("aria-describedby");
  });

  it("wires a field inside a hidden parent before that parent is revealed", () => {
    render(
      <div hidden>
        <Field>
          <FieldLabel>Hidden panel field</FieldLabel>
          <FieldControl><div><Input /></div></FieldControl>
        </Field>
      </div>,
    );

    expect(screen.getByLabelText("Hidden panel field").tagName).toBe("INPUT");
  });

  it("does not repeat an explicit widget label reference", () => {
    render(
      <Field>
        <FieldLabel id="shared-label">Enabled</FieldLabel>
        <FieldControl><div role="switch" aria-labelledby="shared-label" /></FieldControl>
      </Field>,
    );

    expect(screen.getByRole("switch")).toHaveAccessibleName("Enabled");
    expect(screen.getByRole("switch")).toHaveAttribute("aria-labelledby", "shared-label");
  });

  it("looks inside a structural role container for the control", () => {
    render(
      <Field>
        <FieldLabel>Phone</FieldLabel>
        <FieldControl>
          <div role="group" data-testid="group">
            <span aria-hidden="true">+233</span>
            <Input />
          </div>
        </FieldControl>
      </Field>,
    );

    expect(screen.getByLabelText("Phone").tagName).toBe("INPUT");
    expect(screen.getByTestId("group")).not.toHaveAttribute("id");
  });
});
