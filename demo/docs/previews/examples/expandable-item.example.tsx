import { Badge, ExpandableItem } from "@nova-create-hub/components";

function StatusDot({ color }: { color: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span
        aria-hidden
        style={{ width: 6, height: 6, borderRadius: "50%", background: color }}
      />
    </span>
  );
}

export function ExpandableItemExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <ExpandableItem
        title="LEAT/2026/LIC/007"
        trailing={
          <>
            <StatusDot color="var(--nova-warning)" />
            <span style={{ color: "var(--nova-warning)" }}>In progress</span>
          </>
        }
        defaultExpanded
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <span style={{ fontWeight: 500 }}>Sitting 1</span>
          <Badge variant="neutral" size="sm">
            Not filed
          </Badge>
        </div>
        <p style={{ margin: "0 0 8px", fontWeight: 600 }}>Minutes of the sitting</p>
        <p
          style={{
            margin: "0 0 12px",
            padding: 12,
            border: "1px solid var(--nova-border)",
            borderRadius: "var(--nova-radius-base)",
            color: "var(--nova-text-secondary)",
          }}
        >
          Nothing has been written for this sitting yet.
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12,
          }}
        >
          <div>
            <p style={{ margin: "0 0 4px", color: "var(--nova-text-secondary)" }}>
              Members Present
            </p>
            <p style={{ margin: 0 }}>0</p>
          </div>
          <div>
            <p style={{ margin: "0 0 4px", color: "var(--nova-text-secondary)" }}>
              Others Present
            </p>
            <p style={{ margin: 0 }}>0</p>
          </div>
          <div>
            <p style={{ margin: "0 0 4px", color: "var(--nova-text-secondary)" }}>
              Tendered
            </p>
            <p style={{ margin: 0 }}>0</p>
          </div>
        </div>
      </ExpandableItem>
      {/* Chevron on the right, after the trailing slot. */}
      <ExpandableItem title="LEAT/2026/LIC/007" trailing="closed" togglePosition="right">
        <p style={{ margin: 0 }}>This case is closed.</p>
      </ExpandableItem>
    </div>
  );
}
