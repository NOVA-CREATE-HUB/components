export { ThemeProvider } from "./ThemeProvider";

export { useTheme } from "./useTheme";

export { useFontSize } from "./useFontSize";

export {
  ACCESSIBILITY_DEFAULTS,
  ACCESSIBILITY_STORAGE_KEY,
  applyAccessibilityPreferences,
  isDefaultAccessibility,
  useAccessibilityPreferences,
} from "./accessibilityPreferences";

export type {
  AccessibilityPreferences,
  Density,
  TextSpacing,
  UseAccessibilityPreferencesReturn,
} from "../../types/accessibility";

export { novaTheme } from "./novaTheme";

export { BrandProvider, NOVA_BRAND, resolveBrand, useBrand } from "./BrandProvider";

export type {
  BrandProviderProps,
  NovaBrand,
  NovaBrandArt,
  NovaBrandArtInput,
  NovaComponentThemeConfig,
  NovaComponentThemeOverrides,
  NovaFontSize,
  NovaTheme,
  NovaThemeConfig,
  ResolvedNovaTheme,
  ThemeProviderProps,
  UseFontSizeReturn,
  UseThemeReturn,
} from "../../types/theme";

export type {
  NovaColorValue,
  NovaComponentTokenMap,
  NovaGlobalTokens,
  NovaLengthValue,
  NovaOpacityValue,
  NovaShadowValue,
  NovaStringValue,
  NovaZIndexValue,
} from "../../generated/components.theme";
