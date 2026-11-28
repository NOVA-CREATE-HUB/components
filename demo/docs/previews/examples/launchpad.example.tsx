import { BriefcaseIcon, BuildingsIcon, CalendarDotsIcon, ChartBarIcon, FolderLockIcon, GraduationCapIcon, MegaphoneIcon, PackageIcon, ScalesIcon, SealCheckIcon, ShieldCheckIcon, TruckIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { Launchpad, LaunchpadIconTile } from "@nova-create-hub/components";

const apps = [
  {
    id: "analytics",
    name: "Analytics",
    icon: (
      <LaunchpadIconTile name="Analytics">
        <ChartBarIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "accreditation",
    name: "Accreditation",
    badge: "Approver",
    icon: (
      <LaunchpadIconTile name="Accreditation">
        <SealCheckIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "facilities",
    name: "Facilities",
    icon: (
      <LaunchpadIconTile name="Facilities">
        <BuildingsIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "compliance",
    name: "Compliance",
    badge: "3 roles",
    icon: (
      <LaunchpadIconTile name="Compliance">
        <ShieldCheckIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "fleet-management",
    name: "Fleet Management",
    icon: (
      <LaunchpadIconTile name="Fleet Management">
        <TruckIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "outreach",
    name: "Outreach",
    icon: (
      <LaunchpadIconTile name="Outreach">
        <MegaphoneIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "scheduling",
    name: "Scheduling",
    icon: (
      <LaunchpadIconTile name="Scheduling">
        <CalendarDotsIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "asset-registry",
    name: "Asset Registry",
    icon: (
      <LaunchpadIconTile name="Asset Registry">
        <PackageIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "hr-suite",
    name: "HR Suite",
    icon: (
      <LaunchpadIconTile name="HR Suite">
        <UsersIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "legal-research",
    name: "Legal Research",
    icon: (
      <LaunchpadIconTile name="Legal Research">
        <ScalesIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "case-management",
    name: "Case Management",
    icon: (
      <LaunchpadIconTile name="Case Management">
        <BriefcaseIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "training-academy",
    name: "Training Academy",
    icon: (
      <LaunchpadIconTile name="Training Academy">
        <GraduationCapIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "document-vault",
    name: "Document Vault",
    icon: (
      <LaunchpadIconTile name="Document Vault">
        <FolderLockIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
];

export function LaunchpadExample() {
  return (
    <Launchpad apps={apps} onAppSelect={(app) => console.log("Selected:", app.name)} />
  );
}
