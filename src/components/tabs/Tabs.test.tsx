import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";

function renderBasicTabs({
  onValueChange,
  defaultValue = "account",
}: {
  onValueChange?: (value: string) => void;
  defaultValue?: string;
} = {}) {
  return render(
    <Tabs defaultValue={defaultValue} onValueChange={onValueChange}>
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
      </TabsList>
      <TabsContent value="account">Account settings</TabsContent>
      <TabsContent value="security">Security settings</TabsContent>
    </Tabs>,
  );
}

describe("Tabs", () => {
  it("shows the default panel and switches on click", async () => {
    const user = userEvent.setup();

    renderBasicTabs();

    expect(screen.getByRole("tab", { name: "Account" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Account settings");

    await user.click(screen.getByRole("tab", { name: "Security" }));

    expect(screen.getByRole("tab", { name: "Security" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Security settings");
  });

  it("calls onValueChange when a tab is selected", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderBasicTabs({ onValueChange });

    await user.click(screen.getByRole("tab", { name: "Security" }));

    expect(onValueChange).toHaveBeenCalledWith("security");
  });

  it("reflects controlled value", async () => {
    const user = userEvent.setup();

    function ControlledTabs() {
      const [value, setValue] = useState("account");

      return (
        <Tabs value={value} onValueChange={setValue}>
          <TabsList>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>
          <TabsContent value="account">Account settings</TabsContent>
          <TabsContent value="security">Security settings</TabsContent>
        </Tabs>
      );
    }

    render(<ControlledTabs />);

    expect(screen.getByRole("tabpanel")).toHaveTextContent("Account settings");

    await user.click(screen.getByRole("tab", { name: "Security" }));

    expect(screen.getByRole("tabpanel")).toHaveTextContent("Security settings");
  });

  it("defaults to the flat-primary variant", () => {
    render(
      <Tabs defaultValue="account">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
      </Tabs>,
    );

    expect(document.querySelector(".nova-tabs")).toHaveClass("nova-tabs--flat-primary");
    expect(document.querySelector(".nova-tabs__indicator")).toBeInTheDocument();
  });

  it("renders the flat-primary variant with a sliding indicator", () => {
    render(
      <Tabs defaultValue="account" variant="flat-primary">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
      </Tabs>,
    );

    expect(document.querySelector(".nova-tabs")).toHaveClass("nova-tabs--flat-primary");
    expect(document.querySelector(".nova-tabs__indicator")).toBeInTheDocument();
  });

  it("keeps the enclosed bar behind variant=\"default\"", () => {
    render(
      <Tabs defaultValue="account" variant="default">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
      </Tabs>,
    );

    expect(document.querySelector(".nova-tabs")).toHaveClass("nova-tabs--default");
    expect(document.querySelector(".nova-tabs__indicator")).toBeNull();
  });

  it("applies line variant class on root", () => {
    render(
      <Tabs defaultValue="account" variant="line">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
      </Tabs>,
    );

    expect(document.querySelector(".nova-tabs")).toHaveClass("nova-tabs--line");
  });

  it("merges classNames onto list, trigger, and content", () => {
    render(
      <Tabs
        defaultValue="account"
        classNames={{ root: "custom-tabs" }}
      >
        <TabsList classNames={{ list: "custom-list" }}>
          <TabsTrigger
            value="account"
            classNames={{ trigger: "custom-trigger" }}
          >
            Account
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="account"
          classNames={{ content: "custom-content" }}
        >
          Account settings
        </TabsContent>
      </Tabs>,
    );

    expect(document.querySelector(".nova-tabs")).toHaveClass("custom-tabs");
    expect(document.querySelector(".nova-tabs__list")).toHaveClass(
      "custom-list",
    );
    expect(screen.getByRole("tab", { name: "Account" })).toHaveClass(
      "custom-trigger",
    );
    expect(screen.getByRole("tabpanel")).toHaveClass("custom-content");
  });

  it("does not activate a disabled trigger", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs defaultValue="account" onValueChange={onValueChange}>
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="security" disabled>
            Security
          </TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
        <TabsContent value="security">Security settings</TabsContent>
      </Tabs>,
    );

    const securityTab = screen.getByRole("tab", { name: "Security" });
    expect(securityTab).toBeDisabled();

    await user.click(securityTab);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Account settings");
  });

  it("renders a sliding indicator for horizontal line tabs", () => {
    render(
      <Tabs defaultValue="account" variant="line">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
        <TabsContent value="security">Security settings</TabsContent>
      </Tabs>,
    );

    const list = document.querySelector(".nova-tabs__list");
    expect(list?.querySelector(".nova-tabs__indicator")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Account" })).toHaveStyle({
      borderStyle: "none",
    });
  });

  it("renders a sliding indicator for vertical line tabs", () => {
    render(
      <Tabs defaultValue="account" variant="line" orientation="vertical">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Account settings</TabsContent>
        <TabsContent value="security">Security settings</TabsContent>
      </Tabs>,
    );

    const list = document.querySelector(".nova-tabs__list");
    expect(list).toHaveAttribute("data-orientation", "vertical");
    expect(list?.querySelector(".nova-tabs__indicator")).toBeInTheDocument();
  });

  it("applies flat variant class on root with a sliding pill indicator", async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="all" variant="flat">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
        </TabsList>
        <TabsContent value="all">All cases</TabsContent>
        <TabsContent value="pending">Pending cases</TabsContent>
      </Tabs>,
    );

    expect(document.querySelector(".nova-tabs")).toHaveClass("nova-tabs--flat");
    expect(
      document.querySelector(".nova-tabs__list"),
    ).toHaveClass("nova-tabs__list--flat");
    expect(
      document.querySelector(".nova-tabs__indicator"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Pending" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Pending cases");
  });
});
