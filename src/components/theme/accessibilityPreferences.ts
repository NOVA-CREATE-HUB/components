import { useSyncExternalStore } from "react";
import { z } from "zod";
import type {
  AccessibilityPreferences,
  UseAccessibilityPreferencesReturn,
} from "../../types/accessibility";

export const ACCESSIBILITY_STORAGE_KEY = "nova:accessibility";

export const ACCESSIBILITY_DEFAULTS: AccessibilityPreferences = {
  textSpacing: "standard",
  density: "standard",
  highContrast: false,
  boldText: false,
  underlineLinks: false,
  strongFocus: false,
  reduceMotion: false,
};

// Each field falls back to its default on its own, so one bad value never drops the rest.
const storedSchema = z
  .object({
    textSpacing: z.enum(["standard", "wide", "wider"]).catch(ACCESSIBILITY_DEFAULTS.textSpacing),
    density: z.enum(["compact", "standard", "comfortable"]).catch(ACCESSIBILITY_DEFAULTS.density),
    highContrast: z.boolean().catch(ACCESSIBILITY_DEFAULTS.highContrast),
    boldText: z.boolean().catch(ACCESSIBILITY_DEFAULTS.boldText),
    underlineLinks: z.boolean().catch(ACCESSIBILITY_DEFAULTS.underlineLinks),
    strongFocus: z.boolean().catch(ACCESSIBILITY_DEFAULTS.strongFocus),
    reduceMotion: z.boolean().catch(ACCESSIBILITY_DEFAULTS.reduceMotion),
  })
  .catch(ACCESSIBILITY_DEFAULTS);

function read(): AccessibilityPreferences {
  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);

    return raw ? storedSchema.parse(JSON.parse(raw)) : ACCESSIBILITY_DEFAULTS;
  } catch (error) {
    // Storage blocked or unreadable: the defaults apply for this visit.
    console.warn("Accessibility preferences could not be read.", error);

    return ACCESSIBILITY_DEFAULTS;
  }
}

/** True when every choice is still at its default. */
export function isDefaultAccessibility(preferences: AccessibilityPreferences): boolean {
  return (
    preferences.textSpacing === ACCESSIBILITY_DEFAULTS.textSpacing &&
    preferences.density === ACCESSIBILITY_DEFAULTS.density &&
    preferences.highContrast === ACCESSIBILITY_DEFAULTS.highContrast &&
    preferences.boldText === ACCESSIBILITY_DEFAULTS.boldText &&
    preferences.underlineLinks === ACCESSIBILITY_DEFAULTS.underlineLinks &&
    preferences.strongFocus === ACCESSIBILITY_DEFAULTS.strongFocus &&
    preferences.reduceMotion === ACCESSIBILITY_DEFAULTS.reduceMotion
  );
}

/** Writes each choice onto <html> as data-nova-*, where the stylesheet keys off it. */
export function applyAccessibilityPreferences(preferences: AccessibilityPreferences) {
  if (typeof document === "undefined") return;

  const root = document.documentElement.dataset;
  root.novaTextSpacing = preferences.textSpacing;
  root.novaDensity = preferences.density;
  root.novaContrast = preferences.highContrast ? "high" : "standard";
  root.novaBoldText = String(preferences.boldText);
  root.novaUnderlineLinks = String(preferences.underlineLinks);
  root.novaFocus = preferences.strongFocus ? "strong" : "standard";
  root.novaMotion = preferences.reduceMotion ? "reduce" : "system";
}

let current: AccessibilityPreferences = ACCESSIBILITY_DEFAULTS;

let loaded = false;

const listeners = new Set<() => void>();

/** Reads the saved choices and applies them to <html> once. `ThemeProvider` calls it, so every page honours them, panel or not. */
export function loadAccessibilityPreferences() {
  ensureLoaded();
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;

  loaded = true;
  current = read();
  applyAccessibilityPreferences(current);
  window.addEventListener("storage", (event) => {
    if (event.key !== ACCESSIBILITY_STORAGE_KEY) return;

    current = read();
    applyAccessibilityPreferences(current);
    listeners.forEach((listener) => listener());
  });
}

function commit(next: AccessibilityPreferences) {
  current = next;

  try {
    window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    // Private mode or a full quota: the choice still applies for this visit.
    console.warn("Accessibility preferences could not be saved.", error);
  }

  applyAccessibilityPreferences(next);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function snapshot() {
  ensureLoaded();

  return current;
}

/** The reader's accessibility choices, saved on this device and applied to <html>. */
export function useAccessibilityPreferences(): UseAccessibilityPreferencesReturn {
  const preferences = useSyncExternalStore(subscribe, snapshot, () => ACCESSIBILITY_DEFAULTS);

  return {
    preferences,
    setPreference: (key, value) => {
      if (current[key] === value) return;

      commit({ ...current, [key]: value });
    },
    reset: () => commit(ACCESSIBILITY_DEFAULTS),
  };
}
