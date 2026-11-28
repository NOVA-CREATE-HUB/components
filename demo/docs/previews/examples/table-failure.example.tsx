import { useState } from "react";
import { Button, Table, TableContent, TableHeader, TablePagination, TableSearch } from "@nova-create-hub/components";

export function TableFailureExample() {
  const [failed, setFailed] = useState(true);

  return <>
    <Button onClick={() => setFailed(true)}>Simulate failure</Button>
    <Table paramPrefix="failedPeople" error={failed ? {
      title: "People could not be loaded",
      description: "Try loading this register again.",
      onRetry: () => setFailed(false),
    } : null}>
      <TableHeader><TableSearch placeholder="Search people" /></TableHeader>
      <TableContent columns={[{ id: "name", header: "Name", accessorKey: "name" }]} data={[{ name: "Ama Mensah" }]} />
      <TablePagination totalPages={1} totalItems={1} />
    </Table>
  </>;
}
