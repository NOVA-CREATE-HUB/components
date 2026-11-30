import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ErrorScreen } from "../error-screen/ErrorScreen";
import { LoginScreen } from "../login-screen/LoginScreen";
import { NovaLogo } from "../nova-logo/NovaLogo";
import { Sidebar, SidebarFooter, SidebarProvider } from "../sidebar";
import { BrandProvider, NOVA_BRAND, resolveBrand, useBrand } from "./BrandProvider";

const ACME = { name: "Acme Health", seal: "/acme-seal.png", lockup: { light: "/acme-dark-text.png", dark: "/acme-white-text.png" } };

function BrandName() {
  return <span>{useBrand().name}</span>;
}

describe("resolveBrand", () => {
  it("keeps NOVA CREATE HUB when nothing is set", () => {
    expect(resolveBrand({})).toEqual(NOVA_BRAND);
  });

  it("uses one URL for every surface", () => {
    expect(resolveBrand({ name: "Acme", seal: "/s.png" }).seal).toEqual({ light: "/s.png", dark: "/s.png", photo: "/s.png" });
  });

  it("fills a missing surface from the nearest one", () => {
    expect(resolveBrand({ seal: { light: "/l.png" } }).seal).toEqual({ light: "/l.png", dark: "/l.png", photo: "/l.png" });
    expect(resolveBrand({ seal: { light: "/l.png", dark: "/d.png" } }).seal.photo).toBe("/d.png");
  });

  it("falls back to the seal for a missing lockup", () => {
    expect(resolveBrand({ name: "Acme", seal: "/s.png" }).lockup.dark).toBe("/s.png");
  });

  it("never shows the NOVA CREATE HUB logo under another name", () => {
    const brand = resolveBrand({ name: "Acme" });

    expect(brand.seal.light).toBe("");
    expect(brand.lockup.light).toBe("");
  });
});

describe("BrandProvider", () => {
  it("defaults to NOVA CREATE HUB without a provider", () => {
    render(<BrandName />);
    expect(screen.getByText("NOVA CREATE HUB")).toBeInTheDocument();
  });

  it("brands NovaLogo", () => {
    render(
      <BrandProvider brand={ACME}>
        <NovaLogo layout="lockup" surface="dark" />
      </BrandProvider>,
    );

    expect(screen.getByRole("img", { name: "Acme Health" })).toHaveAttribute("src", "/acme-white-text.png");
  });

  it("renders no NovaLogo for a brand without a logo", () => {
    const { container } = render(
      <BrandProvider brand={{ name: "Acme Health" }}>
        <NovaLogo />
      </BrandProvider>,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("brands the LoginScreen mark and default copy", () => {
    const { container } = render(
      <BrandProvider brand={ACME}>
        <LoginScreen />
      </BrandProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Acme Health" })).toBeInTheDocument();
    expect(screen.getByText("Sign in to continue to your Acme Health workspace.")).toBeInTheDocument();
    expect(container.querySelector(".nova-login-screen__mark-seal")).toHaveAttribute("src", "/acme-seal.png");
    expect(container.querySelector(".nova-login-screen__mark-word")).toHaveTextContent("Acme Health");
  });

  it("brands the ErrorScreen logo, wordmark and copyright", () => {
    const { container } = render(
      <BrandProvider brand={ACME}>
        <ErrorScreen variant="not-found" />
      </BrandProvider>,
    );

    expect(container.querySelector(".nova-error-screen__logo--light")).toHaveAttribute("src", "/acme-seal.png");
    expect(container.querySelector(".nova-error-screen__wordmark")).toHaveTextContent("Acme Health");
    expect(screen.getByText(new RegExp(`© \\d{4} Acme Health`))).toBeInTheDocument();
  });

  it("shows the ErrorScreen wordmark alone for a brand without a logo", () => {
    const { container } = render(
      <BrandProvider brand={{ name: "Acme Health" }}>
        <ErrorScreen variant="not-found" />
      </BrandProvider>,
    );

    expect(container.querySelector(".nova-error-screen__logo")).toBeNull();
    expect(container.querySelector(".nova-error-screen__wordmark")).toHaveTextContent("Acme Health");
  });

  it("brands the Sidebar footer wordmark", () => {
    render(
      <BrandProvider brand={ACME}>
        <SidebarProvider>
          <Sidebar>
            <SidebarFooter />
          </Sidebar>
        </SidebarProvider>
      </BrandProvider>,
    );

    expect(screen.getByText("Acme Health")).toBeInTheDocument();
  });
});
