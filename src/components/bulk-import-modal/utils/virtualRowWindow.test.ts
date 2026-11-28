import { describe, expect, it } from "vitest";
import { MAX_SCROLL_HEIGHT, logicalScrollOffset, physicalScrollOffset, scrollGeometry, virtualRowWindow } from "./virtualRowWindow";

describe("bounded bulk row coordinates", () => {
  for (const count of [0, 2, 50, 1_000_000, 1_048_575, 3_000_000]) {
    for (const rowHeight of [44, 76, 152]) {
      it(`reaches every part of ${count} rows at ${rowHeight}px without browser-sized overflow`, () => {
        const metrics = { count, rowHeight, headerHeight: 40, viewportHeight: 600 };
        const geometry = scrollGeometry(metrics);

        expect(geometry.height).toBeLessThanOrEqual(MAX_SCROLL_HEIGHT);

        for (const fraction of [0, 0.5, 1]) {
          const physical = geometry.physicalRange * fraction;
          const logical = logicalScrollOffset(physical, geometry);
          const window = virtualRowWindow(metrics, physical, logical);

          expect(physicalScrollOffset(logical, geometry)).toBeCloseTo(physical, 6);
          expect(window.items.length).toBeLessThanOrEqual(Math.ceil(600 / rowHeight) + 52);
          expect(window.items.every(item => item.index >= 0 && item.index < count)).toBe(true);

          if (!count) continue;

          const visibleIndex = Math.min(count - 1, Math.floor(logical / rowHeight));

          expect(window.items.some(item => item.index === visibleIndex)).toBe(true);

          if (fraction === 0) expect(window.items[0].index).toBe(0);

          if (fraction === 1) {
            const last = window.items[window.items.length - 1];

            expect(last.index).toBe(count - 1);
            expect(last.start + last.size).toBeCloseTo(geometry.height, 5);
          }
        }
      });
    }
  }

  it("retains precise wheel movement even when physical scrollTop is rounded", () => {
    const metrics = { count: 3_000_000, rowHeight: 76, headerHeight: 40, viewportHeight: 600 };
    const window = virtualRowWindow(metrics, 4, 100);
    const first = window.items[0];

    expect(first.start).toBe(-96);
    expect(first.size).toBe(76);
  });

  it("does not scale ordinary datasets", () => {
    const metrics = { count: 100, rowHeight: 44, headerHeight: 40, viewportHeight: 600 };
    const geometry = scrollGeometry(metrics);

    expect(geometry.compressed).toBe(false);
    expect(logicalScrollOffset(123, geometry)).toBe(123);
    expect(physicalScrollOffset(123, geometry)).toBe(123);
  });
});
