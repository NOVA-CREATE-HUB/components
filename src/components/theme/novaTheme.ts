import { catalogValue } from "../../utils/catalogValue";
import {
  NOVA_COMPONENT_SELECTORS,
  NOVA_COMPONENT_TOKEN_VARS,
  NOVA_GLOBAL_TOKEN_VARS,
} from "../../generated/components.theme";
import type { NovaThemeConfig } from "../../types/theme";

const STYLE_TAG_ID = "nova-theme-overrides";

type ComponentOverrides = NonNullable<NonNullable<NovaThemeConfig["components"]>[keyof NonNullable<NovaThemeConfig["components"]>]>;

type TokenValues = NonNullable<NovaThemeConfig["all"]> | NonNullable<ComponentOverrides["all"]>;

type VarMap = Record<string, string>;

function toDeclarations(vars: TokenValues, varMap: VarMap): string {
  return Object.entries(vars)
    .filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[0] in varMap)
    .map(([key, value]) => `  ${varMap[key]}: ${value};`)
    .join("\n");
}

function globalRule(selector: string, vars: TokenValues | undefined, varMap: VarMap): string {
  if (!vars || Object.keys(vars).length === 0) return "";

  return `${selector} {\n${toDeclarations(vars, varMap)}\n}`;
}

function componentRule(
  mode: "light" | "dark",
  selector: string,
  vars: TokenValues | undefined,
  varMap: VarMap,
): string {
  if (!vars || Object.keys(vars).length === 0) return "";

  return `[data-nova-theme="${mode}"] ${selector} {\n${toDeclarations(vars, varMap)}\n}`;
}

// Merges "all" underneath a mode's own overrides, per token — a token set
// in both is won by the mode-specific value.
function withDefaults(all: TokenValues | undefined, mode: TokenValues | undefined): TokenValues | undefined {
  if (!all && !mode) return undefined;

  return { ...all, ...mode };
}

/**
 * Injects a <style> tag overriding --nova-* tokens for light/dark mode,
 * globally and/or per component. Selectors are matched to the specificity
 * the library's own CSS uses for that token, so the override wins via
 * source order (this tag is appended after the library stylesheet)
 * rather than needing !important. Keys are camelCase (e.g. "primary",
 * "radiusBase") and are translated to their real --nova-* custom property.
 */
export function novaTheme(config: NovaThemeConfig): void {
  if (typeof document === "undefined") return;

  const all = config.all;

  const rules = [
    globalRule(
      ':root[data-nova-theme="light"], .nova-theme[data-nova-theme="light"]',
      withDefaults(all, config.light),
      NOVA_GLOBAL_TOKEN_VARS,
    ),
    globalRule(
      ':root[data-nova-theme="dark"], .nova-theme[data-nova-theme="dark"]',
      withDefaults(all, config.dark),
      NOVA_GLOBAL_TOKEN_VARS,
    ),
  ];

  for (const [component, overrides] of Object.entries(config.components ?? {})) {
    const selector = catalogValue(NOVA_COMPONENT_SELECTORS, component);
    const varMap = catalogValue(NOVA_COMPONENT_TOKEN_VARS, component);

    if (!selector || !varMap || !overrides) continue;
    const componentAll = overrides.all;
    rules.push(
      componentRule(
        "light",
        selector,
        withDefaults(componentAll, overrides.light),
        varMap,
      ),
    );
    rules.push(
      componentRule(
        "dark",
        selector,
        withDefaults(componentAll, overrides.dark),
        varMap,
      ),
    );
  }

  const css = rules.filter(Boolean).join("\n\n");

  let styleTag = document.getElementById(STYLE_TAG_ID);

  if (styleTag && !(styleTag instanceof HTMLStyleElement)) {
    throw new Error("Theme override id belongs to a non-style element.");
  }

  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = STYLE_TAG_ID;
    document.head.appendChild(styleTag);
  }

  styleTag.textContent = css;
}
