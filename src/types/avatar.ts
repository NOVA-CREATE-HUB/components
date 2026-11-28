import type { HTMLAttributes } from "react";

export type AvatarSize = "xs" | "sm" | "md" | "lg";

export interface AvatarClassNames {
  root?: string;
  image?: string;
  initials?: string;
}

export interface AvatarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * The person's name: the initials come from it and it is the avatar's
   * accessible name. A missing name (`user?.name` before it loads) shows the
   * person icon.
   */
  name: string | null | undefined;
  /** Image URL. When provided and loads successfully, image is shown. */
  src?: string;
  /** Preset size or arbitrary pixel value (e.g. 48). */
  size?: AvatarSize | number;
  /** CSS background override for the initials fallback (e.g. `var(--nova-primary)`). Defaults to a flat avatar fill. */
  background?: string;
  /**
   * Name of a CSS custom property (e.g. `--nova-profile-avatar-bg`) that can
   * override the background when set by a consumer. Falls back to the
   * flat avatar fill when the property is unset. Ignored if `background`
   * is also provided.
   */
  backgroundVar?: string;
  classNames?: AvatarClassNames;
  className?: string;
}
