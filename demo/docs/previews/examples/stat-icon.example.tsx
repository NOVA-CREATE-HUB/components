import { BellRingingIcon, ShieldCheckIcon, ShieldWarningIcon } from "@phosphor-icons/react/ssr";
import { MetricCard, MetricCards, StatIcon } from "@nova-create-hub/components";

// Sample figures.
export function StatIconExample() {
  return (
    <MetricCards variant="transparent" style={{ width: "100%" }}>
      <MetricCard variant="soft" label="Critical risks" value={6} description="Above appetite" descriptionAdornment={<StatIcon icon={ShieldWarningIcon} tone="error" />} />
      <MetricCard variant="soft" label="Escalations" value={3} description="Awaiting decision" descriptionAdornment={<StatIcon icon={BellRingingIcon} tone="warning" />} />
      <MetricCard variant="soft" label="Controls effective" value="92%" description="Last review" descriptionAdornment={<StatIcon icon={ShieldCheckIcon} tone="success" />} />
    </MetricCards>
  );
}
