/**
 * URL values must contain only decimal digits and fit in a positive safe integer.
 */
export function readPositiveInt(params: URLSearchParams, key: string, fallback: number): number {
  const raw = params.get(key);

  if (raw == null || raw === "" || /\D/.test(raw)) return fallback;

  const n = Number(raw);

  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

/**
 * Caps a page size only when the caller supplies the pager's options.
 */
export function readPageSize(
  params: URLSearchParams,
  key: string,
  fallback: number,
  pageSizeOptions?: readonly number[],
): number {
  const size = readPositiveInt(params, key, fallback);

  return pageSizeOptions && pageSizeOptions.length > 0
    ? Math.min(size, Math.max(...pageSizeOptions))
    : size;
}
