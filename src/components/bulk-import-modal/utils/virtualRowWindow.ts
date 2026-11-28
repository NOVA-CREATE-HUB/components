// Keep physical layout below browser height limits while retaining the complete row range.
export const MAX_SCROLL_HEIGHT = 8_000_000;

export interface RowWindowMetrics {
  count: number;
  rowHeight: number;
  viewportHeight: number;
  headerHeight: number;
}

export function scrollGeometry({ count, rowHeight, viewportHeight, headerHeight }: RowWindowMetrics) {
  const logicalHeight = count * rowHeight;
  const height = Math.min(logicalHeight, MAX_SCROLL_HEIGHT);

  return {
    height,
    compressed: logicalHeight > height,
    physicalRange: Math.max(0, headerHeight + height - viewportHeight),
    logicalRange: Math.max(0, headerHeight + logicalHeight - viewportHeight),
  };
}

export function clampOffset(offset: number, maximum: number) {
  return Math.max(0, Math.min(offset, maximum));
}

export function logicalScrollOffset(physical: number, geometry: ReturnType<typeof scrollGeometry>) {
  if (!geometry.compressed) return clampOffset(physical, geometry.physicalRange);

  return geometry.physicalRange > 0
    ? clampOffset(physical, geometry.physicalRange) / geometry.physicalRange * geometry.logicalRange
    : 0;
}

export function physicalScrollOffset(logical: number, geometry: ReturnType<typeof scrollGeometry>) {
  if (!geometry.compressed) return clampOffset(logical, geometry.logicalRange);

  return geometry.logicalRange > 0
    ? clampOffset(logical, geometry.logicalRange) / geometry.logicalRange * geometry.physicalRange
    : 0;
}

export function virtualRowWindow(
  metrics: RowWindowMetrics,
  physicalOffset: number,
  logicalOffset: number,
  overscan = 25,
) {
  const geometry = scrollGeometry(metrics);
  const physical = clampOffset(physicalOffset, geometry.physicalRange);
  const logical = clampOffset(logicalOffset, geometry.logicalRange);
  const row = Math.min(Math.max(0, metrics.count - 1), Math.floor(logical / metrics.rowHeight));
  const first = Math.max(0, row - overscan);
  const visible = metrics.viewportHeight > 0 ? Math.ceil(metrics.viewportHeight / metrics.rowHeight) : 50;
  const end = Math.min(metrics.count, row + visible + overscan + 1);
  const items = [];

  for (let index = first; index < end; index++) {
    items.push({ key: index, index, start: index * metrics.rowHeight - logical + physical, size: metrics.rowHeight });
  }

  return { ...geometry, items };
}
