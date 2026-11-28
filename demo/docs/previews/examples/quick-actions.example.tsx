import { ChartBarIcon, ClockCounterClockwiseIcon, DownloadSimpleIcon, FileTextIcon, ShieldIcon, UserPlusIcon } from "@phosphor-icons/react/ssr";
import { useMemo, useState } from "react";
import { QuickActions } from "@nova-create-hub/components";

const allActions = [
  { id: "add", label: "Add Member", icon: <UserPlusIcon size={18} />, description: "Create a new member account" },
  { id: "export", label: "Export Data", icon: <DownloadSimpleIcon size={18} />, description: "Download member records" },
  { id: "reports", label: "View Reports", icon: <ChartBarIcon size={18} />, description: "Access analytics and reports" },
  { id: "roles", label: "Manage Roles", icon: <ShieldIcon size={18} />, description: "Configure role permissions" },
  { id: "audit", label: "Audit Log", icon: <ClockCounterClockwiseIcon size={18} />, description: "Review system audit trail" },
  { id: "docs", label: "Documents", icon: <FileTextIcon size={18} />, description: "Browse and manage documents" },
];

export function QuickActionsExample() {
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

  const visibleActions = useMemo(
    () => allActions.filter((a) => !hiddenIds.has(a.id)),
    [hiddenIds],
  );

  return (
    <div style={{ width: "100%", maxWidth: 640 }}>
      <QuickActions
        actions={visibleActions}
        customizable
        hiddenIds={hiddenIds}
        onToggleVisibility={(id) => {
          setHiddenIds((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
              next.delete(id);
            } else {
              next.add(id);
            }

            return next;
          });
        }}
      />
    </div>
  );
}
