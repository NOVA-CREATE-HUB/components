import { act, render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import { useVirtualRows } from "./useVirtualRows";

function Rows({ count, height }: { count: number; height: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const window = useVirtualRows(ref, count, height);

  return <div ref={ref} data-testid="viewport" tabIndex={0} role="region" aria-label="Validate data">
    <div style={{ height: window.height }}>
      {window.items.map(item => <div key={item.index} data-index={item.index}><button role="checkbox" aria-checked="false" aria-label={`Select row ${item.index + 1}`} /><input aria-label={`Row ${item.index + 1}`} defaultValue={String(item.index + 1)} data-start={item.start} style={{ transform: `translateY(${item.start}px)` }} /></div>)}
    </div>
  </div>;
}

/** jsdom 31 serializes a transform to six significant digits, so the exact offset is read from data-start. */
function start(element: HTMLElement) {
  return Number(element.dataset.start);
}

describe("bounded row viewport", () => {
  it("maps the end of a three-million-row scroll range and retains identity on text-size changes", async () => {
    const { rerender } = render(<Rows count={3_000_000} height={76} />);
    const element = screen.getByTestId("viewport");

    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { get: () => 8_000_040 } });
    element.scrollTop = 7_999_440;
    act(() => element.dispatchEvent(new Event("scroll")));
    await waitFor(() => expect(screen.getByLabelText("Row 3000000")).toBeInTheDocument());
    const input = screen.getByLabelText("Row 3000000");

    input.focus();
    rerender(<Rows count={3_000_000} height={152} />);
    expect(screen.getByLabelText("Row 3000000")).toBe(input);
    expect(input).toHaveFocus();
    expect(start(input)).toBe(7_999_848);
  });

  it("keeps wheel increments precise and preserves focused input keyboard behavior", async () => {
    render(<Rows count={3_000_000} height={76} />);
    const element = screen.getByTestId("viewport");

    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
    const input = screen.getByLabelText("Row 1");
    const wheel = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });

    act(() => element.dispatchEvent(wheel));
    expect(wheel.defaultPrevented).toBe(true);
    expect(start(input)).toBe(element.scrollTop - 100);
    const key = new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true });
    const before = element.scrollTop;

    act(() => input.dispatchEvent(key));
    expect(element.scrollTop).toBe(before);
    expect(input).toBeInTheDocument();
  });
  it("clamps filtered and empty views without a blank viewport", async () => {
    let count = 3_000_000;
    const { rerender } = render(<Rows count={count} height={76} />);
    const element = screen.getByTestId("viewport");

    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { get: () => Math.min(count * 76, 8_000_000) + 40 } });
    element.scrollTop = 7_999_440;
    act(() => element.dispatchEvent(new Event("scroll")));
    await screen.findByLabelText("Row 3000000");
    count = 20;
    rerender(<Rows count={count} height={76} />);
    expect(screen.getByLabelText("Row 20")).toBeInTheDocument();
    expect(screen.queryByLabelText("Row 3000000")).not.toBeInTheDocument();
    count = 0;
    rerender(<Rows count={count} height={76} />);
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    count = 3_000_000;
    rerender(<Rows count={count} height={76} />);
    expect(screen.getByLabelText("Row 1")).toBeInTheDocument();
  });

  it("leaves nested scrolling, horizontal movement and zoom gestures alone", () => {
    render(<Rows count={3_000_000} height={76} />);
    const element = screen.getByTestId("viewport");
    const child = document.createElement("div");

    child.style.overflowY = "auto";
    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
    Object.defineProperties(child, { clientHeight: { value: 100 }, scrollHeight: { value: 500 } });
    element.append(child);
    const nested = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });

    act(() => child.dispatchEvent(nested));
    expect(nested.defaultPrevented).toBe(false);

    for (const options of [{ deltaX: 100, deltaY: 1 }, { deltaY: 100, ctrlKey: true }, { deltaY: 100, shiftKey: true }]) {
      const event = new WheelEvent("wheel", { ...options, bubbles: true, cancelable: true });

      act(() => element.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(false);
    }
  });

});


function logicalOffset(element: HTMLElement) {
  const first = screen.getByLabelText("Row 1");

  return element.scrollTop - start(first);
}

describe("compressed focus and keyboard scrolling", () => {
  it.each([false, true])("uses logical pixels for native focus reveal, scroll before focus=%s", async scrollBeforeFocus => {
    render(<Rows count={3_000_000} height={76} />);
    const element = screen.getByTestId("viewport");

    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
    const input = screen.getByLabelText("Row 9");

    act(() => {
      if (scrollBeforeFocus) element.scrollTop = 76;
      input.focus();

      if (!scrollBeforeFocus) element.scrollTop = 76;
      element.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(logicalOffset(element)).toBeCloseTo(76));
    expect(screen.getByLabelText("Row 9")).toBe(input);
    expect(input).toHaveFocus();
    act(() => {
      input.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, inputType: "insertText", data: "x" }));
      element.scrollTop += 12;
      element.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(logicalOffset(element)).toBeCloseTo(88));
    expect(input).toHaveFocus();
  });

  it("pages and moves by one row from a focused checkbox, preserving keyboard access after End", async () => {
    render(<Rows count={1_000_000} height={44} />);
    const element = screen.getByTestId("viewport");

    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
    const checkbox = screen.getByRole("checkbox", { name: "Select row 1" });

    checkbox.focus();

    for (const [key, offset] of [["ArrowDown", 44], ["PageDown", 560], ["PageUp", 44], ["ArrowUp", 0]] as const) {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });

      act(() => checkbox.dispatchEvent(event));
      expect(event.defaultPrevented).toBe(true);
      expect(logicalOffset(element)).toBeCloseTo(offset);
    }

    act(() => checkbox.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true })));
    await waitFor(() => expect(element).toHaveFocus());
    expect(screen.getByLabelText("Row 1000000")).toBeInTheDocument();
    act(() => element.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true })));
    expect(screen.getByLabelText("Row 1")).toBeInTheDocument();
  });

  it("keeps actual scrollbar jumps scaled after a focus event", async () => {
    render(<Rows count={3_000_000} height={76} />);
    const element = screen.getByTestId("viewport");

    Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
    act(() => {
      element.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      element.focus();
      element.scrollTop = 7_999_440;
      element.dispatchEvent(new Event("scroll"));
    });
    await screen.findByLabelText("Row 3000000");
  });
});

it("pages from an editable cell without treating the key as a focus reveal", () => {
  render(<Rows count={3_000_000} height={76} />);
  const element = screen.getByTestId("viewport");
  Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
  const input = screen.getByLabelText("Row 1");
  input.focus();
  const page = new KeyboardEvent("keydown", { key: "PageDown", bubbles: true, cancelable: true });
  act(() => input.dispatchEvent(page));
  expect(page.defaultPrevented).toBe(true);
  expect(logicalOffset(element)).toBeCloseTo(484);
});


it.each([false, true])("reveals an old focused row at the physical top, native scroll moved=%s", async nativeMoved => {
  render(<Rows count={3_000_000} height={76} />);
  const element = screen.getByTestId("viewport");

  Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 }, getBoundingClientRect: { value: () => new DOMRect(0, 100, 300, 600) } });
  act(() => element.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true, cancelable: true })));
  const input = screen.getByLabelText("Row 1");
  Object.defineProperty(input, "getBoundingClientRect", { value: () => new DOMRect(10, 150 + start(input) - element.scrollTop, 200, 40) });
  act(() => {
    if (nativeMoved) element.scrollTop = 0;
    input.focus();
    element.dispatchEvent(new Event("scroll"));
  });
  await waitFor(() => expect(input.getBoundingClientRect().top).toBeGreaterThanOrEqual(140));
  expect(input).toHaveFocus();
  expect(logicalOffset(element)).toBeCloseTo(10);
});

it.each(["Home", "End"])("keeps native %s caret scrolling at one logical pixel per pixel without forcing row bounds", async key => {
  render(<Rows count={3_000_000} height={76} />);
  const element = screen.getByTestId("viewport");
  Object.defineProperties(element, { clientHeight: { value: 600 }, scrollHeight: { value: 8_000_040 } });
  act(() => element.dispatchEvent(new WheelEvent("wheel", { deltaY: 1_000, bubbles: true, cancelable: true })));
  const input = screen.getByLabelText("Row 1");

  act(() => input.focus());
  await act(async () => { await new Promise(resolve => requestAnimationFrame(resolve)); });
  Object.defineProperty(element, "getBoundingClientRect", { value: () => new DOMRect(0, 100, 300, 600) });
  Object.defineProperty(input, "getBoundingClientRect", { value: () => new DOMRect(0, -900, 200, 40) });
  act(() => {
    input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    element.scrollTop -= 900;
    element.dispatchEvent(new Event("scroll"));
  });
  await waitFor(() => expect(logicalOffset(element)).toBeCloseTo(100));
  expect(input).toHaveFocus();
});

it.each([["Home", 0, 0], ["End", 8, 400]])("moves the caret on %s in a text cell and scrolls it into view instead of letting the list scroll", (key, caret, scrollLeft) => {
  render(<Rows count={3_000_000} height={76} />);
  const input = screen.getByLabelText<HTMLInputElement>("Row 1");
  input.value = "Record 1";
  Object.defineProperty(input, "scrollWidth", { value: 400 });
  input.scrollLeft = 200;
  input.focus();
  input.setSelectionRange(4, 4);
  const event = new KeyboardEvent("keydown", { key: String(key), bubbles: true, cancelable: true });

  act(() => { input.dispatchEvent(event); });
  expect(event.defaultPrevented).toBe(true);
  expect(input.selectionStart).toBe(caret);
  expect(input.selectionEnd).toBe(caret);
  expect(input.scrollLeft).toBe(scrollLeft);
});
