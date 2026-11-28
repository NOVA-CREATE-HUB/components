import { Button, EmptyState } from "@nova-create-hub/components";

export function EmptyStateExample() {
  return (
    <EmptyState
      title="No certificates yet"
      description="Add certificates, policies, staff records and other evidence NOVA CREATE HUB needs to assess your application."
      action={
        <Button variant="primary" size="md">
          Add document
        </Button>
      }
    />
  );
}
