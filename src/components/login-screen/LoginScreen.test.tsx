import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { toast as sonnerToast } from "sonner";
import { ToastProvider, Toaster } from "../toast";
import { LoginScreen } from "./LoginScreen";

describe("LoginScreen", () => {
  it("renders the default copy", () => {
    render(<LoginScreen />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "NOVA CREATE HUB",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Access the Platform" })).toBeEnabled();
  });

  it("replaces every string with props", () => {
    render(
      <LoginScreen
        title="Acme"
        subtitle="Case system"
        panelTitle="Hello again"
        panelDescription="Use your work account."
        loginLabel="Continue"
        footnote="Ask IT for access."
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Acme" })).toBeInTheDocument();
    expect(screen.getByText("Case system")).toBeInTheDocument();
    expect(screen.getByText("Hello again")).toBeInTheDocument();
    expect(screen.getByText("Use your work account.")).toBeInTheDocument();
    expect(screen.getByText("Ask IT for access.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
  });

  it("calls onLogin when the button is pressed", async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    render(<LoginScreen onLogin={onLogin} />);

    await user.click(screen.getByRole("button", { name: "Access the Platform" }));
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it("blocks presses while loading or disabled", async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const { rerender } = render(<LoginScreen onLogin={onLogin} loading />);

    await user.click(screen.getByRole("button"));
    rerender(<LoginScreen onLogin={onLogin} loginDisabled />);
    await user.click(screen.getByRole("button"));

    expect(onLogin).not.toHaveBeenCalled();
  });

  it("swaps the label for the dots loader on press and keeps it", async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const { container } = render(<LoginScreen onLogin={onLogin} loaderColor="red" />);

    await user.click(screen.getByRole("button", { name: "Access the Platform" }));

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Access the Platform")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Signing in");
    expect(container.querySelectorAll(".nova-dots-loader__dot")).toHaveLength(3);
    expect(container.querySelector(".nova-dots-loader")).toHaveAttribute(
      "style",
      "color: red;",
    );
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it("restores the button when the login promise rejects", async () => {
    const user = userEvent.setup();
    render(<LoginScreen onLogin={() => Promise.reject(new Error("denied"))} />);

    await user.click(screen.getByRole("button", { name: "Access the Platform" }));

    expect(await screen.findByRole("button", { name: "Access the Platform" })).toBeEnabled();
  });

  it("raises one error toast for a failed sign-in and brings the button back", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <ToastProvider>
        <LoginScreen onLogin={() => undefined} />
        <Toaster />
      </ToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Access the Platform" }));
    expect(screen.queryByRole("button", { name: "Access the Platform" })).toBeNull();

    rerender(
      <ToastProvider>
        <LoginScreen onLogin={() => undefined} error="Sign-in could not be completed." />
        <Toaster />
      </ToastProvider>,
    );

    expect(await screen.findAllByText("Sign-in could not be completed.")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Access the Platform" })).toBeEnabled();
    sonnerToast.dismiss();
  });

  it("lets the loading prop override the pressed state", () => {
    render(<LoginScreen loading={false} />);
    expect(screen.getByRole("button", { name: "Access the Platform" })).toBeEnabled();
  });

  it("shows the given artwork in place of the default", () => {
    const { container } = render(<LoginScreen backgroundImage="/bg.jpg" backgroundImageAlt="Campus" />);

    expect(screen.getByAltText("Campus")).toHaveAttribute("src", "/bg.jpg");
    expect(container.querySelector(".nova-login-screen--split")).toBeInTheDocument();
  });

  it("scrolls the sign-in panel into view from the split swipe hint", async () => {
    const scrollIntoView = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(<LoginScreen />);

    await userEvent.click(screen.getByLabelText("Swipe up to sign in"));

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toHaveClass("nova-login-screen__side");
  });

  it("forwards ref and merges className", () => {
    const ref = createRef<HTMLElement>();
    render(<LoginScreen ref={ref} className="custom" />);

    expect(ref.current).toHaveClass("nova-login-screen", "custom");
  });
});
