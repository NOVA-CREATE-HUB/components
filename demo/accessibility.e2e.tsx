import { createRoot } from "react-dom/client";
import {
  AppHeader, AppHeaderActions, AppHeaderBranding, AppHeaderAccessibility,
  Badge, Banner, Button, Checkbox, Combobox, Input, ErrorScreen, LoginScreen,
  Radio, RadioGroup, Switch, Tabs, TabsList, TabsTrigger, ThemeProvider,
  TabsContent,
  Dropdown, Field, FieldLabel, FieldControl, FieldDescription, FieldError,
  ProfilePopover, Table, TableContent,
  AppLayout, AppBody, NotificationDock, AppHeaderNotificationItem,
} from "../src/index";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import "./accessibility.e2e.css";

const BADGES = ["neutral", "brand", "success", "fail", "info", "amber"] as const;

const BANNERS = ["success", "danger", "warning", "info"] as const;

const OPTIONS = [{ value: "finance", label: "Finance" }, { value: "governance", label: "Governance" }];

const SORT_OPTIONS = [{ value: "oldest", label: "Oldest first" }, { value: "newest", label: "Newest first" }];

const SAMPLE_USER = { name: "Sample person", email: "person@example.test", role: "Demo user", initials: "SP", avatar: "/__missing-avatar.png" };

// A short name over a longer role, and a role long enough to wrap: both roles must read whole.
const HEADER_USERS = [
  { name: "Ama Owusu", email: "ama@example.test", role: "DTI Administrator", initials: "AO" },
  { name: "Kofi Asare", email: "kofi@example.test", role: "Director of Policy, Planning, Monitoring and Evaluation", initials: "KA" },
];

const RECORDS = [{ id: "r1", title: "Annual report" }, { id: "r2", title: "Board minutes" }];

const RECORD_COLUMNS = [{ id: "title", header: "Title", accessorKey: "title" as const }];

const ROW_ACTIONS = [{ id: "open", label: "Open", onClick: () => {} }, { id: "archive", label: "Archive", onClick: () => {} }];

const BULK_ACTIONS = [{ id: "export", label: "Export", onClick: () => {} }];

const ERROR_VARIANTS =["not-found", "server-error", "forbidden", "maintenance", "offline", "session-expired"] as const;

/** Open-list states the scan drives: a server search loading, answering nothing, answering, and paging; a browser filter matching nothing. */
const COMBOBOX_STATES = ["loading", "empty", "results", "more", "no-match"] as const;

type ComboboxState = (typeof COMBOBOX_STATES)[number];

function ComboboxStateFixture({ state }: { state: ComboboxState }) {
  const [value, setValue] = useState<string | null>(null);
  const serverOptions = state === "results" || state === "more" ? OPTIONS : [];

  return <ThemeProvider>
    <main className="accessibility-fixture">
      <h1>Combobox states</h1>
      {state === "no-match"
        ? <Combobox aria-label="Directorate" options={OPTIONS} value={value} onValueChange={setValue} />
        : <Combobox aria-label="Person" options={serverOptions} value={value} onValueChange={setValue} onSearchChange={() => {}} loading={state === "loading"} hasMore={state === "more"} onLoadMore={() => {}} loadingMore={state === "more"} />}
    </main>
  </ThemeProvider>;
}

/** The stacked layout with a short page and a docked notifications row: the dock must sit at the bottom of the column, and open within it. */
function DockStackedFixture() {
  return <ThemeProvider><MemoryRouter>
    <AppLayout variant="stacked">
      <AppHeader variant="plain"><AppHeaderBranding title="Stacked layout" /></AppHeader>
      <AppBody><div className="accessibility-fixture-page"><h1>Short page</h1><p>One paragraph, far shorter than the window.</p></div></AppBody>
      <NotificationDock label="Notifications" count={2}>
        {Array.from({ length: 30 }, (_, index) => <AppHeaderNotificationItem key={index} title={`Notification ${index + 1}`} text="A message from a system." time="1h ago" unread={index < 2} />)}
      </NotificationDock>
    </AppLayout>
  </MemoryRouter></ThemeProvider>;
}

/**
 * A not-found route inside an app shell: AppBody renders the one main, so the error screen must not add another.
 * The heading keeps focus off on mount so the landmark check's first Tab starts at the top of the page.
 */
function ErrorInAppFixture() {
  return <ThemeProvider><MemoryRouter>
    <AppLayout>
      <AppHeader variant="plain"><AppHeaderBranding title="Staff portal" /></AppHeader>
      <AppBody><ErrorScreen variant="not-found" hideHeader focusOnMount={false} /></AppBody>
    </AppLayout>
  </MemoryRouter></ThemeProvider>;
}

function AccessibilityFixture() {
  const [department, setDepartment] = useState<string | null>(null);
  const [loginRequested, setLoginRequested] = useState(false);
  const [sortOrder, setSortOrder] = useState<string | null>(null);
  const params = new URLSearchParams(window.location.search);
  const errorVariant = ERROR_VARIANTS.find((variant) => variant === params.get("variant"));

  if (params.get("screen") === "error" && errorVariant) return <ThemeProvider><ErrorScreen variant={errorVariant} /></ThemeProvider>;

  const comboboxState = COMBOBOX_STATES.find((state) => state === params.get("state"));

  if (params.get("screen") === "combobox" && comboboxState) return <ComboboxStateFixture state={comboboxState} />;

  if (params.get("screen") === "dock-stacked") return <DockStackedFixture />;

  if (params.get("screen") === "error-in-app") return <ErrorInAppFixture />;

  if (params.get("screen") === "login") return <ThemeProvider><LoginScreen onLogin={() => setLoginRequested(true)} /><output>{loginRequested ? "Sign-in requested" : null}</output></ThemeProvider>;

  return <ThemeProvider>
    <main className="accessibility-fixture">
      <h1>Component accessibility checks</h1>
      <AppHeaderAccessibility />
      <AppHeader variant="primary"><AppHeaderBranding title="Primary header" /><AppHeaderActions><AppHeaderAccessibility label="Primary header accessibility" /></AppHeaderActions></AppHeader>
      {HEADER_USERS.map((user) => <AppHeader key={user.name} variant="plain" data-testid="profile-header"><AppHeaderBranding title="Staff portal" /><AppHeaderActions><ProfilePopover user={user} align="end" /></AppHeaderActions></AppHeader>)}
      <Table paramPrefix="records"><TableContent selectable columns={RECORD_COLUMNS} data={RECORDS} rowKey={(row: { id: string }) => row.id} rowActions={ROW_ACTIONS} bulkActions={BULK_ACTIONS} /></Table>
      <section aria-label="Status badges">{BADGES.map((variant) => <Badge key={variant} variant={variant}>{variant}</Badge>)}</section>
      {BANNERS.map((variant) => <section key={variant} aria-label={`${variant} banners`}>
        <Banner variant={variant} heading={`${variant} outlined`} subtext="Review the details before continuing." />
        <Banner variant={variant} appearance="filled" heading={`${variant} filled`} subtext="Review the details before continuing." />
      </section>)}
      <section aria-label="Controls">
        <Button variant="primary">Continue</Button><Button variant="outline">Cancel</Button><Button variant="success">Approve</Button><Button variant="primary-destructive">Delete</Button>
        <a href="#controls">Read guidance</a>
        <Input aria-label="Record name" placeholder="Record name" />
        <Input aria-label="Invalid record name" invalid />
        <Field invalid={sortOrder === null}>
          <FieldLabel>Sort order</FieldLabel>
          <FieldControl><Dropdown options={SORT_OPTIONS} value={sortOrder} onValueChange={setSortOrder} /></FieldControl>
          <FieldDescription>Sort the sample records.</FieldDescription>
          <FieldError>{sortOrder === null ? "Choose a sort order" : null}</FieldError>
        </Field>
        <ProfilePopover user={SAMPLE_USER} />
        <Combobox aria-label="Directorate" options={OPTIONS} value={department} onValueChange={setDepartment} />
        <Checkbox label="Select record" /><Checkbox defaultChecked label="Selected record" />
        <RadioGroup aria-label="Record type" defaultValue="minutes"><Radio value="minutes" label="Minutes" /><Radio value="report" label="Report" /></RadioGroup>
        <Switch label="Show archived" />
        <Tabs variant="flat-primary" defaultValue="all"><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="active">Active</TabsTrigger></TabsList><TabsContent value="all">All sample records</TabsContent><TabsContent value="active">Active sample records</TabsContent></Tabs>
      </section>
    </main>
  </ThemeProvider>;
}

const root = document.getElementById("root");

if (root) createRoot(root).render(<AccessibilityFixture />);
