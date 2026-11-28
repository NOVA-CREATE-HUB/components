import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProcessingItem } from "../../types/processing-widget";
import { ProcessingWidget } from "./ProcessingWidget";

const job: ProcessingItem = { id: "attempt-1", name: "Evidence.pdf", reference: "REF-1", status: "processing", progress: 42 };

afterEach(() => vi.useRealTimers());

describe("ProcessingWidget", () => {
  it("does not render an empty queue or display attempt IDs", () => {
    const { rerender } = render(<ProcessingWidget items={[]} />);
    expect(screen.queryByRole("region")).toBeNull();
    rerender(<ProcessingWidget items={[job]} />);
    expect(screen.getByText(job.name)).toBeVisible();
    expect(screen.getByText("REF-1")).toBeVisible();
    expect(screen.queryByText(job.id)).toBeNull();
  });

  it("collapses the list into a progress summary and restores it with the same control", () => {
    render(<ProcessingWidget items={[job]} />);
    const control = screen.getByRole("button", { name: "Collapse processing panel" });
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(job.name)).not.toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "42");
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(job.name)).toBeVisible();
  });

  it("keeps unknown progress indeterminate instead of assigning a percentage", () => {
    render(<ProcessingWidget items={[job, { ...job, id: "unknown", name: "Unknown.pdf", progress: null }]} defaultExpanded={false} />);
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
  });

  it("renders reported progress as a donut in the row instead of a timer or horizontal bar", () => {
    const { container } = render(<ProcessingWidget items={[job]} />);
    const progress = screen.getByRole("progressbar", { name: "Processing progress for Evidence.pdf" });
    expect(progress.tagName.toLowerCase()).toBe("svg");
    expect(progress).toHaveAttribute("aria-valuenow", "42");
    expect(progress.querySelector(".nova-processing-widget__status-progress")).toHaveAttribute("stroke-dashoffset", "58");
    expect(container.querySelector(".nova-progress-bar")).toBeNull();
  });

  it("shows an indeterminate donut for queued work and fills the ring only on confirmed success", () => {
    const { container, rerender } = render(<ProcessingWidget items={[{ ...job, status: "pending", progress: null }]} />);
    const pending = screen.getByRole("progressbar", { name: "Processing progress for Evidence.pdf" });
    expect(pending).not.toHaveAttribute("aria-valuenow");
    expect(pending.querySelector(".nova-processing-widget__status-spinner")).not.toBeNull();
    rerender(<ProcessingWidget items={[{ ...job, progress: 100 }]} />);
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
    rerender(<ProcessingWidget items={[{ ...job, status: "succeeded", progress: null }]} />);
    const complete = container.querySelector(".nova-processing-widget__item .nova-processing-widget__status--succeeded");
    expect(complete?.querySelector(".nova-processing-widget__status-circle")).not.toBeNull();
    expect(complete?.querySelector(".nova-processing-widget__status-mark")).not.toBeNull();
    expect(complete?.querySelector(".nova-processing-widget__status-spinner")).toBeNull();
  });

  it("retains failures and exposes details and retry only when explicitly permitted", () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    const failed: ProcessingItem = { ...job, status: "failed", failureReason: "The file is too large.", failureDetails: [{ file: job.name, message: "Choose a file below 100 MB." }], retryable: false, retryBlockReason: "Correct the file before submitting again." };
    const { rerender } = render(<ProcessingWidget items={[failed]} onRetry={onRetry} />);
    act(() => vi.advanceTimersByTime(100000));
    expect(screen.getByText(failed.failureReason!)).toBeVisible();
    expect(screen.queryByText("Choose a file below 100 MB.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show failure details for Evidence.pdf" }));
    expect(screen.getAllByText(failed.failureReason!)).toHaveLength(2);
    expect(screen.getByText("Choose a file below 100 MB.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    rerender(<ProcessingWidget items={[{ ...failed, retryable: true }]} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ retryable: true }));
  });

  it("shows only error subtext and preserves accessible progress and full failure details", () => {
    const { rerender } = render(<ProcessingWidget items={[{ ...job, stage: "Reading contents..." }]} />);
    expect(screen.getByText("Reading contents...")).toHaveClass("nova-processing-widget__status-label");
    expect(screen.queryByText("42%")).toBeNull();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "42");
    rerender(<ProcessingWidget items={[{ ...job, status: "failed", failureReason: "The file is too large." }]} />);
    expect(screen.getByText("The file is too large.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Show failure details for Evidence.pdf" }));
    expect(screen.getAllByText("The file is too large.")).toHaveLength(2);
    rerender(<ProcessingWidget items={[{ ...job, status: "succeeded", failureReason: "The file is too large." }]} />);
    expect(screen.queryByText("The file is too large.")).toBeNull();
  });

  it("opens active work without dismissing it and opens completed work before the exit animation", () => {
    vi.useFakeTimers();
    const onItemClick = vi.fn();
    const onDismiss = vi.fn();
    const { rerender } = render(<ProcessingWidget items={[job]} onItemClick={onItemClick} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole("button", { name: "Open Evidence.pdf" }));
    expect(onItemClick).toHaveBeenCalledWith(job);
    expect(onDismiss).not.toHaveBeenCalled();
    const complete = { ...job, status: "succeeded" as const };
    rerender(<ProcessingWidget items={[complete]} onItemClick={onItemClick} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole("button", { name: "Open Evidence.pdf" }));
    expect(onItemClick).toHaveBeenLastCalledWith(complete);
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(onDismiss).toHaveBeenCalledWith(complete);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("pauses successful dismissal for hover and focus, then animates out without hiding failures", () => {
    vi.useFakeTimers();
    const complete = { ...job, status: "succeeded" as const };
    const failure = { ...job, id: "failure", name: "Failure.pdf", status: "failed" as const };
    render(<ProcessingWidget items={[complete, failure]} autoDismissDelay={1000} />);
    const region = screen.getByRole("region");
    fireEvent.mouseEnter(region);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText(job.name)).toBeVisible();
    fireEvent.mouseLeave(region);
    fireEvent.focus(screen.getByRole("button", { name: "Collapse processing panel" }));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText(job.name)).toBeVisible();
    fireEvent.blur(screen.getByRole("button", { name: "Collapse processing panel" }), { relatedTarget: null });
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText(job.name)).toBeNull();
    expect(screen.getByText(failure.name)).toBeVisible();
  });

  it("does not restart an exit when a parent receives frequent status snapshots", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const complete = { ...job, status: "succeeded" as const };
    const onItemClick = vi.fn();
    const { rerender } = render(<ProcessingWidget items={[complete]} onDismiss={onDismiss} onItemClick={onItemClick} />);
    expect(screen.queryByRole("button", { name: "Dismiss notification for Evidence.pdf" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open Evidence.pdf" }));
    act(() => vi.advanceTimersByTime(100));
    rerender(<ProcessingWidget items={[{ ...complete }]} onDismiss={(item) => onDismiss(item)} onItemClick={onItemClick} />);
    act(() => vi.advanceTimersByTime(100));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("dismisses only finished notifications and makes a retried attempt visible again", () => {
    const failed = { ...job, id: "failed", name: "Failed.pdf", status: "failed" as const };
    const { rerender } = render(<ProcessingWidget items={[job, failed]} />);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss finished items" }));
    expect(screen.queryByText(failed.name)).toBeNull();
    expect(screen.getByText(job.name)).toBeVisible();
    rerender(<ProcessingWidget items={[job, { ...failed, status: "pending" }]} />);
    expect(screen.getByText(failed.name)).toBeVisible();
    expect(within(screen.getByRole("region")).queryByRole("button", { name: "Dismiss finished items" })).toBeNull();
    rerender(<ProcessingWidget items={[job, failed]} />);
    expect(screen.getByText(failed.name)).toBeVisible();
  });

  it("reports controlled collapse changes and respects custom labels", () => {
    const onExpandedChange = vi.fn();
    render(<ProcessingWidget items={[job]} expanded={true} onExpandedChange={onExpandedChange} labels={{ title: "Background work" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Collapse processing panel" }));
    expect(onExpandedChange).toHaveBeenCalledWith(false);
    expect(screen.getByText(job.name)).toBeVisible();
    expect(screen.getByRole("region", { name: "Background work" })).toBeVisible();
  });

  it("keeps unresolved failures visible when the owner forbids dismissal", () => {
    const failed = { ...job, id: "failed", name: "Failed.pdf", status: "failed" as const };
    const complete = { ...job, id: "complete", name: "Complete.pdf", status: "succeeded" as const };
    const onDismiss = vi.fn();
    render(<ProcessingWidget items={[failed, complete]} canDismiss={(item) => item.status === "succeeded"} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss finished items" }));
    expect(screen.getByText(failed.name)).toBeVisible();
    expect(screen.queryByText(complete.name)).toBeNull();
    expect(onDismiss).toHaveBeenCalledExactlyOnceWith(complete);
    expect(screen.queryByRole("button", { name: "Dismiss finished items" })).toBeNull();
  });

  it("does not automatically hide a completed item when its owner forbids dismissal", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<ProcessingWidget items={[{ ...job, status: "succeeded" }]} canDismiss={() => false} autoDismissDelay={1000} onDismiss={onDismiss} />);
    act(() => vi.advanceTimersByTime(2000));
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByText(job.name)).toBeVisible();
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
