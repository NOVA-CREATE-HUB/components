import { z } from "zod";

/**
 * Additive design-system version pins.
 *
 * Defaults (no `data-nova-version` attribute) always render the LATEST
 * version. Older versions opt in to frozen overrides by stamping
 * `data-nova-version="<pin>"` on a subtree — typically via `<VersionPin>` or
 * the `version` prop on `AppLayout`.
 *
 * Additive means: new versions only ADD a new `[data-nova-version="x.y"]`
 * block in `src/styles/versions.css`. Never edit or delete an older block,
 * never change a default token to fix an old version.
 */

export const NOVA_VERSIONS = ["1.22", "2.2", "2.3", "2.4"] as const;

export type NovaVersion = (typeof NOVA_VERSIONS)[number];

/** Defaults render this. Bump when a new version ships. */
export const LATEST_NOVA_VERSION: NovaVersion = "2.4";

const versionSchema = z.enum(NOVA_VERSIONS);

export function isNovaVersion(value: unknown): value is NovaVersion {
  return versionSchema.safeParse(value).success;
}
