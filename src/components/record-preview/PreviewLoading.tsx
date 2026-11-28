import type { RecordPreviewKind } from "../../types/record-preview";
import { RECORD_PREVIEW as COPY } from "./labels";

const DETAILS: Record<RecordPreviewKind, readonly string[]> = {
  pdf: ["M44 68h32", "M44 80h26", "M44 92h32", "M44 104h18"],
  word: ["M44 68h32", "M44 80h24", "M44 92h32", "M44 104h28"],
  text: ["m50 72-8 8 8 8", "m70 72 8 8-8 8", "m64 68-8 24"],
  sheet: ["M42 66h36v40H42Z", "M42 78h36", "M42 92h36", "M54 66v40", "M66 66v40"],
  image: ["M42 66h36v40H42Z", "m42 100 12-16 10 12 8-8 6 8", "M64 76h.01"],
  video: ["M42 66h36v40H42Z", "m56 76 12 10-12 10Z", "M42 74h5m-5 24h5m26-24h5m-5 24h5"],
  audio: ["M44 82v8", "M52 72v28", "M60 66v40", "M68 74v24", "M76 80v12"],
  unsupported: ["M48 84h24", "M60 72v24"],
};

export function PreviewLoading({
  kind = "unsupported",
  label = COPY.loading,
}: {
  kind?: RecordPreviewKind;
  label?: string;
}) {
  return (
    <div className="nova-record-preview__loading" role="status" data-kind={kind}>
      <svg viewBox="0 0 120 144" fill="none" aria-hidden="true">
        <ellipse className="nova-record-preview__loading-shadow" cx="60" cy="132" rx="30" ry="4" />
        <g className="nova-record-preview__loading-file">
          <path className="nova-record-preview__loading-paper" d="M34 18h38l18 18v80a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6Z" />
          <path className="nova-record-preview__loading-fold" d="M72 18v18h18" />
          <text className="nova-record-preview__loading-type" x="60" y="55">{COPY.loadingTypes[kind]}</text>
          <g className="nova-record-preview__loading-details">
            {DETAILS[kind].map((path) => <path key={path} d={path} pathLength="1" />)}
          </g>
        </g>
      </svg>
      <span>{label}</span>
    </div>
  );
}
