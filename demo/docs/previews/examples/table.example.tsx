import { EyeIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useState } from "react";
import { useTableState } from "@nova-create-hub/components";
import type { TableColumn, TableRowAction } from "@nova-create-hub/components";
import {
  Table,
  TableHeader,
  TableSearch,
  TableFilter,
  TableContent,
  TableBulkActions,
  TableFooter,
  TablePagination,
  Dropdown,
  Badge,
} from "@nova-create-hub/components";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
}

const initialUsers: User[] = [
  { id: 1, name: "Kwame Asante", email: "kwame@novacreatehub.com", role: "Admin", status: "Active" },
  { id: 2, name: "Abena Mensah", email: "abena@novacreatehub.com", role: "Editor", status: "Active" },
  { id: 3, name: "Kofi Owusu", email: "kofi@novacreatehub.com", role: "Viewer", status: "Inactive" },
  { id: 4, name: "Esi Boateng", email: "esi@novacreatehub.com", role: "Editor", status: "Active" },
  { id: 5, name: "Yaw Adom", email: "yaw@novacreatehub.com", role: "Viewer", status: "Pending" },
  { id: 6, name: "Nana Yeboah", email: "nana@novacreatehub.com", role: "Admin", status: "Active" },
  { id: 7, name: "Akua Donkor", email: "akua@novacreatehub.com", role: "Editor", status: "Active" },
  { id: 8, name: "Kwesi Appiah", email: "kwesi@novacreatehub.com", role: "Viewer", status: "Inactive" },
  { id: 9, name: "Adwoa Sarpong", email: "adwoa@novacreatehub.com", role: "Editor", status: "Active" },
  { id: 10, name: "Kobina Ennin", email: "kobina@novacreatehub.com", role: "Viewer", status: "Pending" },
  { id: 11, name: "Efua Sutherland", email: "efua@novacreatehub.com", role: "Editor", status: "Active" },
  { id: 12, name: "Paapa Essiedu", email: "paapa@novacreatehub.com", role: "Viewer", status: "Inactive" },
];

function statusVariant(status: string) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Pending":
      return "amber" as const;
    case "Inactive":
      return "neutral" as const;
    default:
      return "neutral" as const;
  }
}

const columns: TableColumn<User>[] = [
  { id: "name", header: "Name", accessorKey: "name", sortable: true },
  { id: "email", header: "Email", accessorKey: "email", sortable: true },
  { id: "role", header: "Role", accessorKey: "role", sortable: true },
  {
    id: "status",
    header: "Status",
    accessorKey: "status",
    sortable: true,
    cell: ({ value }) => (
      <Badge variant={statusVariant(String(value))}>{String(value)}</Badge>
    ),
  },
];

const rowActions: TableRowAction<User>[] = [
  { id: "view", label: "View", icon: <EyeIcon size={14} />, onClick: () => {} },
  { id: "edit", label: "Edit", icon: <PencilSimpleIcon size={14} />, onClick: () => {} },
  { id: "delete", label: "Delete", icon: <TrashIcon size={14} />, onClick: () => {}, variant: "destructive" },
];

export function TableExample() {
  const [users, setUsers] = useState(initialUsers);
  const [selected, setSelected] = useState<Set<string | number>>(new Set());

  const { page, pageSize, pageSizeOptions, search, filters } = useTableState({
    defaultPageSize: 5,
  });

  const [roleValue, setRoleValue] = useState(filters.role ?? "");

  const filtered = users.filter(
    (u) => {
      if (filters.role && u.role !== filters.role) return false;

      return (
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
      );
    },
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleDelete = useCallback((ids: Set<string | number>) => {
    setUsers((prev) => prev.filter((u) => !ids.has(u.id)));
    setSelected(new Set());
  }, []);

  return (
    <Table paramPrefix="users">
      <TableHeader>
        <TableSearch placeholder="Search users..." />
        <TableFilter>
          <Dropdown
            name="role"
            value={roleValue || null}
            onValueChange={(v) => setRoleValue(v ?? "")}
            options={[
              { value: "Admin", label: "Admin" },
              { value: "Editor", label: "Editor" },
              { value: "Viewer", label: "Viewer" },
            ]}
            placeholder="All roles"
            aria-label="Filter by role"
          />
        </TableFilter>
      </TableHeader>
      <TableContent
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        rowActions={rowActions}
        columns={columns}
        data={paged}
        rowKey={(u) => u.id}
      />
      <TableBulkActions
        selectedIds={selected}
        onClear={() => setSelected(new Set())}
        actions={[
          {
            id: "delete",
            label: "Delete",
            icon: <TrashIcon size={14} />,
            onClick: handleDelete,
            destructive: true,
          },
        ]}
      />
      <TableFooter>
        <TablePagination
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSizeOptions={pageSizeOptions}
        />
      </TableFooter>
    </Table>
  );
}
