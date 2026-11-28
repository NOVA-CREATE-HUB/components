import { PlusIcon } from "@phosphor-icons/react/ssr";
import {
  Button,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionTitle,
} from "@nova-create-hub/components";

export function SectionHeaderExample() {
  return (
    <SectionHeader>
      <SectionTitle>Users</SectionTitle>
      <SectionDescription>
        Manage who has access to this workspace and what they can do.
      </SectionDescription>
      <SectionActions>
        <Button variant="outline" size="md">
          Export
        </Button>
        <Button variant="primary" size="md">
          <PlusIcon size={14} />
          Add user
        </Button>
      </SectionActions>
    </SectionHeader>
  );
}
