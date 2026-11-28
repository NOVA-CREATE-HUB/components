import type { HTMLAttributes, ReactNode } from "react";

export interface PageBannerClassNames {
  root?: string;
  icon?: string;
  content?: string;
  title?: string;
  description?: string;
  action?: string;
}

export interface PageBannerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** The one-line statement. */
  title: ReactNode;
  /** Supporting sentence under the title. */
  description?: ReactNode;
  /** Icon shown in a round chip on the left. */
  icon?: ReactNode;
  /** Right side: a link, a button, or any node. */
  action?: ReactNode;
  classNames?: PageBannerClassNames;
  className?: string;
}
