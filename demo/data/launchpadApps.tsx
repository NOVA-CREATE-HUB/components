import {
  BankIcon,
  BooksIcon,
  BriefcaseIcon,
  BuildingsIcon,
  ChartBarIcon,
  ExamIcon,
  FolderLockIcon,
  GraduationCapIcon,
  HeadsetIcon,
  MegaphoneIcon,
  NewspaperIcon,
  RobotIcon,
  ScalesIcon,
  SealCheckIcon,
  ShieldCheckIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { LaunchpadIconTile } from "@nova-create-hub/components";
import type { LaunchpadApp, LaunchpadDirectorate } from "@nova-create-hub/components";

/** Sample directorates. An app supplies the directorate of each system from its own data. */
const DIRECTORATES = {
  aqai: { id: "AQAI", name: "Accreditation, QA & Inspectorate", shortName: "AQAI" },
  ccp: { id: "CCP", name: "Corporate Communications & Partnerships", shortName: "CCP" },
  cdt: { id: "CDT", name: "Curriculum Development & Testing", shortName: "CDT" },
  dti: { id: "DTI", name: "Digital Transformation & Innovation", shortName: "DTI" },
  lrks: { id: "LRKS", name: "Learning, Resources & Knowledge Services", shortName: "LRKS" },
  ptc: { id: "PTC", name: "People, Talent & Culture", shortName: "PTC" },
  rmf: { id: "RMF", name: "Resource Mobilisation & Finance", shortName: "RMF" },
  sfl: { id: "SFL", name: "Safety, Facilities & Logistics", shortName: "SFL" },
} satisfies Record<string, LaunchpadDirectorate>;

function app(id: string, name: string, glyph: ReactNode, directorate?: LaunchpadDirectorate, count?: number): LaunchpadApp {
  return {
    id,
    name,
    icon: <LaunchpadIconTile name={name}>{glyph}</LaunchpadIconTile>,
    directorate,
    count,
  };
}

/**
 * Shared sample directory used by every Launchpad across the demo, so it's
 * consistent (and easy to find/update in one place) app-wide. Directorates
 * and counts are sample data.
 */
export const launchpadApps: LaunchpadApp[] = [
  app("gov-portal", "Governance Portal", <BankIcon size={26} />, DIRECTORATES.ccp, 3),
  app("finance-hub", "Finance Hub", <WalletIcon size={26} />, DIRECTORATES.rmf, 12),
  app("hr-suite", "HR Suite", <UsersIcon size={26} />, DIRECTORATES.ptc),
  app("legal-research", "Legal Research", <ScalesIcon size={26} />, DIRECTORATES.lrks),
  app("case-management", "Case Management", <BriefcaseIcon size={26} />, DIRECTORATES.aqai, 128),
  app("training-academy", "Training Academy", <GraduationCapIcon size={26} />, DIRECTORATES.cdt),
  app("compliance-center", "Compliance Center", <ShieldCheckIcon size={26} />, DIRECTORATES.aqai),
  app("document-vault", "Document Vault", <FolderLockIcon size={26} />, DIRECTORATES.lrks, 1),
  app("analytics-suite", "Analytics Suite", <ChartBarIcon size={26} />, DIRECTORATES.dti),
  app("ai-suite", "AI Suite", <RobotIcon size={26} />, DIRECTORATES.dti),
  app("accreditation", "Accreditation", <SealCheckIcon size={26} />, DIRECTORATES.aqai),
  app("item-bank", "Item Bank", <ExamIcon size={26} />, DIRECTORATES.cdt, 7),
  app("library", "Library", <BooksIcon size={26} />, DIRECTORATES.lrks),
  app("service-desk", "Service Desk", <HeadsetIcon size={26} />, DIRECTORATES.dti, 4),
  app("facilities", "Facilities", <BuildingsIcon size={26} />, DIRECTORATES.sfl),
  app("fleet", "Fleet Management", <TruckIcon size={26} />, DIRECTORATES.sfl),
  app("outreach", "Outreach", <MegaphoneIcon size={26} />, DIRECTORATES.ccp),
  app("intranet", "Intranet", <NewspaperIcon size={26} />),
];
