import { BellIcon, BookOpenIcon, CaretRightIcon, FileTextIcon, GearIcon, QuestionIcon, ShieldIcon, SquaresFourIcon, UserIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  AppLayout,
  AppHeader,
  AppHeaderActions,
  AppHeaderBranding,
  AppHeaderNotifications,
  AppSwitcher,
  AppSidebar,
  AppBody,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarNav,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarLink,
  SidebarBadge,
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
  { id: "admin", name: "Admin" },
  { id: "reviewer", name: "Reviewer" },
  { id: "auditor", name: "Auditor" },
];

const apps = [
  {
    id: "gov-portal",
    name: "Governance Portal",
    icon: "https://ui-avatars.com/api/?name=Governance+Portal&background=1d4ed8&color=fff&size=96",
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

const navGroups = [
  {
    label: "Main",
    links: [
      { id: "dashboard", label: "Dashboard", icon: SquaresFourIcon },
      { id: "members", label: "Members", icon: UsersIcon },
      { id: "docs", label: "Documentation", icon: BookOpenIcon, badge: "New" },
    ],
  },
  {
    label: "Analytics",
    links: [
      { id: "reports", label: "Reports", icon: FileTextIcon },
      { id: "alerts", label: "Alerts", icon: BellIcon, badge: "8" },
      { id: "permissions", label: "Permissions", icon: ShieldIcon },
    ],
  },
];

export function AppLayoutStackedExample() {
  const [active, setActive] = useState("members");
  const [selectedRole, setSelectedRole] = useState("admin");

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(["Main"]),
  );

  const toggleGroup = (label: string, expanded: boolean) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);

      if (expanded) next.add(label);
      else next.delete(label);

      return next;
    });
  };

  return (
    <div style={{ height: 480, borderRadius: "var(--nova-radius-2xl)", overflow: "hidden" }}>
      {/* Dashboard shell: variant="stacked" AppLayout + variant="plain" AppHeader/Sidebar */}
      <AppLayout variant="stacked">
        <AppHeader variant="plain">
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
        <AppSidebar>
          <Sidebar variant="plain">
            <SidebarContent>
              <SidebarNav>
                {navGroups.map((group) => (
                  <SidebarGroup
                    key={group.label}
                    collapsible
                    expanded={expandedGroups.has(group.label)}
                    onExpandedChange={(expanded) => toggleGroup(group.label, expanded)}
                  >
                    <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                    {group.links.map((link) => (
                      <SidebarLink
                        key={link.id}
                        active={active === link.id}
                        icon={<link.icon size={18} />}
                        onClick={() => setActive(link.id)}
                      >
                        {link.label}
                        {link.badge && <SidebarBadge>{link.badge}</SidebarBadge>}
                      </SidebarLink>
                    ))}
                  </SidebarGroup>
                ))}
              </SidebarNav>
              <button type="button" className="nova-sidebar__link" style={{ width: "100%" }}>
                <CaretRightIcon size={16} />
                <span className="nova-sidebar__link-label">Back to main dashboard</span>
              </button>
            </SidebarContent>
            <SidebarFooter>
              <ProfilePopover
                fullName={user.name}
                email={user.email}
                items={[
                  {
                    icon: <UserIcon size={20} aria-hidden />,
                    label: "My Profile",
                  },
                  {
                    icon: <GearIcon size={20} aria-hidden />,
                    label: "Account Settings",
                  },
                  {
                    icon: <QuestionIcon size={20} aria-hidden />,
                    label: "Help & Support",
                  },
                ]}
                onSignOut={() => console.log("Sign out")}
              >
                <RoleSelect
                  title="View as"
                  roles={roles}
                  selectedRole={selectedRole}
                  onClickRole={(role) => setSelectedRole(role.id)}
                />
              </ProfilePopover>
            </SidebarFooter>
          </Sidebar>
        </AppSidebar>
        <AppBody>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
              color: "var(--nova-text-muted)",
              fontSize: 14,
            }}
          >
            Page content — full-width plain header on top, plain sidebar and
            content side by side below
          </div>
        </AppBody>
      </AppLayout>
    </div>
  );
}
