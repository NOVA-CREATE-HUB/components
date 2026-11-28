import { BankIcon, EyeIcon, ScrollIcon, ShieldIcon, WalletIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  AppHeader,
  AppHeaderActions,
  AppHeaderNotifications,
  AppHeaderSearch,
  Launchpad,
  LaunchpadIconTile,
  ProfilePopover,
  RoleSelect,
} from "@nova-create-hub/components";
import type { LaunchpadApp } from "@nova-create-hub/components";

const user = {
  name: "Kwame Asante",
  role: "Admin",
  initials: "KA",
  email: "kwame@novacreatehub.com",
};

const roles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} /> },
  { id: "reviewer", name: "Reviewer", icon: <EyeIcon size={16} /> },
  { id: "auditor", name: "Auditor", icon: <ScrollIcon size={16} /> },
];

const apps: LaunchpadApp[] = [
  {
    id: "gov-portal",
    name: "Governance Portal",
    icon: (
      <LaunchpadIconTile name="Governance Portal">
        <BankIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
  {
    id: "finance-hub",
    name: "Finance Hub",
    icon: (
      <LaunchpadIconTile name="Finance Hub">
        <WalletIcon size={26} />
      </LaunchpadIconTile>
    ),
  },
];

const notifications = [
  { id: "1", text: "A new member joined the Ghana chapter.", time: "2m ago", unread: true },
  { id: "2", text: "Your monthly report is ready.", time: "1h ago", unread: false },
];

export function AppHeaderPlainExample() {
  const [selectedRole, setSelectedRole] = useState("admin");

  return (
    <div
      style={{
        borderRadius: "var(--nova-radius-2xl)",
        overflow: "hidden",
        background: "var(--nova-bg)",
      }}
    >
      <AppHeader variant="plain">
        <AppHeaderSearch placeholder="Search" />
        <AppHeaderActions>
          <Launchpad apps={apps} />
          <AppHeaderNotifications>
            {notifications.map((n) => (
              <div key={n.id} className="nova-notif-popover__item">
                {n.unread && <div className="nova-notif-popover__dot" />}
                <div className="nova-notif-popover__body">
                  <div className="nova-notif-popover__body-text">{n.text}</div>
                  <div className="nova-notif-popover__body-time">{n.time}</div>
                </div>
              </div>
            ))}
          </AppHeaderNotifications>
          <ProfilePopover
            variant="full"
            user={user}
            onSignOut={() => console.log("Sign out")}
          >
            <RoleSelect
              title="View as"
              roles={roles}
              selectedRole={selectedRole}
              onClickRole={(role) => setSelectedRole(role.id)}
            />
          </ProfilePopover>
        </AppHeaderActions>
      </AppHeader>
    </div>
  );
}
