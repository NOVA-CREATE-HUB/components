import { ClipboardTextIcon, FilePlusIcon, ShieldWarningIcon } from "@phosphor-icons/react/ssr";
import { Banner, ChartCard, DashboardPage } from "@nova-create-hub/components";

// Sample figures and placeholder chart bodies for the example.
const METRICS = [
  { key: "approvals", label: "Pending approvals", value: 3 },
  { key: "risks", label: "Open risks", value: 12 },
  { key: "obligations", label: "Non-compliant obligations", value: 2 },
  { key: "dsar", label: "Open DSAR cases", value: 5 },
];

const QUICK = [
  { id: "risk", label: "Raise a risk", icon: <ShieldWarningIcon size={20} /> },
  { id: "policy", label: "New policy", icon: <FilePlusIcon size={20} /> },
  { id: "approvals", label: "My approvals", icon: <ClipboardTextIcon size={20} /> },
];

function Placeholder({ text }: { text: string }) {
  return <div style={{ flex: 1, minHeight: 160, display: "grid", placeItems: "center" }}>{text}</div>;
}

export function DashboardPageExample() {
  return (
    <div style={{ width: "100%" }}>
      <DashboardPage
        title="Home"
        description="Work for the current role"
        notice={<Banner variant="warning" heading="Risk criteria are not configured" />}
        metrics={METRICS}
        quickActions={QUICK}
        rows={[
          {
            key: "charts",
            layout: "wide-narrow",
            cards: [
              <ChartCard key="matrix" title="Open risks by severity"><Placeholder text="Chart" /></ChartCard>,
              <ChartCard key="worklist" title="Pending approvals"><Placeholder text="Worklist" /></ChartCard>,
            ],
          },
        ]}
      />
    </div>
  );
}
