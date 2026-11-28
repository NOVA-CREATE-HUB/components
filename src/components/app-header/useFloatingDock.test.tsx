import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FloatingAnchor } from "../../types/app-header";
import { useFloatingDock } from "./useFloatingDock";

const defaultAnchors: FloatingAnchor[] = [
  "top-left", "top-right", "left", "right", "bottom-left", "bottom-right",
];

function action(left: number, top: number, width: number, height: number) {
  const button = document.createElement("button");
  button.textContent = "Form action";
  vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(left, top, width, height));
  document.body.append(button);

  return button;
}

function viewport() {
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("innerHeight", 844);
}

describe("floating accessibility control around form actions", () => {
  afterEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("moves to a clear side anchor when both footer corners contain actions", async () => {
    viewport();
    action(30, 770, 80, 50);
    action(250, 770, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
    expect(localStorage.getItem("nova:a11y-dock")).toBeNull();
  });

  it("retains a saved position while temporarily keeping its form action clear", async () => {
    viewport();
    localStorage.setItem("nova:a11y-dock", JSON.stringify({ anchor: "bottom-left", tucked: false }));
    action(16, 770, 90, 50);
    action(250, 770, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    await waitFor(() => expect(result.current.dock.anchor).toBe("left"));
    expect(JSON.parse(localStorage.getItem("nova:a11y-dock") ?? "{}")).toEqual({ anchor: "bottom-left", tucked: false });
  });

  it("returns to the preferred corner after its obstruction leaves", async () => {
    viewport();
    const back = action(30, 770, 80, 50);
    const save = action(250, 770, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
    act(() => { back.remove(); save.remove(); });
    await waitFor(() => expect(result.current.dock.anchor).toBe("bottom-right"));
  });

  it("retains the original preferred corner when no control occupies it", () => {
    viewport();
    const { result } = renderHook(() => useFloatingDock(36));
    expect(result.current.dock.anchor).toBe("bottom-right");
  });

  it("keeps an open panel's anchor stable until it closes", async () => {
    viewport();
    const { result, rerender } = renderHook(({ paused }) => useFloatingDock(36, "bottom-right", { paused }), { initialProps: { paused: true } });
    action(30, 770, 80, 50);
    action(250, 770, 120, 50);
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
    rerender({ paused: false });
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
  });

  it("does not run collision positioning for an inline header control", async () => {
    viewport();
    action(30, 770, 80, 50);
    action(250, 770, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36, "bottom-right", { enabled: false }));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
  });

  it("updates around controls moved by a nested page scroll", async () => {
    viewport();
    const back = action(30, 500, 80, 50);
    const save = action(250, 500, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    expect(result.current.dock.anchor).toBe("bottom-right");
    vi.spyOn(back, "getBoundingClientRect").mockReturnValue(new DOMRect(30, 770, 80, 50));
    vi.spyOn(save, "getBoundingClientRect").mockReturnValue(new DOMRect(250, 770, 120, 50));
    act(() => { save.dispatchEvent(new Event("scroll")); });
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
  });

  it.each(["transitionend", "animationend"])("remeasures a footer after %s without another layout mutation", async (eventName) => {
    viewport();
    const back = action(30, 900, 80, 50);
    const save = action(250, 900, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
    vi.spyOn(back, "getBoundingClientRect").mockReturnValue(new DOMRect(30, 770, 80, 50));
    vi.spyOn(save, "getBoundingClientRect").mockReturnValue(new DOMRect(250, 770, 120, 50));
    act(() => { save.dispatchEvent(new Event(eventName, { bubbles: true })); });
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
    expect(localStorage.getItem("nova:a11y-dock")).toBeNull();
  });

  it("retains a tucked preference while keeping the edge tab away from actions", async () => {
    viewport();
    localStorage.setItem("nova:a11y-dock", JSON.stringify({ anchor: "bottom-right", tucked: true }));
    action(30, 770, 80, 50);
    action(250, 770, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    await waitFor(() => expect(result.current.dock).toEqual({ anchor: "right", tucked: true }));
    expect(JSON.parse(localStorage.getItem("nova:a11y-dock") ?? "{}")).toEqual({ anchor: "bottom-right", tucked: true });
  });

  it("does not move for a hidden or non-interactive overlay", async () => {
    viewport();
    const overlay = action(250, 770, 120, 50);
    overlay.style.pointerEvents = "none";
    const hidden = action(16, 770, 90, 50);
    hidden.style.visibility = "hidden";
    const { result } = renderHook(() => useFloatingDock(36));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
  });

  it("ignores its own button and the controls inside its panel", async () => {
    viewport();
    action(250, 770, 120, 50).className = "nova-a11y-fab";
    const panel = document.createElement("div");
    panel.className = "nova-a11y-panel";
    panel.append(action(250, 770, 120, 50));
    document.body.append(panel);
    const { result } = renderHook(() => useFloatingDock(36));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
  });

  it("ignores controls in an inert page section", async () => {
    viewport();
    const section = document.createElement("section");
    section.setAttribute("inert", "");
    section.append(action(250, 770, 120, 50));
    document.body.append(section);
    const { result } = renderHook(() => useFloatingDock(36));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
  });

  it("keeps keyboard focus on a form action while the dock moves away", async () => {
    viewport();
    action(30, 770, 80, 50);
    const save = action(250, 770, 120, 50);
    save.focus();
    const { result } = renderHook(() => useFloatingDock(36));
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
    expect(document.activeElement).toBe(save);
  });

  it("remeasures when a control becomes interactive", async () => {
    viewport();
    action(30, 770, 80, 50);
    const save = action(250, 770, 120, 50);
    save.style.pointerEvents = "none";
    const { result } = renderHook(() => useFloatingDock(36));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
    act(() => { save.style.pointerEvents = "auto"; });
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
  });

  it("remeasures actions when the viewport becomes shorter", async () => {
    viewport();
    action(30, 700, 80, 50);
    action(250, 700, 120, 50);
    const { result } = renderHook(() => useFloatingDock(36));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe("bottom-right");
    vi.stubGlobal("innerHeight", 760);
    act(() => { window.dispatchEvent(new Event("resize")); });
    await waitFor(() => expect(result.current.dock.anchor).toBe("right"));
  });

  it("places a top anchor below a header that grows with text size", async () => {
    viewport();
    const header = document.createElement("header");
    header.className = "nova-app-header";
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 390, 100));
    document.body.append(header);
    const { result } = renderHook(() => useFloatingDock(36, "top-right"));
    await waitFor(() => expect(result.current.style.top).toBe(116));
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 390, 160));
    act(() => { header.style.fontSize = "larger"; });
    await waitFor(() => expect(result.current.style.top).toBe(176));
  });

  it("retains legacy saved side preferences", () => {
    viewport();
    localStorage.setItem("nova:a11y-dock", JSON.stringify({ side: "left", tucked: true }));
    const { result } = renderHook(() => useFloatingDock(36));
    expect(result.current.dock).toEqual({ anchor: "bottom-left", tucked: true });
  });

  it.each(defaultAnchors)("retains the caller's clear %s default snap point", async (anchor) => {
    viewport();
    const { result } = renderHook(() => useFloatingDock(36, anchor));
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(result.current.dock.anchor).toBe(anchor);
    expect(localStorage.getItem("nova:a11y-dock")).toBeNull();
  });

  it.each(defaultAnchors)("keeps the expanded controls inside the viewport at %s without replacing its saved preference", async (anchor) => {
    viewport();
    localStorage.setItem("nova:a11y-dock", JSON.stringify({ anchor, tucked: false }));
    const { result } = renderHook(() => useFloatingDock(36, "bottom-right", { paused: true }));
    await act(async () => { await new Promise(requestAnimationFrame); });
    const { left, top } = result.current.expandedStyle;
    expect(left).toBe(anchor.includes("left") ? 16 : 294);
    expect(top).toBe(result.current.style.top);
    expect(top).toBe(anchor.startsWith("top") ? 16 : anchor.startsWith("bottom") ? 792 : 404);
    expect(left).toBeGreaterThanOrEqual(16);
    expect(left + 80).toBeLessThanOrEqual(374);
    expect(anchor.includes("left") ? left : left + 80).toBe(
      anchor.includes("left") ? result.current.style.left : result.current.style.left + 36,
    );
    expect(top).toBeGreaterThanOrEqual(16);
    expect(top + 36).toBeLessThanOrEqual(828);
    expect(JSON.parse(localStorage.getItem("nova:a11y-dock") ?? "{}")).toEqual({ anchor, tucked: false });
  });

  it("keeps the expanded controls below a growing header while automatic avoidance is paused", async () => {
    viewport();
    const header = document.createElement("header");
    header.className = "nova-app-header";
    const rect = vi.spyOn(header, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 390, 100));
    document.body.append(header);
    const { result } = renderHook(() => useFloatingDock(36, "top-right", { paused: true }));
    expect(result.current.expandedStyle.top).toBe(116);
    rect.mockReturnValue(new DOMRect(0, 0, 390, 160));
    act(() => { header.style.fontSize = "larger"; });
    await waitFor(() => expect(result.current.expandedStyle.top).toBe(176));
    expect(result.current.dock.anchor).toBe("top-right");
  });

  it("clamps a horizontal pair between a tall header and the bottom viewport gutter", () => {
    viewport();
    vi.stubGlobal("innerHeight", 300);
    const header = document.createElement("header");
    header.className = "nova-app-header";
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 390, 160));
    document.body.append(header);
    const { result } = renderHook(() => useFloatingDock(36, "right", { paused: true }));
    expect(result.current.expandedStyle).toEqual({ left: 294, top: 176 });
    expect(result.current.expandedStyle.top + 36).toBeLessThanOrEqual(284);
  });
});
