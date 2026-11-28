import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useInfiniteScroll } from "./useInfiniteScroll";
import type { UseInfiniteScrollOptions } from "./useInfiniteScroll";

type Callback = (entries: Pick<IntersectionObserverEntry, "isIntersecting">[]) => void;

let callbacks: Callback[] = [];

let disconnect: ReturnType<typeof vi.fn>;

beforeEach(() => {
  callbacks = [];
  disconnect = vi.fn();

  class FakeObserver {
    constructor(cb: Callback) {
      callbacks.push(cb);
    }
    observe() {}
    unobserve() {}
    disconnect = disconnect;
  }

  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function Probe(options: UseInfiniteScrollOptions) {
  const { sentinelRef, inView } = useInfiniteScroll(options);

  return <div ref={sentinelRef} data-testid="sentinel" data-inview={String(inView)} />;
}

const see = (isIntersecting: boolean) =>
  act(() => callbacks[callbacks.length - 1]([{ isIntersecting }]));

describe("useInfiniteScroll", () => {
  it("calls onLoadMore when the sentinel comes into view", () => {
    const onLoadMore = vi.fn();
    render(<Probe onLoadMore={onLoadMore} />);
    expect(onLoadMore).not.toHaveBeenCalled();
    see(true);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("does not call while loading, and calls again once a load leaves it in view", () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(<Probe onLoadMore={onLoadMore} />);
    see(true);
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    rerender(<Probe onLoadMore={onLoadMore} loading />);
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    // The page landed and the sentinel is still on screen: ask for the next.
    rerender(<Probe onLoadMore={onLoadMore} loading={false} />);
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it("does not call when the sentinel leaves view", () => {
    const onLoadMore = vi.fn();
    render(<Probe onLoadMore={onLoadMore} />);
    see(true);
    see(false);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("stops observing and never calls when hasMore is false", () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(<Probe onLoadMore={onLoadMore} />);
    rerender(<Probe onLoadMore={onLoadMore} hasMore={false} />);
    expect(disconnect).toHaveBeenCalled();
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("is inert without IntersectionObserver", () => {
    vi.unstubAllGlobals();
    const onLoadMore = vi.fn();
    const { getByTestId } = render(<Probe onLoadMore={onLoadMore} />);
    expect(getByTestId("sentinel").dataset.inview).toBe("false");
    expect(onLoadMore).not.toHaveBeenCalled();
  });
});
