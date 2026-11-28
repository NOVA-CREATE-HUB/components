import { ArrowLeftIcon, PrinterIcon } from "@phosphor-icons/react/ssr";
import { forwardRef } from "react";
import type { OfficialDocumentProps } from "../../types/official-document";
import { cn } from "../../utils/cn";
import { Button } from "../button/Button";
import { approvalsToSignatures } from "../approval-chain/approvalSignatures";
import { SignatureGrid } from "../signature/Signature";
import "./styles/official-document.css";

/**
 * A formal record on a white sheet: a centred letterhead, the body, the
 * signing lines and an archive footer, with a toolbar that never prints. Give
 * it the route of its own so the app shell stays out of the PDF.
 */
export const OfficialDocument = /* @__PURE__ */ forwardRef<HTMLDivElement, OfficialDocumentProps>(
  function OfficialDocument(
    {
      issuer,
      subtitle,
      logoSrc,
      logo,
      watermark,
      title,
      children,
      signatures,
      signatureGridProps,
      approvals,
      approvalGridProps,
      footer,
      onBack,
      backLabel = "Back",
      printable = true,
      printLabel = "Print / Save as PDF",
      toolbarActions,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const hasToolbar = onBack !== undefined || printable || toolbarActions !== undefined;

    return (
      <div
        ref={ref}
        className={cn("nova-official-document", classNames?.root, className)}
        {...props}
      >
        {hasToolbar ? (
          <div className={cn("nova-official-document__toolbar", classNames?.toolbar)}>
            {onBack ? (
              <button type="button" className="nova-official-document__back" onClick={onBack}>
                <ArrowLeftIcon aria-hidden="true" />
                {backLabel}
              </button>
            ) : (
              <span />
            )}
            <div className="nova-official-document__toolbar-actions">
              {toolbarActions}
              {printable ? (
                <Button type="button" size="sm" onClick={() => window.print()}>
                  <PrinterIcon aria-hidden="true" />
                  {printLabel}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        <article className={cn("nova-official-document__sheet", classNames?.sheet)}>
          {watermark ? (
            <img
              src={watermark}
              alt=""
              aria-hidden="true"
              className="nova-official-document__watermark"
            />
          ) : null}

          <header className={cn("nova-official-document__letterhead", classNames?.letterhead)}>
            {logo ? (
              <span className={cn("nova-official-document__logo", classNames?.logo)}>{logo}</span>
            ) : logoSrc ? (
              <img
                src={logoSrc}
                alt=""
                className={cn("nova-official-document__logo", classNames?.logo)}
              />
            ) : null}
            <p className={cn("nova-official-document__issuer", classNames?.issuer)}>{issuer}</p>
            {subtitle ? (
              <p className={cn("nova-official-document__subtitle", classNames?.subtitle)}>
                {subtitle}
              </p>
            ) : null}
          </header>

          {title ? (
            <h1 className={cn("nova-official-document__title", classNames?.title)}>{title}</h1>
          ) : null}

          <div className={cn("nova-official-document__body", classNames?.body)}>{children}</div>

          {signatures ? (
            <SignatureGrid
              {...signatureGridProps}
              signatures={signatures}
              className={cn(
                "nova-official-document__signatures",
                classNames?.signatures,
                signatureGridProps?.className,
              )}
            />
          ) : null}

          {approvals && approvals.length > 0 ? (
            <SignatureGrid
              heading="Approvals"
              {...approvalGridProps}
              signatures={approvalsToSignatures(approvals)}
              className={cn(
                "nova-official-document__approvals",
                classNames?.approvals,
                approvalGridProps?.className,
              )}
            />
          ) : null}

          {footer ? (
            <footer className={cn("nova-official-document__footer", classNames?.footer)}>
              {footer}
            </footer>
          ) : null}
        </article>
      </div>
    );
  },
);
