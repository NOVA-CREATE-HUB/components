import lockupDark from "./assets/lockup-dark.png?no-inline";
import lockupLight from "./assets/lockup-light.png?no-inline";
import lockupPhoto from "./assets/lockup-photo.png?no-inline";
import sealDark from "./assets/seal-dark.png?no-inline";
import sealLight from "./assets/seal-light.png?no-inline";
import sealPhoto from "./assets/seal-photo.png?no-inline";

/**
 * The NOVA CREATE HUB artwork for each layout and surface, the default brand.
 * The orange ring reads on every surface, so the seal is one image; the
 * lockup's wordmark is dark on a light page and white on a dark page or a
 * photograph.
 */
export const NOVA_LOGO_ART = {
  seal: { light: sealLight, dark: sealDark, photo: sealPhoto },
  lockup: { light: lockupLight, dark: lockupDark, photo: lockupPhoto },
} as const;
