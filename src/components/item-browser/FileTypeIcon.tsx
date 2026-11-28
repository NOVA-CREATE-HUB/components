import { forwardRef } from "react";
import type { FileTypeIconProps } from "../../types/item-browser";
import { cn } from "../../utils/cn";
import { fileKindOf } from "./fileKind";
import "./styles/item-browser.css";

/** A sheet of paper with a coloured tab naming the format, so a row says "PDF" rather than implying it. */
export const FileTypeIcon = /* @__PURE__ */ forwardRef<SVGSVGElement, FileTypeIconProps>(
  function FileTypeIcon({ file, size = 36, className, ...props }, ref) {
    const kind = fileKindOf(file);

    return (
      <svg
        ref={ref}
        viewBox="0 0 32 40"
        width={size}
        height={size}
        role="img"
        aria-label={kind.label}
        className={cn("nova-file-type-icon", className)}
        {...props}
      >
        <path
          d="M4 3.5A2.5 2.5 0 0 1 6.5 1h12.4a2.5 2.5 0 0 1 1.77.73l6.6 6.6A2.5 2.5 0 0 1 28 10.1V36.5a2.5 2.5 0 0 1-2.5 2.5h-19A2.5 2.5 0 0 1 4 36.5z"
          fill="var(--nova-bg)"
          stroke="var(--nova-border)"
          strokeWidth="1.6"
        />
        <path
          d="M19 1.4V7.5a2 2 0 0 0 2 2h6.2"
          fill="none"
          stroke="var(--nova-border)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="0.5" y="18" width="23" height="12" rx="2.5" fill={kind.tint} />
        <text
          x="12"
          y="26.4"
          textAnchor="middle"
          fontSize="8"
          fontWeight="700"
          letterSpacing="0.2"
          fill="#ffffff"
          fontFamily="var(--nova-font-body)"
        >
          {kind.short}
        </text>
      </svg>
    );
  },
);
