/** Letter, word and line spacing, a step at a time. */
export type TextSpacing = "standard" | "wide" | "wider";

/** How much room sits around controls and rows. */
export type Density = "compact" | "standard" | "comfortable";

/**
 * The reader's accessibility choices beyond text size (which the theme's
 * `fontSize` holds). Each one is written onto `<html>` as a `data-nova-*`
 * attribute for the stylesheet to read.
 */
export interface AccessibilityPreferences {
  textSpacing: TextSpacing;
  density: Density;
  /** Darker secondary text and borders. */
  highContrast: boolean;
  boldText: boolean;
  underlineLinks: boolean;
  /** A thick focus outline that shows on every surface. */
  strongFocus: boolean;
  /** Things change in place instead of moving. */
  reduceMotion: boolean;
}

export interface UseAccessibilityPreferencesReturn {
  preferences: AccessibilityPreferences;
  setPreference: <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K],
  ) => void;
  /** Every choice back to its default, text size included when a theme is present. */
  reset: () => void;
}
