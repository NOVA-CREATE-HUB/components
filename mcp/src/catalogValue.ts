export function catalogValue<T extends object>(catalog: T, key: PropertyKey): T[keyof T] | undefined {
  if (!Object.prototype.hasOwnProperty.call(catalog, key)) {
    return undefined;
  }

  // SAFETY: the own-property check establishes that this key belongs to the catalog.
  return catalog[key as keyof T];
}
