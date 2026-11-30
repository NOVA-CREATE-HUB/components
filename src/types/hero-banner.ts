import type { HTMLAttributes, ReactNode } from "react";

export interface HeroBannerImage {
  src: string;
  alt?: string;
}

export interface HeroBannerClassNames {
  root?: string;
  image?: string;
  content?: string;
  text?: string;
  greeting?: string;
  name?: string;
  date?: string;
}

// `role` is omitted so the HTML attribute cannot be passed either: the banner
// shows a name, not a job title.
export interface HeroBannerProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "role"
> {
  /**
   * Greeting line above the name. Defaults to "Good morning,".
   */
  greeting?: ReactNode;
  /** Person's name — always a prop, never hardcoded. */
  name: ReactNode;
  /**
   * Date shown under the name. Defaults to the current day rendered as
   * e.g. "Sunday, 30 August 2026". Pass a string to override.
   */
  date?: string;
  /**
   * Artwork shown on the right, one picked by variant index. None by default.
   */
  images?: HeroBannerImage[];
  /** Active image index. */
  imageVariant?: number;
  /**
   * Initial image index when uncontrolled. Omit to pick a random image
   * from `images` on each visit.
   */
  defaultImageVariant?: number;
  classNames?: HeroBannerClassNames;
  className?: string;
}
