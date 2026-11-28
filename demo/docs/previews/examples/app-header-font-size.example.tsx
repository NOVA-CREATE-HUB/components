import {
  AppHeader,
  AppHeaderActions,
  AppHeaderBranding,
  AppHeaderFontSize,
  AppHeaderNotifications,
} from "@nova-create-hub/components";

export function AppHeaderFontSizeExample() {
  return (
    <AppHeader variant="plain">
      <AppHeaderBranding title="NOVA CREATE HUB Portal" subtitle="Component Library" />
      <AppHeaderActions>
        <AppHeaderFontSize />
        <AppHeaderNotifications />
      </AppHeaderActions>
    </AppHeader>
  );
}
