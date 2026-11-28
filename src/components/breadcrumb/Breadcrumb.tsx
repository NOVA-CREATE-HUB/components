import { CaretLeftIcon, CaretRightIcon, DotsThreeIcon } from "@phosphor-icons/react/ssr";
import {
  cloneElement,
  forwardRef,
  isValidElement,
  type MouseEvent,
} from "react";
import type {
  BreadcrumbBackProps,
  BreadcrumbEllipsisProps,
  BreadcrumbItemProps,
  BreadcrumbLinkProps,
  BreadcrumbListProps,
  BreadcrumbPageProps,
  BreadcrumbProps,
  BreadcrumbSeparatorProps,
} from "../../types/breadcrumb";
import { cn } from "../../utils/cn";
import "./styles/breadcrumb.css";

export const Breadcrumb = /* @__PURE__ */ forwardRef<HTMLElement, BreadcrumbProps>(
  function Breadcrumb(
    {
      classNames,
      className,
      tone = "default",
      children,
      "aria-label": ariaLabel = "Breadcrumb",
      ...props
    },
    ref,
  ) {
    return (
      <nav
        ref={ref}
        className={cn("nova-breadcrumb", tone === "on-photo" && "nova-breadcrumb--on-photo", classNames?.root, className)}
        aria-label={ariaLabel}
        {...props}
      >
        {children}
      </nav>
    );
  },
);

/** Back at the start of the trail: a compact text control and a dot, on the trail's own line. */
export const BreadcrumbBack = /* @__PURE__ */ forwardRef<HTMLButtonElement, BreadcrumbBackProps>(
  function BreadcrumbBack({ label = "Back", classNames, className, ...props }, ref) {
    return (
      <span className={cn("nova-breadcrumb__back", classNames?.root, className)}>
        <button ref={ref} type="button" className={cn("nova-breadcrumb__back-button", classNames?.button)} {...props}>
          <CaretLeftIcon size={14} aria-hidden="true" />
          {label}
        </button>
        <span className="nova-breadcrumb__dot" aria-hidden="true" />
      </span>
    );
  },
);

export const BreadcrumbList = /* @__PURE__ */ forwardRef<HTMLOListElement, BreadcrumbListProps>(
  function BreadcrumbList({ classNames, className, children, ...props }, ref) {
    return (
      <ol
        ref={ref}
        className={cn("nova-breadcrumb__list", classNames?.list, className)}
        {...props}
      >
        {children}
      </ol>
    );
  },
);

export const BreadcrumbItem = /* @__PURE__ */ forwardRef<HTMLLIElement, BreadcrumbItemProps>(
  function BreadcrumbItem({ classNames, className, children, ...props }, ref) {
    return (
      <li
        ref={ref}
        className={cn("nova-breadcrumb__item", classNames?.item, className)}
        {...props}
      >
        {children}
      </li>
    );
  },
);

export const BreadcrumbLink = /* @__PURE__ */ forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(
  function BreadcrumbLink(
    {
      asChild = false,
      classNames,
      className,
      children,
      onClick,
      ...props
    },
    ref,
  ) {
    const linkClassName = cn(
      "nova-breadcrumb__link",
      classNames?.link,
      className,
    );

    if (asChild && isValidElement<{ className?: string; onClick?: (e: MouseEvent<HTMLAnchorElement>) => void }>(children)) {
      const child = children;

      return cloneElement(child, {
        ...props,
        onClick: (e: MouseEvent<HTMLAnchorElement>) => {
          e.preventDefault();
          onClick?.(e);
        },
        className: cn(linkClassName, child.props.className),
      });
    }

    return (
      <a
        ref={ref}
        className={linkClassName}
        onClick={(e) => {
          e.preventDefault();
          onClick?.(e);
        }}
        {...props}
      >
        {children}
      </a>
    );
  },
);

export const BreadcrumbPage = /* @__PURE__ */ forwardRef<HTMLSpanElement, BreadcrumbPageProps>(
  function BreadcrumbPage({ classNames, className, children, ...props }, ref) {
    return (
      <span
        ref={ref}
        className={cn("nova-breadcrumb__page", classNames?.page, className)}
        aria-current="page"
        {...props}
      >
        {children}
      </span>
    );
  },
);

export const BreadcrumbSeparator = /* @__PURE__ */ forwardRef<
  HTMLLIElement,
  BreadcrumbSeparatorProps
>(function BreadcrumbSeparator(
  { classNames, className, children, ...props },
  ref,
) {
  return (
    <li
      ref={ref}
      role="presentation"
      aria-hidden="true"
      className={cn(
        "nova-breadcrumb__separator",
        classNames?.separator,
        className,
      )}
      {...props}
    >
      {children ?? (
        <CaretRightIcon size={14} aria-hidden="true" />
      )}
    </li>
  );
});

export const BreadcrumbEllipsis = /* @__PURE__ */ forwardRef<
  HTMLSpanElement,
  BreadcrumbEllipsisProps
>(function BreadcrumbEllipsis(
  {
    srLabel = "More",
    classNames,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn("nova-breadcrumb__ellipsis", classNames?.ellipsis, className)}
      {...props}
    >
      {children ?? (
        <DotsThreeIcon size={16} aria-hidden="true" />
      )}
      <span
        className={cn("nova-breadcrumb__sr-only", classNames?.srOnly)}
      >
        {srLabel}
      </span>
    </span>
  );
});
