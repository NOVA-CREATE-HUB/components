import { CalendarPlusIcon, EyeIcon, PencilSimpleIcon, PulseIcon, TableIcon, TrashIcon, UserCheckIcon, UserMinusIcon, UserPlusIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import type { TableColumn, TableBulkAction, TableRowAction } from "@nova-create-hub/components";
import { novaMembers, type NovaMember } from "demo/data/demoHomeMembers";
import { useMockQuery } from "demo/hooks/useMockQuery";
import { useCallback, useMemo, useState } from "react";
import { Table, TableHeader, TableSearch, TableFilter, TableContent, TableBulkActions, TableFooter, TablePagination, MetricCard, Card, SectionActions, SectionDescription, SectionHeader, SectionTitle, Dropdown, Modal, ModalContent, ModalHeader, ModalTitle, ModalBody, ModalFooter, Button, useTableState, Badge } from "@nova-create-hub/components";

function statusVariant(status: string) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Pending":
      return "amber" as const;
    case "Inactive":
      return "neutral" as const;
    case "Suspended":
      return "amber" as const;
    case "Terminated":
      return "fail" as const;
    default:
      return "neutral" as const;
  }
}

const columns: TableColumn<NovaMember>[] = [
  { id: "name", header: "Name", accessorKey: "name", sortable: true, cell: ({ value }) => <span className="demo-home__cell-name">{String(value)}</span> },
  { id: "email", header: "Email", accessorKey: "email", sortable: true },
  { id: "role", header: "Role", accessorKey: "role", sortable: true },
  { id: "status", header: "Status", accessorKey: "status", sortable: true, cell: ({ value }) => <Badge variant={statusVariant(String(value))}>{String(value)}</Badge> },
  { id: "joined", header: "Joined", accessorKey: "joined", sortable: true, cell: ({ value }) => <span className="demo-home__cell-date">{String(value)}</span> },
];

export function DemoPage() {
  const { page, pageSize, pageSizeOptions, search, filters } = useTableState({ defaultPageSize: 10, paramPrefix: "members" });
  const [roleValue, setRoleValue] = useState(filters.role ?? "");
  const [statusValue, setStatusValue] = useState(filters.status ?? "");
  const [members, setMembers] = useState(novaMembers);
  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const [viewMember, setViewMember] = useState<NovaMember | null>(null);
  const { loading: metricsLoading } = useMockQuery(null, 1200);

  const filtered = members.filter((m) => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.email.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !filters.status || m.status.toLowerCase() === filters.status;
    const matchRole = !filters.role || m.role.toLowerCase() === filters.role;

    return matchSearch && matchStatus && matchRole;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const bulkActions: TableBulkAction[] = [
    {
      id: "activate",
      label: "Activate",
      icon: <UserCheckIcon size={14} />,
      onClick: (ids) => {
        setMembers((prev) =>
          prev.map((m) => (ids.has(m.id) ? { ...m, status: "Active" } : m)),
        );
        setSelected(new Set());
      },
    },
    {
      id: "deactivate",
      label: "Deactivate",
      icon: <UserMinusIcon size={14} />,
      onClick: (ids) => {
        setMembers((prev) =>
          prev.map((m) => (ids.has(m.id) ? { ...m, status: "Inactive" } : m)),
        );
        setSelected(new Set());
      },
    },
    {
      id: "delete",
      label: "Delete",
      icon: <TrashIcon size={14} />,
      onClick: (ids) => {
        setMembers((prev) => prev.filter((m) => !ids.has(m.id)));
        setSelected(new Set());
      },
      destructive: true,
    },
  ];

  const handleView = useCallback((member: NovaMember) => {
    setViewMember(member);
  }, []);

  const rowActions = useMemo<TableRowAction<NovaMember>[]>(
    () => [
      { id: "view", label: "View", icon: <EyeIcon size={14} />, onClick: handleView },
      { id: "edit", label: "Edit", icon: <PencilSimpleIcon size={14} />, onClick: handleView },
      { id: "delete", label: "Delete", icon: <TrashIcon size={14} />, onClick: handleView, variant: "destructive" },
    ],
    [handleView],
  );

  return (
    <>
      <SectionHeader>
        <SectionTitle>Dashboard</SectionTitle>
        <SectionDescription>
          Overview of your organization&apos;s members and activity.
        </SectionDescription>
        <SectionActions>
          <Button variant="outline" size="md">
            Export
          </Button>
          <Button variant="primary" size="md">
            <UserPlusIcon size={14} />
            Add Member
          </Button>
        </SectionActions>
      </SectionHeader>

      <div className="demo-home__metrics">
        <MetricCard loading={metricsLoading} label="Total Members" value={members.length} icon={<UsersIcon size={16} />} description="Across all departments" trend="up" trendValue="+12%" />
        <MetricCard loading={metricsLoading} label="Active Members" value={members.filter((m) => m.status === "Active").length} icon={<UserCheckIcon size={16} />} description="Currently active" trend="up" trendValue="+5%" />
        <MetricCard loading={metricsLoading} label="New This Month" value={members.filter((m) => m.joined >= "2025-01-01").length} icon={<CalendarPlusIcon size={16} />} description="Joined this year" trend="down" trendValue="-3%" />
        <MetricCard loading={metricsLoading} label="Engagement Rate" value="94.2%" icon={<PulseIcon size={16} />} description="Average daily activity" trend="up" trendValue="+1.2%" />
      </div>

      <Card>
        <Table paramPrefix="members" variant="default">
          <TableHeader>
            <TableSearch placeholder="Search members..." />
            <TableFilter>
              <div className="demo-home__filter-field">
                <label className="demo-home__filter-label" id="demo-filter-status-label">
                  Status
                </label>
                <Dropdown
                  aria-labelledby="demo-filter-status-label"
                  name="status"
                  value={statusValue}
                  onValueChange={(v) => setStatusValue(v ?? "")}
                  options={[
                    { value: "active", label: "Active" },
                    { value: "inactive", label: "Inactive" },
                    { value: "pending", label: "Pending" },
                  ]}
                  placeholder="All statuses"
                />
              </div>
              <div className="demo-home__filter-field">
                <label className="demo-home__filter-label" id="demo-filter-role-label">
                  Role
                </label>
                <Dropdown
                  aria-labelledby="demo-filter-role-label"
                  name="role"
                  value={roleValue}
                  onValueChange={(v) => setRoleValue(v ?? "")}
                  options={[
                    { value: "admin", label: "Admin" },
                    { value: "editor", label: "Editor" },
                    { value: "viewer", label: "Viewer" },
                  ]}
                  placeholder="All roles"
                />
              </div>
            </TableFilter>
          </TableHeader>
          <TableContent
            variant="default"
            selectable
            selectedIds={selected}
            onSelectionChange={setSelected}
            rowActions={rowActions}
            columns={columns}
            data={paged}
            rowKey={(m: NovaMember) => m.id}
            emptyIcon={<TableIcon size={40} />}
            emptyText="No results"
          />
          <TableBulkActions
            selectedIds={selected}
            onClear={() => setSelected(new Set())}
            actions={bulkActions}
          />
          <TableFooter>
            <TablePagination totalPages={totalPages} totalItems={filtered.length} pageSizeOptions={pageSizeOptions} />
          </TableFooter>
        </Table>
      </Card>

      <Modal open={viewMember !== null} onOpenChange={(open) => { if (!open) setViewMember(null); }}>
          <ModalContent showCloseButton>
            <ModalHeader>
              <ModalTitle>{viewMember?.name}</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <div className="demo-member-detail">
                <div className="demo-member-detail__row">
                  <span className="demo-member-detail__label">Email</span>
                  <span className="demo-member-detail__value">{viewMember?.email}</span>
                </div>
                <div className="demo-member-detail__row">
                  <span className="demo-member-detail__label">Role</span>
                  <span className="demo-member-detail__value">{viewMember?.role}</span>
                </div>
                <div className="demo-member-detail__row">
                  <span className="demo-member-detail__label">Status</span>
                  <span className="demo-member-detail__value">
                    <Badge variant={statusVariant(viewMember?.status ?? "")}>{viewMember?.status}</Badge>
                  </span>
                </div>
                <div className="demo-member-detail__row">
                  <span className="demo-member-detail__label">Joined</span>
                  <span className="demo-member-detail__value">{viewMember?.joined}</span>
                </div>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" onClick={() => setViewMember(null)}>Close</Button>
            </ModalFooter>
          </ModalContent>
      </Modal>
    </>
  );
}
