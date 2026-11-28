import {
  AppHeader,
  AppHeaderTitle,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@nova-create-hub/components";

export function AppHeaderPageContextExample() {
  return (
    // rules-allow: no-faux-button a scrolling region has to take focus so keyboard users can scroll it (WCAG 2.1.1)
    <div
      role="region"
      aria-label="Scrolling page preview"
      tabIndex={0}
      style={{
        height: 320,
        overflowY: "auto",
        borderRadius: "var(--nova-radius-2xl)",
        background: "var(--nova-bg)",
      }}
    >
      <AppHeader variant="plain">
        <AppHeaderTitle
          page="Case list"
          breadcrumbs={
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="#">Home</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="#">Cases</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>List</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          }
        >
          AQAIS
        </AppHeaderTitle>
      </AppHeader>
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
        <p style={{ margin: 0 }}>Scroll this panel: the header shrinks immediately,</p>
        <p style={{ margin: 0 }}>and the page title fades in once scrolled deep.</p>
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i} style={{ margin: 0, color: "var(--nova-text-secondary)" }}>
            Filler line {i + 1} to make the panel scrollable.
          </p>
        ))}
      </div>
    </div>
  );
}
