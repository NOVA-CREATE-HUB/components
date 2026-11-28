import type { HTMLAttributes } from "react";

export interface LogoIntroClassNames {
  root?: string;
  seal?: string;
  label?: string;
}

/** The seal draws its own content, so it takes no children. */
export interface LogoIntroProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * Width and height of the seal, in pixels.
   * @default 120
   */
  size?: number;
  /**
   * What is loading. Read to assistive technology, and shown under the seal
   * when `showLabel` is set.
   * @default "Loading"
   */
  label?: string;
  /** Shows the label under the seal. */
  showLabel?: boolean;
  /** Draws the seal complete, without the construction or the orbit. */
  noAnimate?: boolean;
  classNames?: LogoIntroClassNames;
  className?: string;
}
