import { EyeIcon, ScrollIcon, ShieldIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  AppHeader,
  AppHeaderActions,
  AppHeaderBranding,
  AppHeaderNotifications,
  AppSwitcher,
  ProfilePopover,
  RoleSelect,
} from "@nova-create-hub/components";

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

const apps = [
  {
    id: "gov-portal",
    name: "Governance Portal",
    icon: "https://ui-avatars.com/api/?name=Governance+Portal&background=1d4ed8&color=fff&size=96",
    href: "https://portal.example.com",
  },
  {
    id: "finance-hub",
    name: "Finance Hub",
    icon: "https://ui-avatars.com/api/?name=Finance+Hub&background=047857&color=fff&size=96",
  },
];

const notifications = [
  { id: "1", text: "A new member joined the Ghana chapter.", time: "2m ago", unread: true },
  { id: "2", text: "Your monthly report is ready.", time: "1h ago", unread: false },
];

export function AppHeaderPrimaryExample() {
  const [selectedRole, setSelectedRole] = useState("admin");

  return (
    <div
      style={{
        padding: 16,
        borderRadius: "var(--nova-radius-2xl)",
        background: "var(--nova-surface-subtle)",
      }}
    >
      <AppHeader variant="primary">
        <AppHeaderBranding title="NOVA CREATE HUB PORTAL" subtitle="Component Library" />
        <AppHeaderActions>
          <AppSwitcher apps={apps} title="System directory" />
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
            variant="avatar"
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
