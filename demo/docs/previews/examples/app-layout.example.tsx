import { EyeIcon, GearIcon, ScrollIcon, ShieldIcon, SquaresFourIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  AppLayout,
  AppHeader,
  AppHeaderActions,
  AppHeaderSearch,
  ProfilePopover,
  AppSidebar,
  AppBody,
  Sidebar,
  SidebarContent,
  SidebarNav,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarLink,
  RoleSelect,
} from "@nova-create-hub/components";
import type { AppHeaderSearchDataGroup } from "@nova-create-hub/components";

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

const links = [
  { id: "dashboard", label: "Dashboard", icon: SquaresFourIcon, active: true },
  { id: "members", label: "Members", icon: UsersIcon },
  { id: "settings", label: "Settings", icon: GearIcon },
];

export function AppLayoutExample() {
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState("admin");

  const searchGroups: AppHeaderSearchDataGroup[] = search
    ? [
        {
          heading: "Members",
          items: [
            {
              value: "kwame-asante",
              label: "Kwame Asante",
              onSelect: () => console.log("Selected member:", "Kwame Asante"),
            },
            {
              value: "abena-mensah",
              label: "Abena Mensah",
              onSelect: () => console.log("Selected member:", "Abena Mensah"),
            },
          ],
        },
        {
          heading: "Projects",
          items: [
            {
              value: "nova-platform",
              label: "NOVA CREATE HUB Platform",
              onSelect: () => console.log("Selected project:", "NOVA CREATE HUB Platform"),
            },
          ],
        },
      ]
    : [];

  return (
    <div style={{ height: 400, borderRadius: "var(--nova-radius-2xl)", overflow: "hidden" }}>
      <AppLayout>
        <AppHeader>
          <AppHeaderSearch
            data={searchGroups}
            onSearch={setSearch}
            showEmpty
            placeholder="Search members, projects…"
          />
          <AppHeaderActions>
            <ProfilePopover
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
          <Sidebar>
            <SidebarContent>
              <SidebarNav>
                <SidebarGroup>
                  <SidebarGroupLabel>Navigation</SidebarGroupLabel>
                  {links.map((link) => (
                    <SidebarLink key={link.id} icon={<link.icon size={18} />}>
                      {link.label}
                    </SidebarLink>
                  ))}
                </SidebarGroup>
              </SidebarNav>
            </SidebarContent>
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
            Page content — auto-positioned header, sidebar, and body
          </div>
        </AppBody>
      </AppLayout>
    </div>
  );
}
