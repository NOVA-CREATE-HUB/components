import type { HTMLAttributes } from "react";
import type { NovaVersion } from "./version";

export interface VersionPinClassNames {
  root?: string;
}

export interface VersionPinProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  /**
   * Frozen version to render inside this subtree. The pin is additive:
   * latest needs no pin (omit this wrapper); older versions stamp
   * `data-nova-version` so `src/styles/versions.css` can freeze them.
   */
  version: NovaVersion;
  classNames?: VersionPinClassNames;
  className?: string;
}
