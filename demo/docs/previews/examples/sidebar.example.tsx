import { BellIcon, FlowArrowIcon, GitBranchIcon, GridFourIcon, MonitorIcon, PlugIcon, ScrollIcon, ShieldIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import {
  Sidebar,
  SidebarBadge,
  SidebarCollapse,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarLink,
  SidebarNav,
  SidebarOverlay,
  SidebarProvider,
  SidebarTrigger,
} from "@nova-create-hub/components";

const mainLinks = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: GridFourIcon,
    badge: undefined,
    description: "Live exam figures for the centres you manage",
  },
  {
    id: "users",
    label: "Users",
    icon: UsersIcon,
    badge: undefined,
    description: "Invite staff and suspend accounts",
  },
  {
    id: "roles",
    label: "Roles & Permissions",
    icon: ShieldIcon,
    badge: undefined,
    description: "Decide what each role can see and approve",
  },
  {
    id: "notifications",
    label: "Notification Templates",
    icon: BellIcon,
    badge: "New",
    description: "Edit the emails and SMS candidates receive",
  },
  {
    id: "workflow",
    label: "Workflow Parameters",
    icon: GitBranchIcon,
    badge: undefined,
    description: "Set approval steps and deadlines",
  },
  {
    id: "integrations",
    label: "Integrations",
    icon: PlugIcon,
    badge: undefined,
    description: "Connect payment and SMS providers",
  },
] as const;

const cbtLinks = [
  { id: "secure-browser", label: "Secure Browser Policy", icon: ScrollIcon, badge: undefined },
  { id: "exam-monitoring", label: "Exam Monitoring Settings", icon: MonitorIcon, badge: undefined },
] as const;

const monitoringLinks = [
  { id: "audit-logs", label: "Audit Logs", icon: ScrollIcon, badge: "12" },
  { id: "system-health", label: "System Health", icon: FlowArrowIcon, badge: undefined },
] as const;

export function SidebarExample() {
  const [active, setActive] = useState<string>("users");

  return (
    <SidebarProvider>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 280px) minmax(0, 1fr)",
          gap: 24,
          alignItems: "start",
          maxWidth: "100%",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <SidebarTrigger>Open menu</SidebarTrigger>
          <SidebarOverlay />
          <Sidebar>
            <SidebarHeader>
              <div className="nova-sidebar__header-brand">
                <span
                  aria-hidden="true"
                  style={{
                    display: "inline-flex",
                    flexShrink: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "var(--nova-primary-light)",
                    color: "var(--nova-primary)",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  NOVA CREATE HUB
                </span>
                <span className="nova-sidebar__header-title">NBES</span>
              </div>
              <SidebarCollapse />
            </SidebarHeader>
            <SidebarContent>
              <SidebarNav aria-label="Main navigation">
                <SidebarGroup>
                  {mainLinks.map(({ id, label, icon: Icon, badge, description }) => (
                    <SidebarItem key={id}>
                      <SidebarLink
                        icon={<Icon size={20} />}
                        description={description}
                        active={active === id}
                        onClick={() => setActive(id)}
                      >
                        {label}
                        {badge ? <SidebarBadge>{badge}</SidebarBadge> : null}
                      </SidebarLink>
                    </SidebarItem>
                  ))}
                </SidebarGroup>
                <SidebarGroup>
                  <SidebarGroupLabel>CBT Engine</SidebarGroupLabel>
                  {cbtLinks.map(({ id, label, icon: Icon }) => (
                    <SidebarItem key={id}>
                      <SidebarLink
                        icon={<Icon size={20} />}
                        active={active === id}
                        onClick={() => setActive(id)}
                      >
                        {label}
                      </SidebarLink>
                    </SidebarItem>
                  ))}
                </SidebarGroup>
                <SidebarGroup collapsible defaultExpanded={false}>
                  <SidebarGroupLabel>Monitoring</SidebarGroupLabel>
                  {monitoringLinks.map(({ id, label, icon: Icon, badge }) => (
                    <SidebarItem key={id}>
                      <SidebarLink
                        icon={<Icon size={20} />}
                        active={active === id}
                        onClick={() => setActive(id)}
                      >
                        {label}
                        {badge ? <SidebarBadge>{badge}</SidebarBadge> : null}
                      </SidebarLink>
                    </SidebarItem>
                  ))}
                </SidebarGroup>
              </SidebarNav>
            </SidebarContent>
          </Sidebar>
        </div>
        <div
          style={{
            minWidth: 0,
            padding: 16,
            border: "1px solid var(--nova-border)",
            borderRadius: "var(--nova-radius-base)",
            background: "var(--nova-bg)",
          }}
        >
          <p style={{ margin: 0, fontSize: 14, color: "var(--nova-text-secondary)" }}>
            Main content area. On desktop, use the collapse control to switch to
            an icon-only rail. On viewports 768px and below, use the menu button
            to open the offcanvas sidebar.
          </p>
        </div>
      </div>
    </SidebarProvider>
  );
}
