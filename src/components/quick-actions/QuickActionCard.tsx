import { useId, type ReactNode } from "react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import { getRouterAdapter } from "../../adapters/registry";
import type { QuickActionCardProps } from "../../types/quick-actions";
import { QUICK_ACTION_LABELS } from "./labels";
import { cn } from "../../utils/cn";
import "./styles/quick-actions.css";

/** The router's Link, so a tile navigates in-app instead of reloading the page. Only mounted with an `href`. */
function QuickActionLink({
  to,
  className,
  onClick,
  children,
}: {
  to: string;
  className: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const { Link } = getRouterAdapter();

  return (
    <Link to={to} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

/** One tile: an icon over a label, on a soft grey card. A link when `href` is set. */
export function QuickActionCard({
  icon,
  label,
  description,
  href,
  external = false,
  disabledReason,
  onClick,
  disabled = false,
  classNames,
  className,
}: QuickActionCardProps) {
  const reasonId = useId();
  const reason = disabledReason?.trim();
  const unavailable = disabled || Boolean(reason);

  const content = (
    <>
      <span className={cn("nova-quick-card__icon", classNames?.icon)} aria-hidden="true">
        {icon}
      </span>
      <span className={cn("nova-quick-card__label", classNames?.label)}>{label}</span>
      {external && href && !unavailable ? <>
        <ArrowSquareOutIcon size={16} aria-hidden />
        <span className="nova-quick-card__sr-only">{QUICK_ACTION_LABELS.opensInNewTab}</span>
      </> : null}
      {description ? (
        <span className={cn("nova-quick-card__description", classNames?.description)}>{description}</span>
      ) : null}
    </>
  );

  const rootClass = cn("nova-quick-card", unavailable && "nova-quick-card--disabled", classNames?.root, className);

  if (href && !unavailable && external) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={rootClass} onClick={onClick}>{content}</a>;
  }

  if (href && !unavailable) {
    return (
      <QuickActionLink className={rootClass} to={href} onClick={onClick}>
        {content}
      </QuickActionLink>
    );
  }

  if (reason && unavailable) {
    return <div className={cn(rootClass, "nova-quick-card--with-reason")}>
      <button type="button" className="nova-quick-card__trigger" aria-disabled="true" aria-describedby={reasonId} onClick={event => { event.preventDefault(); event.stopPropagation(); }}>
        {content}
      </button>
      <span id={reasonId} className="nova-quick-card__description">{reason}</span>
    </div>;
  }

  return (
    <button type="button" className={rootClass} disabled={unavailable} onClick={unavailable ? undefined : onClick}>
      {content}
    </button>
  );
}
