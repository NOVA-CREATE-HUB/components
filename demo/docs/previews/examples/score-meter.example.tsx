import { ScoreMeter } from "@nova-create-hub/components";

const BANDS = [
  { rank: 1, label: "Low", threshold: 4 },
  { rank: 2, label: "Medium", threshold: 9 },
  { rank: 3, label: "High", threshold: 16 },
  { rank: 4, label: "Critical", threshold: 25 },
];

export function ScoreMeterExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 420 }}>
      <ScoreMeter label="Inherent exposure" score={16} max={25} bands={BANDS} />
      <ScoreMeter label="Residual exposure" score={6} max={25} bands={BANDS} />
      <ScoreMeter label="Unbanded score" score={9} max={25} />
    </div>
  );
}
