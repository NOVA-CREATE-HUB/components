import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageBanner } from "./PageBanner";

describe("PageBanner", () => {
  it("renders title, description, icon and action", () => {
    const { container } = render(
      <PageBanner
        icon={<svg data-testid="icon" />}
        title="Appointments are made outside LEATS"
        description="Use the Governance portal."
        action={<a href="/gov">Open portal</a>}
      />,
    );

    expect(screen.getByText("Appointments are made outside LEATS")).toBeInTheDocument();
    expect(screen.getByText("Use the Governance portal.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open portal" })).toBeInTheDocument();
    expect(container.querySelector(".nova-page-banner__icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("omits the icon, description and action when not given", () => {
    const { container } = render(<PageBanner title="Hi" />);
    expect(container.querySelector(".nova-page-banner__icon")).toBeNull();
    expect(container.querySelector(".nova-page-banner__description")).toBeNull();
    expect(container.querySelector(".nova-page-banner__action")).toBeNull();
  });

  it("merges classNames and forwards ref and props", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <PageBanner ref={ref} title="Hi" className="extra" classNames={{ title: "t" }} data-testid="pb" />,
    );
    expect(ref.current).toBe(screen.getByTestId("pb"));
    expect(ref.current).toHaveClass("nova-page-banner", "extra");
    expect(screen.getByText("Hi")).toHaveClass("nova-page-banner__title", "t");
  });
});
