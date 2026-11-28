interface ProcessRowsOptions {
  signal?: AbortSignal;
  onProgress?: (percentage: number) => void;
  maxRowsPerSlice?: number;
  onSliceStart?: () => void;
  onSliceEnd?: () => void;
}

const SLICE_MS = 6;

export function yieldToMain(): Promise<void> {
  if (typeof MessageChannel !== "undefined") {
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        channel.port2.close();
        resolve();
      };

      channel.port2.postMessage(null);
    });
  }

  if (typeof scheduler !== "undefined" && scheduler.yield) {
    return scheduler.yield();
  }

  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function checkCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("The operation was aborted.", "AbortError");
  }
}

export async function processRows(
  total: number,
  visit: (index: number) => void,
  options: ProcessRowsOptions = {},
): Promise<void> {
  const { signal, onProgress, maxRowsPerSlice = 16_384 } = options;

  if (!Number.isFinite(maxRowsPerSlice) || maxRowsPerSlice < 1) {
    throw new RangeError("Row slice size must be positive.");
  }

  checkCancelled(signal);
  let sliceStarted = performance.now();
  let sliceRows = 0;
  let lastProgress = -1;
  let sliceOpen = false;

  const startSlice = () => {
    sliceOpen = true;
    options.onSliceStart?.();
  };

  const endSlice = () => {
    if (!sliceOpen) return;
    sliceOpen = false;
    options.onSliceEnd?.();
  };

  const report = (completed: number) => {
    const percentage = total === 0 ? 100 : Math.round(completed / total * 100);

    if (percentage !== lastProgress) {
      lastProgress = percentage;
      onProgress?.(percentage);
    }
  };

  try {
    startSlice();

    for (let index = 0; index < total; index++) {
      checkCancelled(signal);
      visit(index);
      sliceRows++;

      if (index + 1 < total && (
        sliceRows >= maxRowsPerSlice ||
        (sliceRows % 64 === 0 && performance.now() - sliceStarted >= SLICE_MS)
      )) {
        endSlice();
        report(index + 1);
        checkCancelled(signal);
        await yieldToMain();
        checkCancelled(signal);
        sliceStarted = performance.now();
        sliceRows = 0;
        startSlice();
      }
    }

    checkCancelled(signal);
    endSlice();
    report(total);
    checkCancelled(signal);
  } finally {
    endSlice();
  }
}
