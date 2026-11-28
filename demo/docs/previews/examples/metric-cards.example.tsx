import { MetricCard, MetricCards } from "@nova-create-hub/components";

const CARDS = [
  { label: "Total Cases", value: "63" },
  { label: "Pending Your Review", value: "1" },
  { label: "Pending Chairperson Review", value: "0" },
  { label: "Sealed Or Later", value: "0" },
  { label: "Not Decided Yet", value: "47" },
];

export function MetricCardsExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, width: "100%" }}>
      {/* Five cards, at most four a row: the fifth keeps one column's width on the second row. */}
      <MetricCards columns={4}>
        {CARDS.map((card) => (
          <MetricCard key={card.label} variant="soft" label={card.label} value={card.value} />
        ))}
      </MetricCards>
      {/* Three cards under a ceiling of four: they share the full row. */}
      <MetricCards variant="transparent" columns={4}>
        {CARDS.slice(0, 3).map((card) => (
          <MetricCard key={card.label} variant="soft" label={card.label} value={card.value} />
        ))}
      </MetricCards>
    </div>
  );
}
