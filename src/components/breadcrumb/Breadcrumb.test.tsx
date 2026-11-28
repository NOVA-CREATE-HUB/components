import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Breadcrumb,
  BreadcrumbBack,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./Breadcrumb";

function renderBreadcrumbTrail({
  classNames,
  className,
}: {
  classNames?: { root?: string };
  className?: string;
} = {}) {
  return render(
    <Breadcrumb classNames={classNames} className={className}>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="/settings">Settings</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Profile</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>,
  );
}

describe("Breadcrumb", () => {
  it("renders navigation landmark with default aria-label", () => {
    renderBreadcrumbTrail();

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toHaveClass("nova-breadcrumb");
  });

  it("exposes aria-current on the current page", () => {
    renderBreadcrumbTrail();

    const currentPage = screen.getByText("Profile");
    expect(currentPage).toHaveAttribute("aria-current", "page");
    expect(currentPage).toHaveClass("nova-breadcrumb__page");
  });

  it("renders links with breadcrumb link styles", () => {
    renderBreadcrumbTrail();

    expect(screen.getByRole("link", { name: "Home" })).toHaveClass(
      "nova-breadcrumb__link",
    );
    expect(screen.getByRole("link", { name: "Settings" })).toHaveClass(
      "nova-breadcrumb__link",
    );
  });

  it("merges classes onto child when BreadcrumbLink uses asChild", () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild href="/reports">
              <a href="/reports" className="child-link">
                Reports
              </a>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );

    const link = screen.getByRole("link", { name: "Reports" });
    expect(link).toHaveClass("nova-breadcrumb__link");
    expect(link).toHaveClass("child-link");
  });

  it("renders separator as aria-hidden with default chevron", () => {
    const { container } = renderBreadcrumbTrail();

    const separators = container.querySelectorAll(".nova-breadcrumb__separator");
    expect(separators).toHaveLength(2);
    separators.forEach((separator) => {
      expect(separator).toHaveAttribute("aria-hidden", "true");
      expect(separator).toHaveAttribute("role", "presentation");
    });
  });

  it("merges className and classNames without dropping base classes", () => {
    renderBreadcrumbTrail({
      classNames: { root: "custom-root" },
      className: "extra-root",
    });

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toHaveClass("nova-breadcrumb", "custom-root", "extra-root");
  });

  it("puts Back at the start of the trail as a button, and calls back when pressed", async () => {
    const onBack = vi.fn();
    render(
      <Breadcrumb>
        <BreadcrumbBack onClick={onBack} />
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>Ticket</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );

    await userEvent.setup().click(screen.getByRole("button", { name: "Back" }));

    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" }).firstElementChild).toHaveClass("nova-breadcrumb__back");
  });

  it("reads light over a photograph with the on-photo tone", () => {
    render(
      <Breadcrumb tone="on-photo">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>Ticket</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveClass("nova-breadcrumb--on-photo");
  });

  it("draws a collapsed trail's ellipsis light over a photograph, as the rest of the trail", () => {
    render(
      <Breadcrumb tone="on-photo">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbEllipsis data-testid="ellipsis" />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Ticket</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );

    expect(getComputedStyle(screen.getByTestId("ellipsis")).color).toMatch(/255,\s*255,\s*255/);
  });
});
