import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Banner } from "./Banner";

describe("Banner", () => {
  it("renders heading and subtext", () => {
    render(
      <Banner
        heading="Checklist updated"
        subtext="A new version is available for the current cycle."
      />,
    );
    expect(screen.getByText("Checklist updated")).toBeInTheDocument();
    expect(
      screen.getByText("A new version is available for the current cycle."),
    ).toBeInTheDocument();
  });

  it("renders without a heading and promotes the subtext to the main line", () => {
    const { container } = render(<Banner subtext="Licence renews on 1 March." />);
    expect(container.querySelector(".nova-banner__heading")).toBeNull();
    expect(container.querySelector(".nova-banner--headless")).toBeInTheDocument();
    expect(screen.getByText("Licence renews on 1 March.")).toBeInTheDocument();
  });

  it("defaults to the info variant with status role", () => {
    const { container } = render(<Banner heading="Hi" />);
    expect(container.querySelector(".nova-banner--info")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("uses alert role for the danger variant", () => {
    render(<Banner variant="danger" heading="Failed" />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("renders the close button only when onClose is provided", async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Banner heading="Hi" />);
    expect(
      screen.queryByRole("button", { name: "Dismiss" }),
    ).toBeNull();

    rerender(<Banner heading="Hi" onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("is text only: no action slot, no children, no links or buttons", () => {
    render(
      // @ts-expect-error a banner takes no action
      <Banner heading="Hi" subtext="Message" action={<a href="/details">View details</a>}>
        <button type="button">Extra</button>
      </Banner>,
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Hi")).toBeInTheDocument();
    expect(screen.getByText("Message")).toBeInTheDocument();
  });

  it("shows the dismiss button only when it can be dismissed", () => {
    const { rerender } = render(<Banner subtext="Message" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    rerender(<Banner subtext="Message" onClose={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("defaults to the outlined appearance and offers filled", () => {
    const { container, rerender } = render(<Banner heading="Hi" />);
    expect(container.querySelector(".nova-banner--outlined")).toBeInTheDocument();
    rerender(<Banner heading="Hi" appearance="filled" />);
    expect(container.querySelector(".nova-banner--filled")).toBeInTheDocument();
  });

  it("offers no toggle when the subtext fits in two lines", () => {
    render(<Banner heading="Hi" subtext="Short." />);
    expect(screen.queryByRole("button", { name: "Read more" })).toBeNull();
  });

  describe("when the subtext overflows two lines", () => {
    const scroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const client = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");

    beforeEach(() => {
      Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
        configurable: true,
        get() {
          return 90;
        },
      });
      Object.defineProperty(HTMLElement.prototype, "clientHeight", {
        configurable: true,
        get() {
          return 36;
        },
      });
    });

    afterEach(() => {
      if (scroll) Object.defineProperty(HTMLElement.prototype, "scrollHeight", scroll);

      if (client) Object.defineProperty(HTMLElement.prototype, "clientHeight", client);
    });

    it("expands in place and collapses again", async () => {
      const { container } = render(<Banner heading="Hi" subtext="A long subtext." />);
      const more = await screen.findByRole("button", { name: "Read more" });
      expect(more).toHaveAttribute("aria-expanded", "false");
      expect(container.querySelector(".nova-banner__subtext--clamped")).toBeInTheDocument();

      await userEvent.click(more);
      const less = screen.getByRole("button", { name: "Show less" });
      expect(less).toHaveAttribute("aria-expanded", "true");
      expect(container.querySelector(".nova-banner__subtext--clamped")).toBeNull();

      await userEvent.click(less);
      expect(await screen.findByRole("button", { name: "Read more" })).toBeInTheDocument();
    });

    it("takes custom toggle labels", async () => {
      render(
        <Banner heading="Hi" subtext="A long subtext." expandLabel="More" collapseLabel="Less" />,
      );
      await userEvent.click(await screen.findByRole("button", { name: "More" }));
      expect(screen.getByRole("button", { name: "Less" })).toBeInTheDocument();
    });
  });

  it("renders every action beside the dismiss and keeps the accent bar", async () => {
    const pay = vi.fn();
    const onClose = vi.fn();

    const { container } = render(
      <Banner
        variant="warning"
        heading="Fee due"
        onClose={onClose}
        actions={
          <>
            <button type="button">Upload evidence</button>
            <button type="button" onClick={pay}>Pay now</button>
          </>
        }
      />,
    );

    expect(container.querySelector(".nova-banner__accent")).not.toBeNull();

    const buttons = container.querySelectorAll(".nova-banner__actions button");
    expect(Array.from(buttons, (b) => b.textContent || b.getAttribute("aria-label"))).toEqual([
      "Upload evidence",
      "Pay now",
      "Dismiss",
    ]);

    await userEvent.click(screen.getByRole("button", { name: "Pay now" }));
    expect(pay).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Banner ref={ref} heading="Hi" />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});
