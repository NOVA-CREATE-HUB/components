import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecordCell } from "./RecordCell";

describe("RecordCell", () => {
  it("pairs the name and business reference with the supplied visual identity", () => {
    const { container } = render(<RecordCell title="Board minutes" reference="REC-42" meta="Governance" icon={<svg data-testid="record-icon" />} />);
    expect(screen.getByText("Board minutes")).toBeVisible();
    expect(screen.getByText("REC-42")).toBeVisible();
    expect(screen.getByText("Governance")).toBeVisible();
    expect(container.querySelector(".nova-record-cell__visual")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("record-icon")).toBeInTheDocument();
  });

  it("falls back to the icon on image failure and retries a different image", () => {
    const props = { title: "Board minutes", icon: <svg data-testid="record-icon" /> };
    const { container, rerender } = render(<RecordCell {...props} imageSrc="/first.png" />);
    fireEvent.error(container.querySelector("img")!);
    expect(screen.getByTestId("record-icon")).toBeInTheDocument();
    rerender(<RecordCell {...props} imageSrc="/second.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/second.png");
    expect(screen.queryByTestId("record-icon")).toBeNull();
  });
});
