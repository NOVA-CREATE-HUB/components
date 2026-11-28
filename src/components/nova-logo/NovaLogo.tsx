import { forwardRef } from "react";
import type { NovaLogoProps } from "../../types/nova-logo";
import { cn } from "../../utils/cn";
import lockupDark from "./assets/lockup-dark.png?no-inline";
import lockupLight from "./assets/lockup-light.png?no-inline";
import lockupPhoto from "./assets/lockup-photo.png?no-inline";
import sealDark from "./assets/seal-dark.png?no-inline";
import sealLight from "./assets/seal-light.png?no-inline";
import sealPhoto from "./assets/seal-photo.png?no-inline";
import "./styles/nova-logo.css";

/**
 * The artwork for each layout and surface, chosen by measured contrast: the
 * navy-edged mark on a light page (13:1 at its outline), the gold-edged mark
 * on a dark one (5.4:1), and the white mark on a photograph, where gold and
 * navy both fall under 3:1.
 */
export const NOVA_LOGO_ART = {
  seal: { light: sealLight, dark: sealDark, photo: sealPhoto },
  lockup: { light: lockupLight, dark: lockupDark, photo: lockupPhoto },
} as const;

/**
 * The NOVA CREATE HUB logo, issued by the library so no app carries its own copy. It
 * picks the variant that reads on its surface and follows the theme unless a
 * surface is named.
 */
export const NovaLogo = /* @__PURE__ */ forwardRef<HTMLSpanElement, NovaLogoProps>(function NovaLogo(
  { layout = "seal", surface = "auto", height = 40, alt = "NOVA CREATE HUB", className, ...props },
  ref,
) {
  const art = NOVA_LOGO_ART[layout];
  // In CSS as well as the attribute: a reset such as Tailwind's `img { height: auto }` overrides the attribute.
  const size = { height: `${height}px` };

  return (
    <span ref={ref} className={cn("nova-logo", `nova-logo--${layout}`, className)} {...props}>
      {surface === "auto" ? (
        <>
          <img className="nova-logo__art nova-logo__art--light" src={art.light} alt={alt} height={height} style={size} draggable={false} />
          <img className="nova-logo__art nova-logo__art--dark" src={art.dark} alt={alt} height={height} style={size} draggable={false} />
        </>
      ) : (
        <img className="nova-logo__art" src={art[surface]} alt={alt} height={height} style={size} draggable={false} />
      )}
    </span>
  );
});
