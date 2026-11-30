import type { CSSProperties, ReactNode } from "react";
import type { NovaComponentTokenMap, NovaGlobalTokens } from "../generated/components.theme";

export type NovaTheme = "light" | "dark" | "system";

export type ResolvedNovaTheme = "light" | "dark";

/** Accessibility text-size step. "md" is the default and matches the shipped sizes. */
export type NovaFontSize = "sm" | "md" | "lg" | "xl";

export interface ThemeProviderProps {
  theme?: NovaTheme;
  defaultTheme?: NovaTheme;
  onThemeChange?: (theme: NovaTheme) => void;
  /** localStorage key for persisting theme across sessions. Omit for no persistence. */
  storageKey?: string;
  /** Controlled accessibility text-size step. */
  fontSize?: NovaFontSize;
  defaultFontSize?: NovaFontSize;
  onFontSizeChange?: (fontSize: NovaFontSize) => void;
  /** localStorage key for persisting font size across sessions. Omit for no persistence. */
  fontSizeStorageKey?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export interface ThemeContextValue {
  theme: NovaTheme;
  setTheme: (theme: NovaTheme) => void;
  resolvedTheme: ResolvedNovaTheme;
  fontSize: NovaFontSize;
  setFontSize: (fontSize: NovaFontSize) => void;
}

export type UseThemeReturn = ThemeContextValue;

export type UseFontSizeReturn = Pick<ThemeContextValue, "fontSize" | "setFontSize">;

export interface NovaComponentThemeOverrides<T> {
  /** Applied to both light and dark, per token — a token here is skipped if that mode sets its own value. */
  all?: T;
  light?: T;
  dark?: T;
}

export type NovaComponentThemeConfig = {
  [K in keyof NovaComponentTokenMap]?: NovaComponentThemeOverrides<NovaComponentTokenMap[K]>;
};

export interface NovaThemeConfig {
  /** --nova-* token overrides applied to both light and dark — per token, skipped if that mode sets its own value below. */
  all?: NovaGlobalTokens;
  /** --nova-* token overrides applied under [data-nova-theme="light"] */
  light?: NovaGlobalTokens;
  /** --nova-* token overrides applied under [data-nova-theme="dark"] */
  dark?: NovaGlobalTokens;
  /** Per-component --nova-<component>-* token overrides, keyed by component name (e.g. AppHeader, Card). */
  components?: NovaComponentThemeConfig;
}

/** One image per surface: a light page, a dark page, and a photograph or mid-tone. */
export interface NovaBrandArt {
  light: string;
  dark: string;
  photo: string;
}

/**
 * A logo as a `BrandProvider` accepts it: one URL for every surface, or a URL
 * per surface. A missing surface borrows the nearest one (photo falls back to
 * dark, dark to light, light to dark).
 */
export type NovaBrandArtInput = string | Partial<NovaBrandArt>;

/** The organisation the components present: its name and its logo. */
export interface NovaBrand {
  /** Shown as the wordmark, in default headings and copyright lines, and as alt text. */
  name: string;
  /** The mark alone, roughly square. */
  seal: NovaBrandArt;
  /** The mark beside the name, wide. */
  lockup: NovaBrandArt;
}

export interface BrandProviderProps {
  /**
   * The client's brand. Every field is optional: `name` defaults to
   * "NOVA CREATE HUB", a missing `seal` keeps the NOVA CREATE HUB seal only when
   * `name` is also left unset, and a missing `lockup` falls back to the seal.
   */
  brand: { name?: string; seal?: NovaBrandArtInput; lockup?: NovaBrandArtInput };
  children?: ReactNode;
}
