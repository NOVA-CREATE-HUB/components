import type { ReactElement, ReactNode } from "react";

export interface TableDetailCellClassNames {
  root?: string;
  visual?: string;
  content?: string;
  title?: string;
  reference?: string;
  meta?: string;
}

export interface TableDetailCellProps {
  title: string;
  /** Required visual identity, also used if imageSrc fails. */
  icon: ReactElement;
  /** An optional decorative image alongside the title. */
  imageSrc?: string;
  /** Secondary detail, such as an email address or human-readable reference. */
  reference?: string;
  meta?: ReactNode;
  className?: string;
  classNames?: TableDetailCellClassNames;
}
