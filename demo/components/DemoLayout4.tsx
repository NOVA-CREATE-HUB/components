import { useCallback, useEffect, useMemo, useState, Fragment } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { launchpadApps } from "demo/data/launchpadApps";
import { demoUsers } from "demo/data/demoUsers";
import { demoNotifications } from "demo/data/demoNotifications";
import { useMockQuery } from "demo/hooks/useMockQuery";
import { signOut } from "demo/auth";
import { WHATS_NEW } from "demo/pages/whats-new/labels";
import type { AppHeaderSearchDataGroup } from "@nova-create-hub/components";

import {
  BellIcon,
  BookOpenIcon,
  ChartBarIcon,
  ChatCircleTextIcon,
  EyeIcon,
  FileTextIcon,
  GearIcon,
  QuestionIcon,
  ScrollIcon,
  ShieldIcon,
  SquaresFourIcon,
  UserIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import {
  Sidebar,
  SidebarBrand,
  SidebarCollapse,
  SidebarContent,
  SidebarHeader,
  SidebarNav,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarLink,
  SidebarBadge,
  ProfilePopover,
  RoleSelect,
  AppHeader,
  AppHeaderActions,
  AppHeaderFontSize,
  AppHeaderNotifications,
  AppHeaderNotificationGroup,
  AppHeaderNotificationItem,
  AppHeaderSearch,
  AppHeaderTitle,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Launchpad,
  AppLayout,
  AppSidebar,
  AppBody,
  SidebarProvider,
  BreadcrumbProvider,
  useBreadcrumbContext,
} from "@nova-create-hub/components";

const demoRoles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} weight="duotone" /> },
  {
    id: "reviewer",
    name: "Reviewer",
    icon: <EyeIcon size={16} weight="duotone" />,
  },
  {
    id: "auditor",
    name: "Auditor",
    icon: <ScrollIcon size={16} weight="duotone" />,
  },
];

const demoUser = {
  name: "Kwame Asante",
  role: "Admin",
  initials: "KA",
  email: "kwame@novacreatehub.com",
};

/** Header title fed by whatever page is showing via useBreadcrumbs. */
function LayoutHeaderTitle() {
  const { items } = useBreadcrumbContext();
  const { pathname } = useLocation();

  const page = useMemo(() => {
    if (pathname === "/users") return "Users";
    const userMatch = pathname.match(/^\/profile\/([^/]+)$/);

    if (userMatch) {
      const user = demoUsers.find((u) => u.id === userMatch[1]);

      return user ? user.name : "User details";
    }

    if (pathname === "/showcase") return "Showcase";

    if (pathname === "/whats-new") return WHATS_NEW.title;

    return "Supporting Documents";
  }, [pathname]);

  return (
    <AppHeaderTitle
      page={page}
      breadcrumbs={
        items.length > 0 ? (
          <Breadcrumb>
            <BreadcrumbList>
              {items.map((item, index) => (
                <Fragment key={item.label}>
                  <BreadcrumbItem>
                    {index < items.length - 1 && item.href ? (
                      <BreadcrumbLink asChild>
                        <Link to={item.href}>{item.label}</Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage>{item.label}</BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                  {index < items.length - 1 ? <BreadcrumbSeparator /> : null}
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        ) : undefined
      }
    >
      Component Library
    </AppHeaderTitle>
  );
}

export function DemoLayout4() {
  const location = useLocation();
  const navigate = useNavigate();

  const { data: appsData, loading: appsLoading } = useMockQuery(
    launchpadApps,
    2000,
  );

  const { data: notifData, loading: notifLoading } = useMockQuery(
    demoNotifications,
    1500,
  );

  const { data: userData, loading: profileLoading } = useMockQuery(
    demoUser,
    1300,
  );

  const [selectedRole, setSelectedRole] = useState("admin");
  // Notifications load in pages as the panel is scrolled; the timeout stands
  // in for a request.
  const [notifVisible, setNotifVisible] = useState(8);
  const [notifLoadingMore, setNotifLoadingMore] = useState(false);

  const loadMoreNotifications = useCallback(() => {
    setNotifLoadingMore(true);
    setTimeout(() => {
      setNotifVisible((value) => value + 6);
      setNotifLoadingMore(false);
    }, 700);
  }, []);

  // Search and "mark all as read" act on the mock list; a real app would
  // send the query and the mark-all to its API.
  const [notifQuery, setNotifQuery] = useState("");
  const [notifAllRead, setNotifAllRead] = useState(false);
  const markAllNotificationsRead = useCallback(() => setNotifAllRead(true), []);

  const notifGroups = useMemo(() => {
    const query = notifQuery.trim().toLowerCase();

    const shown = (notifData ?? [])
      .slice(0, notifVisible)
      .filter((n) => !query || `${n.title ?? ""} ${n.text}`.toLowerCase().includes(query));

    const isToday = (time: string) => /min|hour/.test(time);

    return [
      { label: "Today", items: shown.filter((n) => isToday(n.time)) },
      { label: "Earlier", items: shown.filter((n) => !isToday(n.time)) },
    ].filter((group) => group.items.length > 0);
  }, [notifData, notifVisible, notifQuery]);

  const navGroups = useMemo(
    () => [
      {
        label: "Main",
        links: [
          {
            id: "dashboard",
            label: "Dashboard",
            href: "/",
            icon: SquaresFourIcon,
          },
          {
            id: "users",
            label: "Users",
            href: "/users",
            icon: UsersIcon,
          },
          {
            id: "profile",
            label: "Profile",
            href: "/profile/user-1",
            icon: UserIcon,
          },
          {
            id: "showcase",
            label: "Showcase",
            href: "/showcase",
            icon: SquaresFourIcon,
          },
          {
            id: "docs",
            label: "Documentation",
            href: "/docs",
            icon: BookOpenIcon,
            badge: "New",
          },
          {
            id: "whats-new",
            label: WHATS_NEW.title,
            href: "/whats-new",
            icon: ScrollIcon,
          },
        ],
      },
      {
        label: "Insights",
        links: [
          { id: "overview", label: "Overview", href: "#", icon: ChartBarIcon },
          { id: "reports", label: "Reports", href: "#", icon: FileTextIcon },
          { id: "alerts", label: "Alerts", href: "#", icon: BellIcon, badge: "8" },
          { id: "messages", label: "Messages", href: "#", icon: ChatCircleTextIcon },
        ],
      },
    ],
    [],
  );

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(["Main"]),
  );

  useEffect(() => {
    setExpandedGroups((prev) => {
      if (prev.has("Main")) return prev;
      const next = new Set(prev);
      next.add("Main");

      return next;
    });
  }, []);

  const handleGroupToggle = useCallback((label: string, expanded: boolean) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);

      if (expanded) {
        next.add(label);
      } else {
        next.delete(label);
      }

      return next;
    });
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const handleSearch = useCallback((value: string) => setSearchQuery(value), []);

  const searchGroups: AppHeaderSearchDataGroup[] = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return [];

    return [
      {
        heading: "Pages",
        items: navGroups
          .flatMap((group) => group.links)
          .filter((link) => link.label.toLowerCase().includes(query))
          .map((link) => ({
            value: link.id,
            label: link.label,
            onSelect: () => {
              if (link.href !== "#") navigate(link.href);
            },
          })),
      },
    ];
  }, [navGroups, navigate, searchQuery]);

  // Shown under the field before anything is typed.
  const searchSuggestions: AppHeaderSearchDataGroup[] = useMemo(
    () =>
      navGroups.map((group) => ({
        heading: group.label,
        items: group.links.map((link) => ({
          value: `suggest-${link.id}`,
          label: link.label,
          onSelect: () => {
            if (link.href !== "#") navigate(link.href);
          },
        })),
      })),
    [navGroups, navigate],
  );

  return (
    <SidebarProvider>
      <BreadcrumbProvider>
        <AppLayout>
          <AppHeader variant="plain">
            <LayoutHeaderTitle />
            <AppHeaderActions>
              <AppHeaderSearch
                collapsible
                placeholder="Search"
                data={searchGroups}
                suggestions={searchSuggestions}
                onSearch={handleSearch}
                showEmpty
                emptyLabel="No matching pages"
              />
              <AppHeaderFontSize />
              <Launchpad
                apps={appsData ?? []}
                loading={appsLoading}
                onAppSelect={(app) => console.log("Selected:", app.name)}
              />
              <AppHeaderNotifications
                loading={notifLoading}
                hasMore={notifVisible < (notifData?.length ?? 0)}
                loadingMore={notifLoadingMore}
                onLoadMore={loadMoreNotifications}
                onSearch={setNotifQuery}
                onMarkAllRead={markAllNotificationsRead}
                onViewAll={() => navigate("/docs/app-header")}
              >
                {notifGroups.map((group) => (
                  <AppHeaderNotificationGroup key={group.label} label={group.label}>
                    {group.items.map((n) => (
                      <AppHeaderNotificationItem
                        key={n.id}
                        title={n.title}
                        text={n.text}
                        time={n.time}
                        unread={n.unread && !notifAllRead}
                      />
                    ))}
                  </AppHeaderNotificationGroup>
                ))}
              </AppHeaderNotifications>
              <ProfilePopover
                variant="full"
                user={userData ?? demoUser}
                loading={profileLoading}
                loadingLabel="Loading profile..."
                items={[
                  {
                    icon: <UserIcon size={20} weight="duotone" aria-hidden />,
                    label: "My Profile",
                    onClick: () => navigate("/docs"),
                  },
                  {
                    icon: <GearIcon size={20} weight="duotone" aria-hidden />,
                    label: "Account Settings",
                    onClick: () => navigate("/docs"),
                  },
                  {
                    icon: (
                      <QuestionIcon size={20} weight="duotone" aria-hidden />
                    ),
                    label: "Help & Support",
                    onClick: () => navigate("/docs"),
                  },
                ]}
                onSignOut={() => {
                  signOut();
                  navigate("/login", { replace: true });
                }}
              >
                <RoleSelect
                  title="View as"
                  roles={demoRoles}
                  selectedRole={selectedRole}
                  onClickRole={(role) => setSelectedRole(role.id)}
                />
              </ProfilePopover>
            </AppHeaderActions>
          </AppHeader>
          <AppSidebar>
            <Sidebar variant="brand">
              <SidebarHeader>
                <SidebarBrand />
                <SidebarCollapse />
              </SidebarHeader>
              <SidebarContent>
                <SidebarNav>
                  {navGroups.map((group) => (
                    <SidebarGroup
                      key={group.label}
                      collapsible
                      expanded={expandedGroups.has(group.label)}
                      onExpandedChange={(expanded) =>
                        handleGroupToggle(group.label, expanded)
                      }
                    >
                      <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                      {group.links.map((link) => {
                        const Icon = link.icon;
                        const isCurrent = location.pathname === link.href;

                        return (
                          <SidebarLink
                            key={link.id}
                            active={isCurrent}
                            icon={<Icon size={18} weight="duotone" />}
                            onClick={() => {
                              if (link.href !== "#") navigate(link.href);
                            }}
                          >
                            {link.label}
                            {link.badge && (
                              <SidebarBadge>{link.badge}</SidebarBadge>
                            )}
                          </SidebarLink>
                        );
                      })}
                    </SidebarGroup>
                  ))}
                </SidebarNav>
              </SidebarContent>
            </Sidebar>
          </AppSidebar>
          <AppBody>
            <Outlet />
          </AppBody>
        </AppLayout>
      </BreadcrumbProvider>
    </SidebarProvider>
  );
}
