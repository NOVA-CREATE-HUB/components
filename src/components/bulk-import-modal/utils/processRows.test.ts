import { describe, expect, it } from "vitest";
import { processRows } from "./processRows";

describe("row processing", () => {
  it("yields to another task and finishes in row order", async () => {
    let heartbeat = false;
    let yielded = false;
    const visited: number[] = [];
    const task = new MessageChannel();
    task.port1.onmessage = () => {
      heartbeat = true;
      task.port1.close();
      task.port2.close();
    };

    task.port2.postMessage(null);

    await processRows(1000, (index) => {
      visited.push(index);

      if (heartbeat && index < 999) yielded = true;
    }, { maxRowsPerSlice: 32 });

    expect(yielded).toBe(true);
    expect(visited).toEqual(Array.from({ length: 1000 }, (_, index) => index));
  });

  it("stops before visiting another row after cancellation", async () => {
    const controller = new AbortController();
    const visited: number[] = [];
    await expect(processRows(1000, (index) => {
      visited.push(index);

      if (index === 10) controller.abort();
    }, { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(visited).toHaveLength(11);
  });

  it("publishes monotonic progress once for each percentage and completes empty work", async () => {
    const progress: number[] = [];
    await processRows(500, () => {}, { maxRowsPerSlice: 1, onProgress: (value) => progress.push(value) });
    expect(progress[progress.length - 1]).toBe(100);
    expect(new Set(progress).size).toBe(progress.length);
    expect(progress.every((value, index) => index === 0 || value > progress[index - 1])).toBe(true);
    const empty: number[] = [];
    await processRows(0, () => {}, { onProgress: (value) => empty.push(value) });
    expect(empty).toEqual([100]);
  });
});
