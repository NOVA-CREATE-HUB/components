import { BankIcon } from "@phosphor-icons/react/ssr";
import { PageBanner } from "@nova-create-hub/components";

export function PageBannerExample() {
  return (
    <PageBanner
      icon={<BankIcon />}
      title="Appointments are made outside LEATS"
      description="Members are appointed elsewhere. The Governance portal sets them up and LEATS records who sits. To seat or release a member, use the Governance portal."
    />
  );
}
