import { useState } from "react";
import { Button, MetricCards } from "@nova-create-hub/components";
import type { MetricCardsItem } from "@nova-create-hub/components";

// Sample figures for the example; the overdue count shows a read that failed.
const ITEMS: MetricCardsItem[] = [
  { key: "open", label: "Open risks", value: 42, href: "/docs/metric-card" },
  { key: "critical", label: "Critical", value: 6, href: "/docs/metric-card" },
  { key: "due", label: "Reviews due", value: 11 },
  { key: "overdue", label: "Overdue actions", value: null },
];

export function MetricCardsItemsExample() {
  const [loading, setLoading] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%" }}>
      <div>
        <Button variant="outline" size="sm" onClick={() => setLoading((on) => !on)}>
          {loading ? "Show figures" : "Show loading"}
        </Button>
      </div>
      <MetricCards items={ITEMS} loading={loading} placeholderCount={4} />
    </div>
  );
}
