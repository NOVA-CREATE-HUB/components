import { forwardRef } from "react";
import { z } from "zod";
import type {
  SignatureBlockProps,
  SignatureGridProps,
  SignatureKind,
  SignatureProps,
} from "../../types/signature";
import { cn } from "../../utils/cn";
import { DEFAULT_SIGNATURE_STROKE_WIDTH, signatureBounds, signatureDataSchema, strokeToPath } from "./signatureData";
import "./styles/signature.css";

/**
 * Draws a stored signature: the JSON from `SignaturePad` as crisp SVG cropped
 * to the ink, or an image URL as an `<img>`.
 */
export const Signature = /* @__PURE__ */ forwardRef<HTMLSpanElement, SignatureProps>(
  function Signature(
    {
      value,
      alt,
      height = 64,
      color = "currentColor",
      strokeWidth = DEFAULT_SIGNATURE_STROKE_WIDTH,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const rootClass = cn("nova-signature", classNames?.root, className);

    const imageUrl = z.string().safeParse(value);

    if (imageUrl.success) {
      return (
        <span ref={ref} className={rootClass} {...props}>
          <img src={imageUrl.data} alt={alt} className="nova-signature__image" style={{ height }} />
        </span>
      );
    }

    const drawing = signatureDataSchema.safeParse(value);

    // A drawing that does not parse is named rather than drawn wrong.
    if (!drawing.success) {
      return (
        <span ref={ref} className={rootClass} {...props}>
          {alt}
        </span>
      );
    }

    const box = signatureBounds(drawing.data, strokeWidth * 2);

    return (
      <span ref={ref} className={rootClass} {...props}>
        <svg
          role="img"
          aria-label={alt}
          viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
          preserveAspectRatio="xMinYMax meet"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="nova-signature__svg"
          style={{ height, width: (box.width / box.height) * height }}
        >
          {drawing.data.strokes.map((stroke, index) => (
            // A stroke has no identity beyond its place in the drawing.
            <path key={index} d={strokeToPath(stroke)} />
          ))}
        </svg>
      </span>
    );
  },
);

const DEFAULT_KIND_LABELS: Record<SignatureKind, string> = {
  signature: "Signed",
  countersignature: "Countersigned",
  approval: "Approved",
  stamp: "Stamped",
};

function formatSignedDate(iso: string, locale: string): string | null {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString(locale, { day: "2-digit", month: "long", year: "numeric" });
}

/** First letters of the first and last names: "Ama Serwaa Mensah" is "AM". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";

  return `${first}${last}`.toUpperCase();
}

/**
 * One signature on a page: the mark above a signing line, then the signer's
 * name, role and when they signed. An approver who approved without signing
 * shows their initials as the mark. Unsigned slots say so above the line.
 */
export const SignatureBlock = /* @__PURE__ */ forwardRef<HTMLDivElement, SignatureBlockProps>(
  function SignatureBlock(
    {
      entry,
      kindLabels,
      pendingLabel,
      locale = "en-GB",
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    const labels = { ...DEFAULT_KIND_LABELS, ...kindLabels };
    const date = entry.signedAt ? formatSignedDate(entry.signedAt, locale) : null;
    const initialled = entry.signature === undefined && entry.initialled === true;
    const signed = entry.signature !== undefined || initialled;

    const waiting =
      pendingLabel ?? (entry.kind === "approval" ? "Awaiting approval" : "Not yet signed");

    return (
      <div
        ref={ref}
        className={cn(
          "nova-signature-block",
          !signed && "nova-signature-block--pending",
          classNames?.root,
          className,
        )}
        {...props}
      >
        <div className={cn("nova-signature-block__mark", classNames?.mark)}>
          {entry.signature !== undefined ? (
            <Signature value={entry.signature} alt={`Signature of ${entry.name}`} />
          ) : initialled ? (
            <span
              role="img"
              aria-label={`Initialled by ${entry.name}`}
              className={cn("nova-signature-block__initials", classNames?.initials)}
            >
              {entry.initials ?? initialsOf(entry.name)}
            </span>
          ) : (
            <span className={cn("nova-signature-block__pending", classNames?.pending)}>
              {waiting}
            </span>
          )}
        </div>
        <div className={cn("nova-signature-block__line", classNames?.line)} aria-hidden="true" />
        <p className={cn("nova-signature-block__name", classNames?.name)}>{entry.name}</p>
        <p className={cn("nova-signature-block__role", classNames?.role)}>
          {entry.system ? `${entry.role} · ${entry.system}` : entry.role}
        </p>
        {signed && date ? (
          <p className={cn("nova-signature-block__date", classNames?.date)}>
            {`${labels[entry.kind ?? "signature"]} ${date}`}
          </p>
        ) : null}
      </div>
    );
  },
);

/**
 * Every signature on a record, in a grid of signing lines. Feed it
 * `signaturesFromMetadata.parse(record.metadata)`, plus any slots still
 * waiting to be signed.
 */
export const SignatureGrid = /* @__PURE__ */ forwardRef<HTMLElement, SignatureGridProps>(
  function SignatureGrid(
    {
      signatures,
      heading = "Signatures",
      columns = 2,
      kindLabels,
      pendingLabel,
      locale,
      emptyLabel = "No signatures yet",
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    return (
      <section
        ref={ref}
        className={cn("nova-signature-grid", classNames?.root, className)}
        {...props}
      >
        {heading === null ? null : (
          <p className={cn("nova-signature-grid__heading", classNames?.title)}>{heading}</p>
        )}
        {signatures.length === 0 ? (
          <p className="nova-signature-grid__empty">{emptyLabel}</p>
        ) : (
          <div
            className={cn(
              "nova-signature-grid__grid",
              `nova-signature-grid__grid--${columns}`,
              classNames?.grid,
            )}
          >
            {signatures.map((entry, index) => (
              <SignatureBlock
                key={entry.id ?? `${entry.role}-${entry.name}-${index}`}
                entry={entry}
                kindLabels={kindLabels}
                pendingLabel={pendingLabel}
                locale={locale}
                classNames={classNames?.block}
              />
            ))}
          </div>
        )}
      </section>
    );
  },
);
