import { GaugeIcon, HouseIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  Sidebar,
  SidebarBrand,
  SidebarCollapse,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarLink,
  SidebarNav,
  SidebarProvider,
} from "@nova-create-hub/components";

const links = [
  { id: "dashboard", label: "Dashboard", icon: GaugeIcon },
  { id: "journey", label: "Accreditation Journey", icon: GaugeIcon },
  { id: "home", label: "Home", icon: HouseIcon },
] as const;

export function SidebarBrandExample() {
  const [active, setActive] = useState<string>("journey");

  return (
    <SidebarProvider>
      <div
        style={{
          display: "flex",
          height: 360,
          borderRadius: "var(--nova-radius-base)",
          overflow: "hidden",
          background: "var(--nova-bg)",
        }}
      >
        <Sidebar variant="brand">
          <SidebarHeader>
            <SidebarBrand
              logo={
                <img src="/nova-logo-vertical.png" alt="NOVA CREATE HUB" />
              }
            />
            <SidebarCollapse />
          </SidebarHeader>
          <SidebarContent>
            <SidebarNav>
              <SidebarGroup collapsible>
                <SidebarGroupLabel>Overview</SidebarGroupLabel>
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
          Page content: the 2.4 brand rail with the mosaic image, image-only
          header, and white active item
        </div>
      </div>
    </SidebarProvider>
  );
}
