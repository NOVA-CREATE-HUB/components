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
