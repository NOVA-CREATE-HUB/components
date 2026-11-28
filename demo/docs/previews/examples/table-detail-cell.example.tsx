import { Avatar, TableDetailCell } from "@nova-create-hub/components";

export function TableDetailCellExample() {
  return (
    <TableDetailCell
      title="Abena Mensah"
      reference="abena@example.com"
      meta="Finance"
      icon={<Avatar name="Abena Mensah" size="md" />}
    />
  );
}
