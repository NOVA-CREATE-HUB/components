import type { HTMLAttributes } from "react";

/** The seal alone, or the seal beside the brand wordmark. */
export type NovaLogoLayout = "seal" | "lockup";

/**
 * What the logo sits on. `auto` follows the theme. `photo` is for artwork or
 * any mid-tone surface, where only the white mark holds enough contrast.
 */
export type NovaLogoSurface = "auto" | "light" | "dark" | "photo";

export interface NovaLogoProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** @default "seal" */
  layout?: NovaLogoLayout;
  /** @default "auto" */
  surface?: NovaLogoSurface;
  /**
   * Height in pixels. The width follows the artwork.
   * @default 40
   */
  height?: number;
  /**
   * Accessible name. Pass an empty string beside visible text that already names the brand.
   * @default the brand name
   */
  alt?: string;
  className?: string;
}
