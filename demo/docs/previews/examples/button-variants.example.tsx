import { Button } from "@nova-create-hub/components";

export function ButtonVariantsExample() {
  return (
    <>
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button loading loadingLabel="Saving">
        Loading
      </Button>
      <Button disabled>Disabled</Button>
    </>
  );
}
