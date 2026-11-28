import { GridFourIcon, ShieldIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarItem,
  SidebarLink,
  SidebarNav,
  SidebarProvider,
} from "@nova-create-hub/components";

const links = [
  { id: "dashboard", label: "Dashboard", icon: GridFourIcon },
  { id: "users", label: "Users", icon: UsersIcon },
  { id: "roles", label: "Roles & Permissions", icon: ShieldIcon },
] as const;

export function SidebarPlainExample() {
  const [active, setActive] = useState<string>("users");

  return (
    <SidebarProvider>
      <div
        style={{
          display: "flex",
          height: 280,
          borderRadius: "var(--nova-radius-base)",
          overflow: "hidden",
          background: "var(--nova-bg)",
        }}
      >
        <Sidebar variant="plain">
          <SidebarContent>
            <SidebarNav>
              <SidebarGroup>
                <SidebarGroupLabel>Navigation</SidebarGroupLabel>
                {links.map(({ id, label, icon: Icon }) => (
                  <SidebarItem key={id}>
                    <SidebarLink
                      icon={<Icon size={18} />}
                      active={active === id}
                      onClick={() => setActive(id)}
                    >
                      {label}
                    </SidebarLink>
                  </SidebarItem>
                ))}
              </SidebarGroup>
            </SidebarNav>
          </SidebarContent>
        </Sidebar>
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--nova-text-muted)",
            fontSize: 14,
            padding: 16,
            textAlign: "center",
          }}
        >
          Page content — plain sidebar has a transparent background and a
          right border instead of the card panel surface
        </div>
      </div>
    </SidebarProvider>
  );
}
