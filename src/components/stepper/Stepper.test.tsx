import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Step, StepLabel, Stepper } from ".";

function renderStepper({
  value = 2,
  clickable = false,
  onValueChange,
}: {
  value?: number;
  clickable?: boolean;
  onValueChange?: (v: number) => void;
} = {}) {
  return render(
    <Stepper value={value} clickable={clickable} onValueChange={onValueChange}>
      <Step value={1}>
        <StepLabel>Upload Document</StepLabel>
      </Step>
      <Step value={2}>
        <StepLabel>Select header row</StepLabel>
      </Step>
      <Step value={3}>
        <StepLabel>Validate data</StepLabel>
      </Step>
    </Stepper>,
  );
}

describe("Stepper", () => {
  it("renders an ordered list of steps", () => {
    renderStepper();

    const list = screen.getByRole("list");
    expect(list).toHaveClass("nova-stepper");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("merges classNames and className on the root", () => {
    render(
      <Stepper value={1} classNames={{ root: "custom-root" }} className="extra">
        <Step value={1}>
          <StepLabel>One</StepLabel>
        </Step>
      </Stepper>,
    );

    expect(screen.getByRole("list")).toHaveClass(
      "nova-stepper",
      "custom-root",
      "extra",
    );
  });

  it("filters out non-Step children", () => {
    render(
      <Stepper value={1}>
        <div data-testid="invalid">Not a step</div>
        <Step value={1} data-testid="valid">
          <StepLabel>One</StepLabel>
        </Step>
      </Stepper>,
    );

    expect(screen.queryByTestId("invalid")).not.toBeInTheDocument();
    expect(screen.getByTestId("valid")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("exposes forwardRef on the root", () => {
    const ref = createRef<HTMLOListElement>();

    render(
      <Stepper value={1} ref={ref}>
        <Step value={1}>
          <StepLabel>One</StepLabel>
        </Step>
      </Stepper>,
    );

    expect(ref.current).toBeInstanceOf(HTMLOListElement);
  });
});

describe("Step state", () => {
  it("marks steps before value as complete", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveClass("nova-stepper__item--complete");
  });

  it("marks the active step and sets aria-current", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveClass("nova-stepper__item--active");
    // A static step has no focusable child, so the <li> carries the state.
    expect(items[1]).toHaveAttribute("aria-current", "step");
  });

  it("puts aria-current on the button, not the <li>, when the step is clickable", () => {
    renderStepper({ value: 2, clickable: true, onValueChange: vi.fn() });

    const items = screen.getAllByRole("listitem");
    expect(items[1]).not.toHaveAttribute("aria-current");
    // DS-04: tab focus lands on the button, so that is where the screen reader
    // must hear "current step".
    expect(screen.getByRole("button", { name: "Go to step 2" })).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("marks steps after value as upcoming", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    expect(items[2]).toHaveClass("nova-stepper__item--upcoming");
  });

  it("shows the step number for incomplete steps", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    // active step (2) shows its number
    expect(items[1].querySelector(".nova-stepper__number")).toHaveTextContent("2");
    // upcoming step (3) shows its number
    expect(items[2].querySelector(".nova-stepper__number")).toHaveTextContent("3");
  });

  it("shows a check icon for complete steps and hides the number", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    const completeMarker = items[0].querySelector(".nova-stepper__marker");
    expect(completeMarker?.querySelector(".nova-stepper__check")).toBeInTheDocument();
    expect(items[0].querySelector(".nova-stepper__number")).toHaveClass(
      "nova-stepper__number--hidden",
    );
  });

  it("renders a connector on every step except the last", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    expect(items[0].querySelector(".nova-stepper__connector")).toBeInTheDocument();
    expect(items[1].querySelector(".nova-stepper__connector")).toBeInTheDocument();
    expect(items[2].querySelector(".nova-stepper__connector")).toBeNull();
  });

  it("fills the connector of a completed step", () => {
    renderStepper({ value: 2 });

    const items = screen.getAllByRole("listitem");
    const completeFill = items[0].querySelector(".nova-stepper__connector-fill");
    const activeFill = items[1].querySelector(".nova-stepper__connector-fill");
    expect(completeFill).toHaveClass("nova-stepper__connector-fill--visible");
    expect(activeFill).not.toHaveClass("nova-stepper__connector-fill--visible");
  });

  it("exposes forwardRef on Step", () => {
    const ref = createRef<HTMLLIElement>();

    render(
      <Stepper value={1}>
        <Step value={1} ref={ref}>
          <StepLabel>One</StepLabel>
        </Step>
      </Stepper>,
    );

    expect(ref.current).toBeInstanceOf(HTMLLIElement);
  });

  it("merges classNames on Step parts", () => {
    render(
      <Stepper value={2}>
        <Step
          value={1}
          data-testid="item"
          classNames={{
            root: "item-root",
            marker: "item-marker",
            connector: "item-connector",
          }}
        >
          <StepLabel>One</StepLabel>
        </Step>
        <Step value={2}>
          <StepLabel>Two</StepLabel>
        </Step>
      </Stepper>,
    );

    const item = screen.getByTestId("item");
    expect(item).toHaveClass("item-root");
    expect(item.querySelector(".nova-stepper__marker")).toHaveClass("item-marker");
    expect(item.querySelector(".nova-stepper__connector")).toHaveClass(
      "item-connector",
    );
  });
});

describe("Step clickable", () => {
  it("renders a button for each step when clickable", () => {
    renderStepper({ clickable: true });

    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("does not render buttons when not clickable", () => {
    renderStepper({ clickable: false });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("calls onValueChange with the step value when clicked", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderStepper({ clickable: true, value: 2, onValueChange });

    await user.click(screen.getByRole("button", { name: "Go to step 1" }));

    expect(onValueChange).toHaveBeenCalledWith(1);
  });

  it("does not render a button for a disabled step", () => {
    render(
      <Stepper value={2} clickable>
        <Step value={1}>
          <StepLabel>One</StepLabel>
        </Step>
        <Step value={2} disabled data-testid="disabled">
          <StepLabel>Two</StepLabel>
        </Step>
      </Stepper>,
    );

    const disabledItem = screen.getByTestId("disabled");
    expect(disabledItem).toHaveClass("nova-stepper__item--disabled");
    expect(disabledItem.querySelector("button")).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});

describe("StepLabel", () => {
  it("renders children in a span with the label class", () => {
    render(
      <Stepper value={1}>
        <Step value={1}>
          <StepLabel data-testid="lbl">Upload Document</StepLabel>
        </Step>
      </Stepper>,
    );

    const lbl = screen.getByTestId("lbl");
    expect(lbl.tagName).toBe("SPAN");
    expect(lbl).toHaveClass("nova-stepper__label");
    expect(lbl).toHaveTextContent("Upload Document");
  });

  it("merges classNames and className", () => {
    render(
      <Stepper value={1}>
        <Step value={1}>
          <StepLabel
            classNames={{ root: "lbl-extra" }}
            className="lbl-more"
            data-testid="lbl"
          >
            One
          </StepLabel>
        </Step>
      </Stepper>,
    );

    expect(screen.getByTestId("lbl")).toHaveClass(
      "nova-stepper__label",
      "lbl-extra",
      "lbl-more",
    );
  });

  it("exposes forwardRef", () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <Stepper value={1}>
        <Step value={1}>
          <StepLabel ref={ref}>One</StepLabel>
        </Step>
      </Stepper>,
    );

    expect(ref.current).toBeInstanceOf(HTMLSpanElement);
  });
});

describe("Stepper namespace", () => {
  it("exposes Step and StepLabel as static members", () => {
    expect(Stepper.Step).toBe(Step);
    expect(Stepper.StepLabel).toBe(StepLabel);
  });
});

describe("Step outside a Stepper", () => {
  it("throws a clear error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() =>
      render(
        <Step value={1}>
          <StepLabel>One</StepLabel>
        </Step>,
      ),
    ).toThrow(/Step must be used within a Stepper/);

    spy.mockRestore();
  });

  describe("workflow variant", () => {
    function renderWorkflow(value: number, extra: Partial<React.ComponentProps<typeof Stepper>> = {}) {
      return render(
        <Stepper variant="workflow" value={value} aria-label="Workflow" {...extra}>
          <Step value={1} icon={<svg data-testid="icon-1" />} description="From the system">
            <StepLabel>Transfers in</StepLabel>
          </Step>
          <Step value={2} icon={<svg data-testid="icon-2" />} description="Completeness only">
            <StepLabel>Validates</StepLabel>
          </Step>
          <Step value={3} icon={<svg data-testid="icon-3" />} description="To the tribunal">
            <StepLabel>Assigned</StepLabel>
          </Step>
        </Stepper>,
      );
    }

    it("adds the workflow class and shows the icon in every marker", () => {
      const { container } = renderWorkflow(2);
      expect(container.querySelector("ol")).toHaveClass("nova-stepper--workflow");
      expect(screen.getByTestId("icon-1")).toBeInTheDocument();
      expect(screen.getByTestId("icon-2")).toBeInTheDocument();
      expect(screen.getByTestId("icon-3")).toBeInTheDocument();
      // No numbers or check when an icon is given.
      expect(container.querySelector(".nova-stepper__number")).toBeNull();
      expect(container.querySelector(".nova-stepper__check")).toBeNull();
    });

    it("drops the subtext of a complete step and prints nothing in its place", () => {
      renderWorkflow(2);
      expect(screen.queryByText("Done")).toBeNull();
      expect(screen.queryByText("From the system")).toBeNull();
      expect(screen.getByText("Completeness only")).toBeInTheDocument();
      expect(screen.getByText("To the tribunal")).toBeInTheDocument();
    });

    it("takes a custom doneLabel for all steps or one", () => {
      renderWorkflow(3, { doneLabel: "Finished" });
      expect(screen.getAllByText("Finished")).toHaveLength(2);
    });

    it("falls back to the number when a workflow step has no icon", () => {
      const { container } = render(
        <Stepper variant="workflow" value={1}>
          <Step value={1}>
            <StepLabel>Only</StepLabel>
          </Step>
        </Stepper>,
      );

      expect(container.querySelector(".nova-stepper__number")).toHaveTextContent("1");
    });

    it("renders the subtext in the default variant too, and never swaps it for Done", () => {
      render(
        <Stepper value={2}>
          <Step value={1} description="Application details">
            <StepLabel>One</StepLabel>
          </Step>
          <Step value={2}>
            <StepLabel>Two</StepLabel>
          </Step>
        </Stepper>,
      );
      expect(screen.getByText("Application details")).toBeInTheDocument();
      expect(screen.queryByText("Done")).toBeNull();
    });
  });

  describe("size and connectors", () => {
    it("sets the marker size from the size prop", () => {
      render(
        <Stepper value={1} size="lg">
          <Step value={1}>
            <StepLabel>One</StepLabel>
          </Step>
        </Stepper>,
      );
      expect(screen.getByRole("list")).toHaveClass("nova-stepper--lg");
    });

    it("leaves size classes off when none is given", () => {
      renderStepper();
      expect(screen.getByRole("list").className).not.toMatch(/nova-stepper--(sm|md|lg)/);
    });

    it("draws the lines between steps by default", () => {
      const { container } = renderStepper();
      expect(container.querySelectorAll(".nova-stepper__connector")).toHaveLength(2);
    });

    it("draws no lines when connectors is off", () => {
      const { container } = render(
        <Stepper value={2} connectors={false}>
          <Step value={1}>
            <StepLabel>One</StepLabel>
          </Step>
          <Step value={2}>
            <StepLabel>Two</StepLabel>
          </Step>
        </Stepper>,
      );

      expect(container.querySelectorAll(".nova-stepper__connector")).toHaveLength(0);
      expect(screen.getByRole("list")).toHaveClass("nova-stepper--bare");
    });
  });
});
