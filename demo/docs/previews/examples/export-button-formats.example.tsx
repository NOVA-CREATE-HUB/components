import { ExportButton } from "@nova-create-hub/components";
import type { ExportColumn } from "@nova-create-hub/components";

interface Member {
  name: string;
  email: string;
}

const members: Member[] = [
  { name: "Kwame Asante", email: "kwame.asante@novacreatehub.com" },
  { name: "Abena Mensah", email: "abena.mensah@novacreatehub.com" },
];

const columns: ExportColumn<Member>[] = [
  { header: "Name", accessor: (row) => row.name },
  { header: "Email", accessor: (row) => row.email },
];

export function ExportButtonFormatsExample() {
  return (
    <ExportButton
      data={members}
      columns={columns}
      title="Members"
      formats={["csv"]}
      label="Export CSV"
      variant="secondary"
    />
  );
}
