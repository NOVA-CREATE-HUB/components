import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { ItemView } from "../../types/item-browser";
import { FacetFilter } from "./FacetFilter";
import { FileTypeIcon } from "./FileTypeIcon";
import { ItemCard } from "./ItemCard";
import { ItemGrid } from "./ItemGrid";
import { ViewToggle } from "./ViewToggle";
import { fileKindOf } from "./fileKind";

describe("fileKindOf", () => {
  it("reads the extension first, then the type", () => {
    expect(fileKindOf({ filename: "minutes.PDF" }).short).toBe("PDF");
    expect(fileKindOf({ filename: "budget.xlsx" }).label).toBe("Spreadsheet");
    expect(fileKindOf({ mimeType: "image/png" }).label).toBe("Image");
    expect(fileKindOf({ filename: "call.webm", mimeType: "audio/webm" }).label).toBe("Audio");
    expect(fileKindOf({ filename: "mystery.bin" }).label).toBe("File");
  });

  it("names the format on the icon", () => {
    render(<FileTypeIcon file={{ filename: "a.docx" }} />);

    expect(screen.getByRole("img", { name: "Word document" })).toHaveTextContent("DOC");
  });
});

describe("ItemCard", () => {
  function renderCard(props: Partial<Parameters<typeof ItemCard>[0]> = {}) {
    return render(
      <MemoryRouter>
        <ul>
          <ItemCard
            title="Board minutes, September"
            to="/records/CR-001"
            file={{ filename: "minutes.pdf" }}
            owner="Governance portal"
            meta="Filed · 24 Sept"
            reference="CR-001"
            {...props}
          />
        </ul>
      </MemoryRouter>,
    );
  }

  it("links the title and shows owner, meta and reference", () => {
    const { container } = renderCard();

    expect(screen.getByRole("link", { name: "Board minutes, September" })).toHaveAttribute(
      "href",
      "/records/CR-001",
    );
    expect(screen.getByText("Filed · 24 Sept")).toBeInTheDocument();
    expect(screen.getByText("CR-001")).toBeInTheDocument();
    // No preview yet: the format placeholder says what it holds.
    expect(container.querySelector(".nova-item-card__placeholder")).toHaveTextContent("PDF");
  });

  it("shows the preview, and falls back to the placeholder when it fails", () => {
    renderCard({ previewSrc: "data:image/png;base64,AAAA" });

    const preview = screen.getByRole("img", { name: "Preview of Board minutes, September" });
    fireEvent.error(preview);

    expect(
      screen.queryByRole("img", { name: "Preview of Board minutes, September" }),
    ).not.toBeInTheDocument();
  });

  it("hides the title, preview and owner when restricted", () => {
    renderCard({ restricted: true, previewSrc: "data:image/png;base64,AAAA" });

    expect(screen.queryByText("Board minutes, September")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Preview/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("Restricted").length).toBeGreaterThan(0);
  });

  it("keeps actions clickable above the card link", () => {
    renderCard({ actions: <button type="button">Actions</button> });

    expect(screen.getByRole("button", { name: "Actions" })).toBeInTheDocument();
  });
});

describe("ItemGrid", () => {
  it("reveals checkboxes after menu selection and hides them when selection clears", async () => {
    function SelectionGrid() {
      const [selected, setSelected] = useState(false);

      return (
        <MemoryRouter>
          <ItemGrid heading="Records" selection={{ checked: selected ? "indeterminate" : false, onCheckedChange: setSelected }}>
            <ItemCard title="One" to="/1" selected={selected} onSelectedChange={setSelected} />
            <ItemCard title="Two" to="/2" onSelectedChange={vi.fn()} />
          </ItemGrid>
        </MemoryRouter>
      );
    }

    const user = userEvent.setup();
    render(<SelectionGrid />);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    fireEvent.contextMenu(screen.getByRole("link", { name: "One" }));
    await user.click(screen.getByRole("button", { name: /^Select$/ }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByRole("checkbox", { name: "Select One" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Select One" }));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows the heading, count and items", () => {
    render(
      <MemoryRouter>
        <ItemGrid heading="Records in Finance" countLabel="2 records">
          <ItemCard title="One" to="/1" />
          <ItemCard title="Two" to="/2" />
        </ItemGrid>
      </MemoryRouter>,
    );

    expect(screen.getByRole("region", { name: "Records in Finance" })).toBeInTheDocument();
    expect(screen.getByText("2 records")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows placeholders while loading and hides the count", () => {
    render(<ItemGrid heading="Records" countLabel="9 records" loading skeletonCount={3} />);

    expect(screen.getByText("Loading items")).toBeInTheDocument();
    expect(screen.queryByText("9 records")).not.toBeInTheDocument();
  });

  it("shows the empty state when there are no items", () => {
    render(<ItemGrid heading="Records" empty={<p>No records match this view.</p>} />);

    expect(screen.getByText("No records match this view.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("ViewToggle", () => {
  function Harness({ onChange }: { onChange?: (view: ItemView) => void }) {
    const [view, setView] = useState<ItemView>("grid");

    return (
      <ViewToggle
        label="Records layout"
        value={view}
        onValueChange={(next) => {
          setView(next);
          onChange?.(next);
        }}
      />
    );
  }

  it("is a radio group with one choice checked", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByRole("radiogroup", { name: "Records layout" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Grid view" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "List view" }));

    expect(screen.getByRole("radio", { name: "List view" })).toBeChecked();
  });

  it("moves and chooses with the arrow keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    screen.getByRole("radio", { name: "Grid view" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(onChange).toHaveBeenCalledWith("list");
    expect(screen.getByRole("radio", { name: "List view" })).toHaveFocus();
  });
});

describe("FacetFilter", () => {
  const options = [
    { value: "fin", label: "Finance", count: 12 },
    { value: "gov", label: "Governance", count: 3 },
    { value: "hr", label: "Human resources", count: 7 },
  ];

  function Harness({ initial = [] }: { initial?: string[] }) {
    const [value, setValue] = useState(initial);

    return (
      <form aria-label="filters">
        <FacetFilter
          label="Directorate"
          name="directorate"
          value={value}
          onValueChange={setValue}
          options={options}
        />
      </form>
    );
  }

  it("reads All until something is picked, then the facet name and a count", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);

    const trigger = screen.getByRole("button", { name: "Filter by directorate" });
    expect(trigger).toHaveTextContent("All directorate");

    await user.click(trigger);
    expect(screen.getByRole("option", { name: /Finance/ })).toHaveTextContent("12");
    await user.click(screen.getByRole("option", { name: /Finance/ }));
    await user.click(screen.getByRole("option", { name: /Governance/ }));

    expect(trigger).toHaveTextContent("Directorate");
    expect(container.querySelector(".nova-facet-filter__count")).toHaveTextContent("2");
    expect(container.querySelector<HTMLInputElement>('input[name="directorate"]')?.value).toBe(
      "fin,gov",
    );
  });

  it("widens again from All", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness initial={["fin"]} />);

    await user.click(screen.getByRole("button", { name: "Filter by directorate" }));
    await user.click(screen.getByRole("option", { name: "All directorate" }));

    expect(container.querySelector<HTMLInputElement>('input[name="directorate"]')?.value).toBe("");
    expect(container.querySelector(".nova-facet-filter__count")).not.toBeInTheDocument();
  });

  it("treats every value ticked as All", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness initial={["fin", "gov"]} />);

    await user.click(screen.getByRole("button", { name: "Filter by directorate" }));
    await user.click(screen.getByRole("option", { name: /Human resources/ }));

    expect(container.querySelector<HTMLInputElement>('input[name="directorate"]')?.value).toBe("");
  });

  it("keeps selected loaded values when more facet options exist", async () => {
    const onValueChange = vi.fn();
    render(<FacetFilter label="Directorate" options={options} value={["fin", "gov"]} onValueChange={onValueChange} hasMore onLoadMore={vi.fn()} loadingMore />);
    await userEvent.click(screen.getByRole("button", { name: "Filter by directorate" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading more options");
    await userEvent.click(screen.getByRole("option", { name: /Human resources/ }));
    expect(onValueChange).toHaveBeenCalledWith(["fin", "gov", "hr"]);
  });
});
