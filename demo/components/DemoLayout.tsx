import { ArchiveIcon, BellIcon, BookOpenIcon, BuildingsIcon, CaretRightIcon, ChartBarIcon, ChatIcon, CreditCardIcon, DatabaseIcon, EyeIcon, FileTextIcon, GearIcon, GlobeIcon, GraduationCapIcon, GridNineIcon, KeyIcon, QuestionIcon, ScrollIcon, ShieldIcon, SquaresFourIcon, TerminalIcon, UserIcon, UsersIcon, WebhooksLogoIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import type { AppHeaderSearchDataGroup } from "@nova-create-hub/components";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@nova-create-hub/components";
import { demoApps } from "demo/data/demoApps";
import { demoNotifications } from "demo/data/demoNotifications";
import { useMockQuery } from "demo/hooks/useMockQuery";
import {
  buildPageItems,
  buildMemberItems,
  buildDocItems,
} from "demo/data/demoSearch";
import { VersionSwitcher } from "./VersionSwitcher";
import {
  Sidebar,
  SidebarContent,
  SidebarCollapse,
  SidebarFooter,
  SidebarHeader,
  SidebarNav,
  SidebarTrigger,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarLink,
  SidebarBadge,
  SidebarBrand,
  ProfilePopover,
  RoleSelect,
  AppHeader,
  AppHeaderActions,
  AppHeaderSearch,
  AppHeaderFontSize,
  AppHeaderNotifications,
  AppHeaderNotificationItem,
  AppSwitcher,
  AppLayout,
  AppSidebar,
  AppBody,
  SidebarProvider,
  BreadcrumbProvider,
  useBreadcrumbs,
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalBody,
  ModalFooter,
  Badge,
  Button,
  Input,
  Checkbox,
  ProgressBar,
  Tooltip,
  Avatar,
  Tabs,
  TabsList,
  TabsTrigger,
  RadioGroup,
  Radio,
  OtpInput,
  Card,
  DateSelector,
  Dropdown,
  UploadField,
  CountrySelector,
} from "@nova-create-hub/components";

/** Sets breadcrumbs based on current route */
function BreadcrumbSetter() {
  const location = useLocation();

  useBreadcrumbs(
    location.pathname !== "/"
      ? [
          { label: "Home", href: "/" },
          {
            label:
              location.pathname === "/members"
                ? "Members"
                : location.pathname.startsWith("/docs")
                  ? "Documentation"
                  : "Page",
          },
        ]
      : [],
  );

  return null;
}

const demoRoles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} /> },
  {
    id: "reviewer",
    name: "Reviewer",
    icon: <EyeIcon size={16} />,
  },
  {
    id: "auditor",
    name: "Auditor",
    icon: <ScrollIcon size={16} />,
  },
];

const demoUser = {
  name: "Kwame Asante",
  role: "Admin",
  initials: "KA",
  email: "kwame@novacreatehub.com",
};

export function DemoLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const { data: appsData, loading: appsLoading } = useMockQuery(demoApps, 2000);

  const { data: notifData, loading: notifLoading } = useMockQuery(
    demoNotifications,
    1500,
  );

  const { data: userData, loading: profileLoading } = useMockQuery(
    demoUser,
    1300,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [componentsModal, setComponentsModal] = useState(false);

  const [selectedComponent, setSelectedComponent] = useState<string | null>(
    null,
  );

  const [previewDropdownValue, setPreviewDropdownValue] = useState<
    string | null
  >(null);

  const [selectedRole, setSelectedRole] = useState("admin");

  const handleSearch = useCallback(
    (value: string) => setSearchQuery(value),
    [],
  );

  // Segmented search: each group has its own loading state.
  const pagesQuery = useMemo(() => buildPageItems(searchQuery), [searchQuery]);

  const membersQuery = useMemo(
    () => buildMemberItems(searchQuery),
    [searchQuery],
  );

  const docsQuery = useMemo(() => buildDocItems(searchQuery), [searchQuery]);

  const { data: pageResults, loading: pagesLoading } = useMockQuery(
    pagesQuery,
    2000,
    `${searchQuery}-pages`,
  );

  const { data: memberResults, loading: membersLoading } = useMockQuery(
    membersQuery,
    2000,
    `${searchQuery}-members`,
  );

  const { data: docsResults, loading: docsLoading } = useMockQuery(
    docsQuery,
    300,
    `${searchQuery}-docs`,
  );

  const searchGroups: AppHeaderSearchDataGroup[] = useMemo(() => {
    if (!searchQuery.trim()) return [];

    return [
      {
        heading: "Pages",
        items: pageResults ?? [],
        loading: pagesLoading,
        loadingLabel: "Searching pages...",
      },
      {
        heading: "Members",
        items: memberResults ?? [],
        loading: membersLoading,
        loadingLabel: "Searching members...",
      },
      {
        heading: "Documentation",
        items: (docsResults ?? []).map((doc) => ({
          ...doc,
          onSelect: () => {
            navigate(`/docs/${doc.value}`);
            setSearchQuery("");
          },
        })),
        loading: docsLoading,
        loadingLabel: "Searching documentation...",
      },
    ];
  }, [
    searchQuery,
    pageResults,
    pagesLoading,
    memberResults,
    membersLoading,
    docsResults,
    docsLoading,
    navigate,
  ]);

  const initialExpandedGroup = useMemo(() => {
    const match = [
      "Main",
      "Assessment",
      "Management",
      "Analytics",
      "Developer",
      "Other",
    ].find((label) =>
      (
        ({
          Main: ["/", "/members", "/docs"],
        })
      )[label]?.some((p) => location.pathname.startsWith(p)),
    );

    return match ?? "Main";
  }, [location.pathname]);

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set([initialExpandedGroup]),
  );

  useEffect(() => {
    setExpandedGroups((prev) => {
      if (prev.has(initialExpandedGroup)) return prev;
      const next = new Set(prev);
      next.add(initialExpandedGroup);

      return next;
    });
  }, [initialExpandedGroup]);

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

  const navGroups = [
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
          id: "members",
          label: "Members",
          href: "/members",
          icon: UsersIcon,
        },
        {
          id: "docs",
          label: "Documentation",
          href: "/docs",
          icon: BookOpenIcon,
          badge: "New",
        },
        {
          id: "candidates",
          label: "Candidates",
          href: "#",
          icon: GraduationCapIcon,
        },
        {
          id: "institutions",
          label: "Institutions",
          href: "#",
          icon: BuildingsIcon,
        },
      ],
    },
    {
      label: "Assessment",
      links: [
        {
          id: "item-bank",
          label: "Item Bank",
          href: "#",
          icon: BookOpenIcon,
        },
        {
          id: "moderation",
          label: "Moderation",
          href: "#",
          icon: ShieldIcon,
        },
        {
          id: "results",
          label: "Results",
          href: "#",
          icon: FileTextIcon,
        },
        {
          id: "certificates",
          label: "Certificates",
          href: "#",
          icon: ScrollIcon,
        },
      ],
    },
    {
      label: "Management",
      links: [
        { id: "roles", label: "Roles & Access", href: "#", icon: KeyIcon },
        { id: "permissions", label: "Permissions", href: "#", icon: ShieldIcon },
        { id: "audit", label: "Audit Trail", href: "#", icon: DatabaseIcon },
        {
          id: "billing",
          label: "Billing",
          href: "#",
          icon: CreditCardIcon,
        },
        { id: "archives", label: "Archives", href: "#", icon: ArchiveIcon },
      ],
    },
    {
      label: "Analytics",
      links: [
        { id: "overview", label: "Overview", href: "#", icon: ChartBarIcon },
        {
          id: "reports",
          label: "Reports",
          href: "#",
          icon: FileTextIcon,
        },
        { id: "alerts", label: "Alerts", href: "#", icon: BellIcon, badge: "8" },
        {
          id: "messages",
          label: "Messages",
          href: "#",
          icon: ChatIcon,
        },
      ],
    },
    {
      label: "Developer",
      links: [
        { id: "api-keys", label: "API Keys", href: "#", icon: TerminalIcon },
        { id: "webhooks", label: "Webhooks", href: "#", icon: WebhooksLogoIcon },
        { id: "logs", label: "System Logs", href: "#", icon: DatabaseIcon },
      ],
    },
    {
      label: "Other",
      links: [
        { id: "help", label: "Help Center", href: "#", icon: QuestionIcon },
        {
          id: "regions",
          label: "Regions",
          href: "#",
          icon: GlobeIcon,
        },
      ],
    },
  ];

  const { loading: navLoading } = useMockQuery(navGroups, 900);

  return (
    <SidebarProvider>
      <BreadcrumbProvider>
        <AppLayout variant="panel" version="1.22">
          <AppHeader>
            <AppHeaderSearch
              data={searchGroups}
              onSearch={handleSearch}
              showEmpty
              placeholder="Search pages and members..."
            />
            <AppHeaderActions>
              <VersionSwitcher active="v1_22" />
              <button
                type="button"
                className="nova-app-header__notif-btn"
                aria-label="Documentation"
                onClick={() => navigate("/docs")}
              >
                <BookOpenIcon size={18} aria-hidden />
              </button>
              <AppSwitcher
                apps={appsData ?? []}
                loading={appsLoading}
                title="System directory"
                maxItems={9}
                onAppSelect={(app) => console.log("Selected:", app.name)}
              />
              <AppHeaderFontSize />
              <AppHeaderNotifications loading={notifLoading}>
                {notifData?.map((n: (typeof notifData)[number]) => (
                  <AppHeaderNotificationItem
                    key={n.id}
                    text={n.text}
                    time={n.time}
                    unread={n.unread}
                  />
                ))}
              </AppHeaderNotifications>
              <ProfilePopover
                user={userData ?? demoUser}
                loading={profileLoading}
                loadingLabel="Loading profile..."
                items={[
                  {
                    icon: <UserIcon size={20} aria-hidden />,
                    label: "My Profile",
                    onClick: () => navigate("/docs"),
                  },
                  {
                    icon: <GearIcon size={20} aria-hidden />,
                    label: "Account Settings",
                    onClick: () => navigate("/docs"),
                  },
                  {
                    icon: (
                      <QuestionIcon size={20} aria-hidden />
                    ),
                    label: "Help & Support",
                    onClick: () => navigate("/docs"),
                  },
                ]}
                onSignOut={() => navigate("/")}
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
            <Sidebar>
              <SidebarHeader>
                <SidebarBrand>
                  <img
                    src="/nova-logo-legacy.png"
                    alt=""
                    width={28}
                    height={28}
                    className="demo-home__sidebar-logo"
                  />
                  <span className="demo-home__sidebar-title">NOVA</span>
                </SidebarBrand>
                <SidebarTrigger>Menu</SidebarTrigger>
                <SidebarCollapse />
              </SidebarHeader>
              <SidebarContent>
                <SidebarNav>
                  {navLoading ? (
                    <SidebarGroup>
                      {Array.from({ length: 6 }).map((_, i) => (
                        <SidebarLink key={i} loading icon={<span />}>
                          Loading
                        </SidebarLink>
                      ))}
                    </SidebarGroup>
                  ) : (
                    navGroups.map((group) => (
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
                              icon={<Icon size={18} />}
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
                    ))
                  )}
                </SidebarNav>
                <button
                  type="button"
                  className="demo-home__sidebar-footer-btn"
                  onClick={() => setComponentsModal(true)}
                >
                  <GridNineIcon size={18} />
                  <span>More Components</span>
                  <CaretRightIcon
                    size={16}
                    className="demo-home__sidebar-footer-chevron"
                  />
                </button>
              </SidebarContent>
              <SidebarFooter>
                <ProfilePopover
                  fullName={(userData ?? demoUser).name}
                  email={(userData ?? demoUser).email}
                  loading={profileLoading}
                  loadingLabel="Loading profile..."
                  items={[
                    {
                      icon: <UserIcon size={20} aria-hidden />,
                      label: "My Profile",
                      onClick: () => navigate("/docs"),
                    },
                    {
                      icon: (
                        <GearIcon size={20} aria-hidden />
                      ),
                      label: "Account Settings",
                      onClick: () => navigate("/docs"),
                    },
                    {
                      icon: (
                        <QuestionIcon size={20} aria-hidden />
                      ),
                      label: "Help & Support",
                      onClick: () => navigate("/docs"),
                    },
                  ]}
                  onSignOut={() => navigate("/")}
                >
                  <RoleSelect
                    title="View as"
                    roles={demoRoles}
                    selectedRole={selectedRole}
                    onClickRole={(role) => setSelectedRole(role.id)}
                  />
                </ProfilePopover>
              </SidebarFooter>
            </Sidebar>
          </AppSidebar>
          <BreadcrumbSetter />
          <AppBody>
            <Outlet />
          </AppBody>
        </AppLayout>
      </BreadcrumbProvider>
      <Modal open={componentsModal} onOpenChange={setComponentsModal}>
        <ModalContent showCloseButton size="max">
          <ModalHeader>
            <ModalTitle>Components</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <div className="demo-components-grid">
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/badge"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/badge")}
              >
                <span className="demo-components-grid__preview">
                  <Badge variant="success">Active</Badge>
                </span>
                <span className="demo-components-grid__name">Badge</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/button"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/button")}
              >
                <span className="demo-components-grid__preview">
                  <Button variant="primary" size="sm">
                    Button
                  </Button>
                </span>
                <span className="demo-components-grid__name">Button</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/input"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/input")}
              >
                <span className="demo-components-grid__preview">
                  <Input placeholder="Type here..." style={{ width: "100%" }} />
                </span>
                <span className="demo-components-grid__name">Input</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/checkbox"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/checkbox")}
              >
                <span className="demo-components-grid__preview">
                  <Checkbox />
                </span>
                <span className="demo-components-grid__name">Checkbox</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/textarea"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/textarea")}
              >
                <span className="demo-components-grid__preview">
                  <Input placeholder="Textarea..." style={{ width: "100%" }} />
                </span>
                <span className="demo-components-grid__name">Textarea</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/otp-input"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/otp-input")}
              >
                <span className="demo-components-grid__preview">
                  <OtpInput length={3} />
                </span>
                <span className="demo-components-grid__name">OtpInput</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/progress-bar"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/progress-bar")}
              >
                <span className="demo-components-grid__preview">
                  <ProgressBar value={60} />
                </span>
                <span className="demo-components-grid__name">ProgressBar</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/tooltip"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/tooltip")}
              >
                <span className="demo-components-grid__preview">
                  <Tooltip content="Hello">
                    <Button variant="secondary" size="sm">
                      Hover
                    </Button>
                  </Tooltip>
                </span>
                <span className="demo-components-grid__name">Tooltip</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/avatar"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/avatar")}
              >
                <span className="demo-components-grid__preview">
                  <Avatar name="Jane Doe" size="md" />
                </span>
                <span className="demo-components-grid__name">Avatar</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/tabs"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/tabs")}
              >
                <span className="demo-components-grid__preview">
                  <Tabs defaultValue="a">
                    <TabsList>
                      <TabsTrigger value="a">Tab A</TabsTrigger>
                      <TabsTrigger value="b">Tab B</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </span>
                <span className="demo-components-grid__name">Tabs</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/radio-group"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/radio-group")}
              >
                <span className="demo-components-grid__preview">
                  <RadioGroup defaultValue="a">
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 13,
                      }}
                    >
                      <Radio value="a" /> Option
                    </label>
                  </RadioGroup>
                </span>
                <span className="demo-components-grid__name">RadioGroup</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/breadcrumb"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/breadcrumb")}
              >
                <span className="demo-components-grid__preview">
                  <Breadcrumb>
                    <BreadcrumbList>
                      <BreadcrumbItem>
                        <BreadcrumbLink>Home</BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        <BreadcrumbPage>Page</BreadcrumbPage>
                      </BreadcrumbItem>
                    </BreadcrumbList>
                  </Breadcrumb>
                </span>
                <span className="demo-components-grid__name">Breadcrumb</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/card"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/card")}
              >
                <span className="demo-components-grid__preview">
                  <Card style={{ padding: 10, fontSize: 12 }}>
                    Card content
                  </Card>
                </span>
                <span className="demo-components-grid__name">Card</span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/country-selector"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/country-selector")}
              >
                <span className="demo-components-grid__preview">
                  <CountrySelector style={{ width: "100%" }} />
                </span>
                <span className="demo-components-grid__name">
                  CountrySelector
                </span>
              </button>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/date-selector"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/date-selector")}
              >
                <span className="demo-components-grid__preview">
                  <DateSelector />
                </span>
                <span className="demo-components-grid__name">DateSelector</span>
              </button>
              <div
                className={[
                  "demo-components-grid__card",
                  selectedComponent === "/docs/dropdown"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="demo-components-grid__preview">
                  <Dropdown
                    aria-label="Example dropdown"
                    value={previewDropdownValue}
                    onValueChange={setPreviewDropdownValue}
                    options={[
                      { value: "a", label: "Option A" },
                      { value: "b", label: "Option B" },
                    ]}
                    placeholder="Select..."
                  />
                </span>
                <span
                  className="demo-components-grid__name"
                  onClick={() => setSelectedComponent("/docs/dropdown")}
                >
                  Dropdown
                </span>
              </div>
              <button
                type="button"
                className={[
                  "demo-components-grid__card",
                  "demo-components-grid__card--full",
                  selectedComponent === "/docs/upload-field"
                    ? "demo-components-grid__card--selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedComponent("/docs/upload-field")}
              >
                <span className="demo-components-grid__preview">
                  <UploadField
                    aria-label="Attach files"
                    multiple
                    accept=".xlsx,.csv"
                    style={{ width: "100%" }}
                  />
                </span>
                <span className="demo-components-grid__name">UploadField</span>
              </button>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setComponentsModal(false);
                setSelectedComponent(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={!selectedComponent}
              onClick={() => {
                setComponentsModal(false);
                navigate(selectedComponent!);
                setSelectedComponent(null);
              }}
            >
              Go to Docs
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </SidebarProvider>
  );
}
