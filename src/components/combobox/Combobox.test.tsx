import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "./Combobox";
import type { ComboboxOption } from "../../types/combobox";

const options: ComboboxOption[] = [
  { value: "one", label: "Option One" },
  { value: "two", label: "Option Two" },
  { value: "three", label: "Option Three", disabled: true },
];

describe("Combobox (single select)", () => {
  it("opens on trigger click and lists all options", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Field"
        options={options}
        value={null}
        onValueChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Field" }));

    expect(screen.getByRole("option", { name: "Option One" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Option Two" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Option Three" })).toBeInTheDocument();
  });

  it("selects an option and calls onValueChange, then closes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Combobox
        aria-label="Field"
        options={options}
        value={null}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Field" }));
    await user.click(screen.getByRole("option", { name: "Option One" }));

    expect(onValueChange).toHaveBeenCalledWith("one");
    expect(screen.queryByRole("option", { name: "Option One" })).not.toBeInTheDocument();
  });

  it("does not select a disabled option", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Combobox
        aria-label="Field"
        options={options}
        value={null}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Field" }));
    await user.click(screen.getByRole("option", { name: "Option Three" }));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("filters options by typing (matches label via keywords)", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Field"
        options={options}
        value={null}
        onValueChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Field" }));
    await user.type(screen.getByPlaceholderText("Search..."), "Two");

    expect(screen.getByRole("option", { name: "Option Two" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Option One" })).not.toBeInTheDocument();
  });

  it("hands the term to onSearchChange and shows the options it is given, unfiltered", async () => {
    const user = userEvent.setup();
    const terms: string[] = [];

    function ServerSearched() {
      const [term, setTerm] = useState("");

      // The "server" answers by matching the email, which the label does not contain.
      const people: ComboboxOption[] = [
        { value: "ada", label: "Ada Lovelace" },
        { value: "alan", label: "Alan Turing" },
      ].filter((person) => (term === "" ? true : `${person.value}@example.com`.startsWith(term)));

      return (
        <Combobox
          aria-label="Person"
          options={people}
          value={null}
          onValueChange={vi.fn()}
          onSearchChange={(next) => {
            terms.push(next);
            setTerm(next);
          }}
        />
      );
    }

    render(<ServerSearched />);

    await user.click(screen.getByRole("button", { name: "Person" }));
    await user.type(screen.getByPlaceholderText("Search..."), "ada@");

    // The browser would have hidden this row: "ada@" is not in the label.
    expect(screen.getByRole("option", { name: "Ada Lovelace" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Alan Turing" })).not.toBeInTheDocument();
    expect(terms[terms.length - 1]).toBe("ada@");

    await user.keyboard("{Escape}");

    expect(terms[terms.length - 1]).toBe("");
  });

  it("keeps focus and the typed term while a server search toggles loading and swaps options", async () => {
    const user = userEvent.setup();
    const terms: string[] = [];

    const directory: ComboboxOption[] = [
      { value: "ada", label: "Ada Lovelace" },
      { value: "alan", label: "Alan Turing" },
    ];

    // The "server" answers only when the test says so, with a fresh array.
    let answer = () => {};

    function ServerSearched() {
      const [options, setOptions] = useState<ComboboxOption[]>(directory);
      const [loading, setLoading] = useState(false);

      const search = (term: string) => {
        terms.push(term);
        setLoading(true);
        answer = () => {
          setOptions(directory.filter((person) => person.value.startsWith(term)));
          setLoading(false);
        };
      };

      return (
        <Combobox
          aria-label="Person"
          options={options}
          value={null}
          onValueChange={vi.fn()}
          loading={loading}
          onSearchChange={search}
        />
      );
    }

    render(<ServerSearched />);

    await user.click(screen.getByRole("button", { name: "Person" }));
    const input = screen.getByPlaceholderText("Search...");

    await user.type(input, "a");
    expect(screen.getByRole("status")).toHaveTextContent("Loading options");
    expect(screen.getByPlaceholderText("Search...")).toBe(input);
    await user.keyboard("da");

    const after = screen.getByPlaceholderText("Search...");
    expect(after).toHaveValue("ada");
    expect(after).toHaveFocus();
    expect(terms).toEqual(["a", "ad", "ada"]);

    act(() => answer());

    expect(screen.getByRole("option", { name: "Ada Lovelace" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Alan Turing" })).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search...")).toHaveFocus();
  });

  it("starts the next search empty after the list closes", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Person"
        options={options}
        value={null}
        onValueChange={vi.fn()}
        onSearchChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Person" }));
    await user.type(screen.getByPlaceholderText("Search..."), "one");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Person" }));

    expect(screen.getByPlaceholderText("Search...")).toHaveValue("");
  });

  it("shows the selected option's label on the trigger", () => {
    render(
      <Combobox
        aria-label="Field"
        options={options}
        value="two"
        onValueChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Field" })).toHaveTextContent(
      "Option Two",
    );
  });

  it("formats a single selection while keeping full option labels searchable", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    const { rerender } = render(
      <Combobox
        aria-label="Field"
        options={options}
        value="one"
        onValueChange={onValueChange}
        selectedLabel={(selected) => <span>{selected[0]?.label} formatted</span>}
      />,
    );

    expect(screen.getByRole("button", { name: "Field" })).toHaveTextContent("Option One formatted");
    await user.click(screen.getByRole("button", { name: "Field" }));
    await user.type(screen.getByPlaceholderText("Search..."), "Two");
    await user.click(screen.getByRole("option", { name: "Option Two" }));
    expect(onValueChange).toHaveBeenCalledWith("two");

    rerender(
      <Combobox
        aria-label="Field"
        options={options}
        value={null}
        onValueChange={onValueChange}
        selectedLabel={() => "Formatted selection"}
      />,
    );
    expect(screen.getByRole("button", { name: "Field" })).toHaveTextContent("Select");
  });

  it("clears the selection via the clear control when clearable", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Combobox
        aria-label="Field"
        options={options}
        value="one"
        onValueChange={onValueChange}
        clearable
      />,
    );

    await user.click(screen.getByLabelText("Clear selection"));

    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it("renders a leading icon per option", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Field"
        options={[
          { value: "one", label: "Option One", icon: <span data-testid="star" /> },
        ]}
        value={null}
        onValueChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Field" }));

    expect(screen.getByTestId("star")).toBeInTheDocument();
  });
});

describe("Combobox (open list semantics)", () => {
  // A listbox may own only options: every state below keeps its status outside it.
  it("names the popup after the control and keeps the loading status outside the listbox", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Person"
        options={[]}
        value={null}
        onValueChange={vi.fn()}
        onSearchChange={vi.fn()}
        loading
      />,
    );

    await user.click(screen.getByRole("button", { name: "Person" }));

    expect(screen.getByRole("dialog", { name: "Person" })).toBeInTheDocument();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading options");
    expect(status.closest("[role=listbox]")).toBeNull();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("names the popup from aria-labelledby", async () => {
    const user = userEvent.setup();

    render(
      <>
        <span id="owner-label">Owner</span>
        <Combobox aria-labelledby="owner-label" options={options} value={null} onValueChange={vi.fn()} />
      </>,
    );

    await user.click(screen.getByRole("button", { name: "Owner" }));

    expect(screen.getByRole("dialog", { name: "Owner" })).toBeInTheDocument();
    expect(screen.getByRole("listbox", { name: "Owner" })).toBeInTheDocument();
  });

  it("announces an empty server answer in the status region and hides the empty listbox", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Person"
        options={[]}
        value={null}
        onValueChange={vi.fn()}
        onSearchChange={vi.fn()}
        emptyMessage="No people match"
      />,
    );

    await user.click(screen.getByRole("button", { name: "Person" }));
    await user.type(screen.getByPlaceholderText("Search..."), "zzz");

    expect(screen.getByRole("status")).toHaveTextContent("No people match");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("announces a browser filter that matches nothing, then restores the listbox", async () => {
    const user = userEvent.setup();

    render(<Combobox aria-label="Field" options={options} value={null} onValueChange={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Field" }));
    const input = screen.getByPlaceholderText("Search...");
    await user.type(input, "zzz");

    expect(screen.getByRole("status")).toHaveTextContent("No results");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.clear(input);

    expect(screen.getByRole("listbox", { name: "Field" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("announces a page loading beside the listbox, never inside it", async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        aria-label="Field"
        options={options}
        value={null}
        onValueChange={vi.fn()}
        hasMore
        onLoadMore={vi.fn()}
        loadingMore
      />,
    );

    await user.click(screen.getByRole("button", { name: "Field" }));

    const listbox = screen.getByRole("listbox", { name: "Field" });
    expect(within(listbox).queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading more options");
  });
});

function ControlledMultiCombobox() {
  const [value, setValue] = useState<string[]>([]);

  return (
    <Combobox
      aria-label="Field"
      options={options}
      value={value}
      onValueChange={setValue}
      multiple
    />
  );
}

describe("Combobox (multi-select)", () => {
  it("toggles membership, stays open, and names the chosen options", async () => {
    const user = userEvent.setup();

    render(<ControlledMultiCombobox />);

    const trigger = screen.getByRole("button", { name: "Field" });
    const shown = () => trigger.querySelector(".nova-combobox__values-text");

    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Option One" }));

    expect(screen.getByRole("option", { name: "Option Two" })).toBeInTheDocument();
    expect(shown()).toHaveTextContent(/^Option One$/);

    await user.click(screen.getByRole("option", { name: "Option Two" }));

    expect(shown()).toHaveTextContent(/^Option One, Option Two$/);

    await user.click(screen.getByRole("option", { name: "Option One" }));

    expect(shown()).toHaveTextContent(/^Option Two$/);
  });

  it("shows the labels that fit and +N for the rest, with all of them in the description", () => {
    const widths = vi
      .spyOn(HTMLElement.prototype, "offsetWidth", "get")
      .mockReturnValue(50);

    const available = vi
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(120);

    render(
      <Combobox
        aria-label="Channels"
        options={[
          { value: "sms", label: "SMS" },
          { value: "push", label: "Push" },
          { value: "siren", label: "Siren" },
        ]}
        value={["sms", "push", "siren"]}
        onValueChange={vi.fn()}
        multiple
      />,
    );

    const trigger = screen.getByRole("button", { name: "Channels" });

    expect(trigger.querySelector(".nova-combobox__values-text")).toHaveTextContent(/^SMS$/);
    expect(trigger.querySelector(".nova-combobox__values-row > .nova-combobox__more")).toHaveTextContent("+2");
    expect(trigger).toHaveAccessibleName("Channels");
    expect(trigger).toHaveAccessibleDescription("SMS, Push, Siren");

    widths.mockRestore();
    available.mockRestore();
  });

  it("keeps the field's own description beside the chosen options", () => {
    render(
      <>
        <p id="channels-hint">Choose every channel that applies.</p>
        <Combobox
          aria-label="Channels"
          aria-describedby="channels-hint"
          options={[{ value: "sms", label: "SMS" }]}
          value={["sms"]}
          onValueChange={vi.fn()}
          multiple
        />
      </>,
    );

    expect(screen.getByRole("button", { name: "Channels" })).toHaveAccessibleDescription("Choose every channel that applies. SMS");
  });

  it("shows every label when they fit exactly, keeping no room for +N", () => {
    // 50 + 8 + 50 + 8 + 15 is exactly 131: everything fits, so no room is kept for a 30px "+3".
    const widthOf = new Map([["SMS", 50], ["Push", 50], ["Siren", 15], [",\u00a0", 8], ["+3", 30]]);

    const widths = vi
      .spyOn(HTMLElement.prototype, "offsetWidth", "get")
      .mockImplementation(function (this: HTMLElement) {
        return widthOf.get(this.textContent ?? "") ?? 20;
      });

    const available = vi
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(131);

    render(
      <Combobox
        aria-label="Channels"
        options={[
          { value: "sms", label: "SMS" },
          { value: "push", label: "Push" },
          { value: "siren", label: "Siren" },
        ]}
        value={["sms", "push", "siren"]}
        onValueChange={vi.fn()}
        multiple
      />,
    );

    const trigger = screen.getByRole("button", { name: "Channels" });

    expect(trigger.querySelector(".nova-combobox__values-text")).toHaveTextContent("SMS, Push, Siren");
    expect(trigger.querySelector(".nova-combobox__values-text + .nova-combobox__more")).toBeNull();

    widths.mockRestore();
    available.mockRestore();
  });

  it("counts chosen values whose options have not loaded", () => {
    const { rerender } = render(
      <Combobox aria-label="Channels" options={[]} value={["sms", "push", "siren"]} onValueChange={vi.fn()} multiple />,
    );

    const trigger = screen.getByRole("button", { name: "Channels" });

    expect(trigger).toHaveTextContent("Selected: 3 options");

    rerender(
      <Combobox aria-label="Channels" options={[{ value: "sms", label: "SMS" }]} value={["sms", "push", "siren"]} onValueChange={vi.fn()} multiple />,
    );

    expect(trigger.querySelector(".nova-combobox__values-row > .nova-combobox__more")).toHaveTextContent("+2");
    expect(trigger).toHaveAccessibleDescription("SMS, 2 more");
  });
});

describe("Combobox (wheel scrolling)", () => {
  async function openScrollableList() {
    const user = userEvent.setup();
    render(
      <Combobox aria-label="Field" options={options} value={null} onValueChange={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Field" }));
    const list = screen.getByRole("listbox");
    Object.defineProperty(list, "scrollHeight", { configurable: true, value: 300 });
    Object.defineProperty(list, "clientHeight", { configurable: true, value: 100 });

    return list;
  }

  it("cancels the wheel inside the list and scrolls it by the delta", async () => {
    const list = await openScrollableList();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});

    const event = new WheelEvent("wheel", { deltaY: 40, bubbles: true, cancelable: true });
    list.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(list.scrollTop).toBe(40);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("lets the wheel through at the list's edge", async () => {
    const list = await openScrollableList();

    const event = new WheelEvent("wheel", { deltaY: -40, bubbles: true, cancelable: true });
    list.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(list.scrollTop).toBe(0);
  });
});
