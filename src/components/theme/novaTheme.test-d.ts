import { describe, expectTypeOf, it } from "vitest";
import { novaTheme } from "./novaTheme";
import type { NovaThemeConfig } from "../../types/theme";

describe("novaTheme types", () => {
  it("accepts a known global token with a valid value", () => {
    novaTheme({ light: { primary: "#1d4ed8" } });
    novaTheme({ light: { primary: "var(--nova-brand)" } });
    novaTheme({ light: { zHeader: 20 } });
    novaTheme({ light: { radiusBase: "8px" } });
  });

  it("rejects an unknown global token key", () => {
    // @ts-expect-error -- "notARealToken" is not a known global token
    novaTheme({ light: { notARealToken: "#000" } });
  });

  it("rejects the raw CSS custom property name — keys are camelCase", () => {
    // @ts-expect-error -- keys are camelCase ("primary"), not the raw "--nova-primary" string
    novaTheme({ light: { "--nova-primary": "#1d4ed8" } });
  });

  it("rejects a value of the wrong shape for a token's group", () => {
    // @ts-expect-error -- color tokens must be a recognized CSS color function/hex/var(), not a bare word
    novaTheme({ light: { primary: "blue" } });
    // @ts-expect-error -- z-index tokens are numbers, not strings
    novaTheme({ light: { zHeader: "20" } });
    // @ts-expect-error -- length tokens need a unit
    novaTheme({ light: { radiusBase: "8" } });
  });

  it("accepts a known component token with a valid value", () => {
    novaTheme({ components: { AppHeader: { light: { bg: "#111827" } } } });
    novaTheme({ components: { Card: { dark: { padding: "24px" } } } });
  });

  it("rejects an unknown component key", () => {
    novaTheme({
      components: {
        // @ts-expect-error -- "NotAComponent" is not in the component token map
        NotAComponent: { light: {} },
      },
    });
  });

  it("rejects a token that belongs to a different component", () => {
    novaTheme({
      components: {
        // @ts-expect-error -- "padding" is Card's token, not AppHeader's
        AppHeader: { light: { padding: "24px" } },
      },
    });
  });

  it("supports 'all' alongside light/dark, at both the global and component level", () => {
    novaTheme({ all: { radiusBase: "12px" }, light: { primary: "#1d4ed8" } });
    novaTheme({ components: { Card: { all: { padding: "16px" }, dark: { padding: "20px" } } } });
  });

  it("keeps light/dark/all/components optional", () => {
    expectTypeOf<NovaThemeConfig>().toHaveProperty("light").toEqualTypeOf<NovaThemeConfig["light"]>();
    novaTheme({});
  });
});
