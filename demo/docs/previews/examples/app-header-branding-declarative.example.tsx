import { AppHeader, AppHeaderBranding, Badge } from "@nova-create-hub/components";

export function AppHeaderBrandingDeclarativeExample() {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: "var(--nova-radius-2xl)",
        background: "var(--nova-surface-subtle)",
      }}
    >
      <AppHeader variant="plain">
        <AppHeaderBranding
          logo={
            <img
              src="/nova-logo.png"
              alt=""
              width={28}
              height={28}
              className="demo-home__sidebar-logo"
            />
          }
        >
          <span className="nova-app-header__branding-text">
            <span className="nova-app-header__branding-title">NOVA CREATE HUB PORTAL</span>
            <Badge variant="neutral">Beta</Badge>
          </span>
        </AppHeaderBranding>
      </AppHeader>
    </div>
  );
}
