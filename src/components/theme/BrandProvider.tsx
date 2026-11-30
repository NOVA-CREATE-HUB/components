import { createContext, useContext, useMemo } from "react";
import { z } from "zod";
import type { ReactElement } from "react";
import { NOVA_LOGO_ART } from "../nova-logo/art";
import type { BrandProviderProps, NovaBrand, NovaBrandArt, NovaBrandArtInput } from "../../types/theme";

/** The library's default brand: NOVA CREATE HUB's name and logo. */
export const NOVA_BRAND: NovaBrand = {
  name: "NOVA CREATE HUB",
  seal: NOVA_LOGO_ART.seal,
  lockup: NOVA_LOGO_ART.lockup,
};

const NO_ART: NovaBrandArt = { light: "", dark: "", photo: "" };

const BrandContext = createContext<NovaBrand>(NOVA_BRAND);

const artObject = z.object({ light: z.string().optional(), dark: z.string().optional(), photo: z.string().optional() });

/** One URL serves every surface; an object names a URL per surface. */
const artInput = z.union([z.string().transform((url) => ({ light: url, dark: url, photo: url })), artObject]);

function toArt(input: NovaBrandArtInput): NovaBrandArt {
  const { light, dark, photo } = artInput.parse(input);
  const forLight = light ?? dark ?? photo ?? "";
  const forDark = dark ?? light ?? photo ?? "";

  return { light: forLight, dark: forDark, photo: photo ?? forDark };
}

/** Fills a partial brand: an unset logo keeps NOVA CREATE HUB's only while the name is NOVA CREATE HUB's too. */
export function resolveBrand(brand: BrandProviderProps["brand"]): NovaBrand {
  const name = brand.name ?? NOVA_BRAND.name;
  const ownName = name === NOVA_BRAND.name;
  const seal = brand.seal ? toArt(brand.seal) : ownName ? NOVA_BRAND.seal : NO_ART;
  const lockup = brand.lockup ? toArt(brand.lockup) : brand.seal || !ownName ? seal : NOVA_BRAND.lockup;

  return { name, seal, lockup };
}

/**
 * Sets the organisation every branded component presents: LoginScreen,
 * ErrorScreen, the brand Sidebar, NovaLogo and LogoIntro. Without one they show
 * NOVA CREATE HUB. Colours are separate: set them with `novaTheme()`.
 */
export function BrandProvider({ brand, children }: BrandProviderProps): ReactElement {
  const { name, seal, lockup } = brand;
  const value = useMemo(() => resolveBrand({ name, seal, lockup }), [name, seal, lockup]);

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

/** The brand set by the nearest `BrandProvider`, or NOVA CREATE HUB's. */
export function useBrand(): NovaBrand {
  return useContext(BrandContext);
}
