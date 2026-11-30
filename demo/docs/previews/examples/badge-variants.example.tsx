import { Badge } from "@nova-create-hub/components";

export function BadgeVariantsExample() {
  return (
    <>
      <Badge variant="neutral">Draft</Badge>
      <Badge variant="brand">In review</Badge>
      <Badge variant="success">Approved</Badge>
      <Badge variant="fail">Rejected</Badge>
      <Badge variant="info">New</Badge>
      <Badge variant="amber">Pending</Badge>
    </>
  );
}
