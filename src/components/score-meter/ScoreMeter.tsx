import { useId, useMemo } from "react";
import type { ScoreMeterProps } from "../../types/score-meter";
import { cn } from "../../utils/cn";
import "./styles/score-meter.css";

const STATUS_RAMP = [
  "var(--nova-success)",
  "var(--nova-warning)",
  "var(--nova-error)",
] as const;

/** Low bands read success, middle bands warning, the highest band error. */
function statusRamp(rank: number, count: number): string {
  if (count <= 1) return STATUS_RAMP[2];

  const step = Math.round(((rank - 1) / (count - 1)) * (STATUS_RAMP.length - 1));

  return STATUS_RAMP[Math.min(STATUS_RAMP.length - 1, Math.max(0, step))];
}

/** Where a value sits along the track, as a fraction of the whole. */
function fraction(value: number, max: number): number {
  if (max <= 0) return 0;

  return Math.min(1, Math.max(0, value / max));
}

/** A score read as a position on a banded scale, with the band named in text. */
export function ScoreMeter({
  score,
  max,
  label,
  bands,
  bandColour = statusRamp,
  invalid = false,
  className,
}: ScoreMeterProps) {
  const ordered = useMemo(() => [...(bands ?? [])].sort((a, b) => a.rank - b.rank), [bands]);
  const count = ordered.length;
  const labelId = useId();
  const band = ordered.find((entry) => score <= entry.threshold) ?? ordered[count - 1] ?? null;

  // Each integer score owns one slot, so a band covering 5..9 of 25 spans five slots.
  const regions = useMemo(
    () =>
      ordered.map((entry, index) => {
        const low = index > 0 ? ordered[index - 1].threshold + 1 : 1;

        return {
          rank: entry.rank,
          left: fraction(low - 1, max),
          width: fraction(entry.threshold - low + 1, max),
          colour: bandColour(entry.rank, count),
        };
      }),
    [ordered, max, bandColour, count],
  );

  const fillColour = invalid
    ? "var(--nova-error)"
    : band
      ? bandColour(band.rank, count)
      : "var(--nova-text-muted)";

  const reading = band ? `${score} of ${max} · ${band.label}` : `${score} of ${max}`;

  return (
    <div className={cn("nova-score-meter", invalid && "nova-score-meter--invalid", className)}>
      <div className="nova-score-meter__head">
        <span id={labelId} className="nova-score-meter__label">{label}</span>
        <span className="nova-score-meter__reading">{reading}</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={1}
        aria-valuemax={max}
        aria-valuenow={score}
        aria-valuetext={`${label}: ${reading}`}
        aria-invalid={invalid || undefined}
        className={cn("nova-score-meter__track", count > 0 && "nova-score-meter__track--banded")}
      >
        {regions.map((region) => (
          <span
            key={region.rank}
            aria-hidden
            className="nova-score-meter__band"
            style={{
              // 2px off each side leaves a 4px gap between neighbouring segments.
              left: `calc(${region.left * 100}% + 2px)`,
              width: `calc(${region.width * 100}% - 4px)`,
              backgroundColor: region.colour,
            }}
          />
        ))}
        <span
          aria-hidden
          className="nova-score-meter__fill"
          style={{ width: `${fraction(score, max) * 100}%`, backgroundColor: fillColour }}
        />
      </div>
    </div>
  );
}
