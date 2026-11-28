import { Card, CardHeader, CardTitle, DashboardGrid } from "@nova-create-hub/components";

function Panel({ title }: { title: string }) {
  return (
    <Card>
      <CardHeader spacing="none">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
    </Card>
  );
}

// A row whose cards all render nothing, such as permission-gated panels, takes no space.
function Hidden() {
  return null;
}

export function DashboardGridExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%" }}>
      <DashboardGrid layout="wide-narrow">
        <Panel title="Two thirds" />
        <Panel title="One third" />
      </DashboardGrid>
      <DashboardGrid layout="halves">
        <Panel title="Half" />
        <Panel title="Half" />
      </DashboardGrid>
      <DashboardGrid layout="halves">
        <Panel title="The only card fills the row" />
        <Hidden />
      </DashboardGrid>
      <DashboardGrid>
        <Hidden />
      </DashboardGrid>
    </div>
  );
}
