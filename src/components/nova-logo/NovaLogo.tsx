import { forwardRef } from "react";
import type { NovaLogoProps } from "../../types/nova-logo";
import { cn } from "../../utils/cn";
import { useBrand } from "../theme/BrandProvider";
import "./styles/nova-logo.css";

export { NOVA_LOGO_ART } from "./art";

/**
 * The brand's logo: NOVA CREATE HUB's unless a `BrandProvider` sets another. It
 * picks the variant that reads on its surface and follows the theme unless a
 * surface is named. Renders nothing when the brand has no logo.
 */
export const NovaLogo = /* @__PURE__ */ forwardRef<HTMLSpanElement, NovaLogoProps>(function NovaLogo(
  { layout = "seal", surface = "auto", height = 40, alt, className, ...props },
  ref,
) {
  const brand = useBrand();
  const art = brand[layout];
  const label = alt ?? brand.name;

  if (!art.light) return null;

  // In CSS as well as the attribute: a reset such as Tailwind's `img { height: auto }` overrides the attribute.
  const size = { height: `${height}px` };

  return (
    <span ref={ref} className={cn("nova-logo", `nova-logo--${layout}`, className)} {...props}>
      {surface === "auto" ? (
        <>
          <img className="nova-logo__art nova-logo__art--light" src={art.light} alt={label} height={height} style={size} draggable={false} />
          <img className="nova-logo__art nova-logo__art--dark" src={art.dark} alt={label} height={height} style={size} draggable={false} />
        </>
      ) : (
        <img className="nova-logo__art" src={art[surface]} alt={label} height={height} style={size} draggable={false} />
      )}
    </span>
  );
});
