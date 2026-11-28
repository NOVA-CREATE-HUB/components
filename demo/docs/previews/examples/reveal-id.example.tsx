import { RevealId } from "@nova-create-hub/components";

export function RevealIdExample() {
  return (
    <dl style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "12px 16px", alignItems: "center", margin: 0 }}>
      <dt>Event</dt>
      <dd style={{ margin: 0 }}>
        <RevealId label="event ID" value="8e396ac1-16c5-4520-9b6c-4035f919fdda" />
      </dd>
      <dt>Record</dt>
      <dd style={{ margin: 0 }}>
        <RevealId label="record ID" value="e10c2fd8-1198-452f-8585-14088d61f36a" defaultRevealed />
      </dd>
      <dt>Chain</dt>
      <dd style={{ margin: 0 }}>
        <RevealId label="chain hash" value="5ab961b29b6925c1ecd5d1bfc11fbbde389afbd5c2954cdaf021a1eda0739c44" />
      </dd>
    </dl>
  );
}
