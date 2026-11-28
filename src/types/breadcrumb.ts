import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  HTMLAttributes,
  LiHTMLAttributes,
  OlHTMLAttributes,
  ReactNode,
} from "react";

export interface BreadcrumbClassNames {
  root?: string;
}

/** The surface the trail sits on. `on-photo` reads light over a dark photograph, in either theme. */
export type BreadcrumbTone = "default" | "on-photo";

export interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
  classNames?: BreadcrumbClassNames;
  className?: string;
  /** The surface the trail sits on. Default `default`. */
  tone?: BreadcrumbTone;
  children: ReactNode;
}

export interface BreadcrumbBackClassNames {
  root?: string;
  button?: string;
}

/** A compact Back control at the start of the trail, followed by a dot. Place it inside `Breadcrumb`, before `BreadcrumbList`. */
export interface BreadcrumbBackProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type"> {
  /** The control's text. Default "Back". */
  label?: string;
  classNames?: BreadcrumbBackClassNames;
  className?: string;
}

export interface BreadcrumbListClassNames {
  list?: string;
}

export interface BreadcrumbListProps extends OlHTMLAttributes<HTMLOListElement> {
  classNames?: BreadcrumbListClassNames;
  className?: string;
  children: ReactNode;
}

export interface BreadcrumbItemClassNames {
  item?: string;
}

export interface BreadcrumbItemProps extends LiHTMLAttributes<HTMLLIElement> {
  classNames?: BreadcrumbItemClassNames;
  className?: string;
  children: ReactNode;
}

export interface BreadcrumbLinkClassNames {
  link?: string;
}

export interface BreadcrumbLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  asChild?: boolean;
  classNames?: BreadcrumbLinkClassNames;
  className?: string;
  children: ReactNode;
}

export interface BreadcrumbPageClassNames {
  page?: string;
}

export interface BreadcrumbPageProps extends HTMLAttributes<HTMLSpanElement> {
  classNames?: BreadcrumbPageClassNames;
  className?: string;
  children: ReactNode;
}

export interface BreadcrumbSeparatorClassNames {
  separator?: string;
}

export interface BreadcrumbSeparatorProps
  extends LiHTMLAttributes<HTMLLIElement> {
  classNames?: BreadcrumbSeparatorClassNames;
  className?: string;
  children?: ReactNode;
}

export interface BreadcrumbEllipsisClassNames {
  ellipsis?: string;
  srOnly?: string;
}

export interface BreadcrumbEllipsisProps extends HTMLAttributes<HTMLSpanElement> {
  srLabel?: string;
  classNames?: BreadcrumbEllipsisClassNames;
  className?: string;
  children?: ReactNode;
}
