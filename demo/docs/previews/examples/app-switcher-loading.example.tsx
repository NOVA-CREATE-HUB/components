import { AppSwitcher } from "@nova-create-hub/components";

export function AppSwitcherLoadingExample() {
  return (
    <AppSwitcher
      apps={[]}
      loading
      loadingLabel="Loading systems..."
      title="System directory"
    />
  );
}
