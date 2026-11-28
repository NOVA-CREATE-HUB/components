import { PencilSimpleIcon, ShieldIcon, UserIcon, UserPlusIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { z } from "zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  ConfirmPopup,
  Dropdown,
  DotsLoader,
  EmptyState,
  ListItem,
  MetricCard,
  MetricCards,
  PageBanner,
  PageSection,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Table,
  TableFilter,
  TableHeader,
  TableSearch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useBreadcrumbs,
  useInfiniteScroll,
  useTableState,
} from "@nova-create-hub/components";
import { CreateUserModal } from "demo/components/CreateUserModal";
import type { CreateUserValues } from "demo/components/CreateUserModal";
import { novaMembers } from "demo/data/demoHomeMembers";
import type { NovaMember } from "demo/data/demoHomeMembers";

const PAGE_SIZE = 8;

const STATUSES = ["All", "Active", "Pending", "Inactive"] as const;

type StatusFilter = (typeof STATUSES)[number];

interface UserRecord extends Omit<NovaMember, "status"> {
  status: string;
  deactivationReason?: string;
}

function statusVariant(status: string) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Pending":
      return "amber" as const;
    default:
      return "neutral" as const;
  }
}

function roleIcon(role: string) {
  if (role === "Admin") return <ShieldIcon />;

  if (role === "Editor") return <PencilSimpleIcon />;

  return <UserIcon />;
}

interface UserRowProps {
  user: UserRecord;
  onOpen: () => void;
  onDeactivate: (reason: string) => void;
  onDelete: () => void;
}

/**
 * One user. The row opens the profile; the trailing buttons each open a ConfirmPopup:
 * deactivate asks for a reason, delete is a destructive confirmation.
 */
function UserRow({ user, onOpen, onDeactivate, onDelete }: UserRowProps) {
  const [reason, setReason] = useState("");

  return (
    <ListItem
      role="listitem"
      icon={roleIcon(user.role)}
      title={user.name}
      meta={
        <Badge variant={statusVariant(user.status)} size="sm">
          {user.status}
        </Badge>
      }
      description={`${user.role} \u00b7 ${user.email} \u00b7 Joined ${user.joined}`}
      onClick={onOpen}
      trailing={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {user.status !== "Inactive" ? (
            <ConfirmPopup
              trigger={
                <Button variant="outline" size="sm">
                  Deactivate
                </Button>
              }
              title={`Deactivate ${user.name}?`}
              description="They lose access until someone reactivates the account. Their history stays."
              confirmLabel="Deactivate"
              confirmDisabled={reason.trim() === ""}
              onOpenChange={(open) => !open && setReason("")}
              onConfirm={() => onDeactivate(reason.trim())}
            >
              <Textarea
                aria-label="Reason for deactivating"
                placeholder="Reason (required)"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </ConfirmPopup>
          ) : null}
          <ConfirmPopup
            trigger={
              <Button variant="destructive" size="sm">
                Delete
              </Button>
            }
            title={`Delete ${user.name}?`}
            description="This removes the account and cannot be undone."
            destructive
            confirmLabel="Delete user"
            onConfirm={onDelete}
          />
        </div>
      }
    >
      {user.deactivationReason ? <span>Deactivated: {user.deactivationReason}</span> : null}
    </ListItem>
  );
}

/**
 * v4 users page: a table page (header, search, filters) in a card with status
 * tabs, whose rows are ListItems that open the profile, each with deactivate
 * and delete popups. Create user is a Modal, and more rows load as the list is
 * scrolled.
 */
export function UsersPage4() {
  const navigate = useNavigate();
  useBreadcrumbs([{ label: "Home", href: "/" }, { label: "Users" }]);

  const [users, setUsers] = useState<UserRecord[]>(() => novaMembers.map((member) => ({ ...member })));
  const { search, filters, setFilter } = useTableState({ paramPrefix: "users4" });
  const [status, setStatus] = useState<StatusFilter>("All");
  const role = filters.role ?? "";

  // `?create=1` (the dashboard banner's link) opens the create-user modal.
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(searchParams.get("create") === "1");
  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setCreateOpen(true);
      setSearchParams((params) => {
        params.delete("create");

        return params;
      }, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const counts = useMemo(
    () => ({
      All: users.length,
      Active: users.filter((u) => u.status === "Active").length,
      Pending: users.filter((u) => u.status === "Pending").length,
      Inactive: users.filter((u) => u.status === "Inactive").length,
    }),
    [users],
  );

  const matches = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return users.filter(
      (user) =>
        (status === "All" || user.status === status) &&
        (!role || user.role === role) &&
        (needle === "" ||
          user.name.toLowerCase().includes(needle) ||
          user.email.toLowerCase().includes(needle)),
    );
  }, [users, status, role, search]);

  // The list loads in chunks. Reaching the loader fetches the next one; the
  // timeout stands in for a request.
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => setVisible(PAGE_SIZE), [status, role, search]);

  const hasMore = visible < matches.length;

  const loadMore = useCallback(() => {
    setLoadingMore(true);
    timer.current = setTimeout(() => {
      setVisible((value) => value + PAGE_SIZE);
      setLoadingMore(false);
    }, 700);
  }, []);

  const { sentinelRef } = useInfiniteScroll({ onLoadMore: loadMore, hasMore, loading: loadingMore });

  const createUser = (values: CreateUserValues) => {
    const nextId = Math.max(0, ...users.map((u) => u.id)) + 1;
    setUsers((current) => [
      {
        id: nextId,
        name: values.name,
        email: values.email,
        role: values.role,
        status: values.status,
        joined: new Date().toISOString().slice(0, 10),
      },
      ...current,
    ]);
  };

  return (
    <>
      <PageSection>
        <SectionHeader>
          <SectionTitle>Users</SectionTitle>
          <SectionDescription>
            Everyone with access to the platform, and where they stand.
          </SectionDescription>
          <SectionActions>
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <UserPlusIcon size={16} aria-hidden /> Create user
            </Button>
          </SectionActions>
        </SectionHeader>
      </PageSection>

      <PageBanner
        icon={<UsersIcon />}
        title="Accounts are created here, access is granted elsewhere"
        description="Create a user and they receive a sign-in link by email. Roles and permissions are assigned in the Governance portal, so a new user sees nothing until someone grants it."
        style={{ marginBottom: "var(--nova-app-layout-body-gap)" }}
      />

      <PageSection>
        <MetricCards columns={4}>
          <MetricCard variant="soft" label="Total Users" value={counts.All} />
          <MetricCard variant="soft" label="Active" value={counts.Active} />
          <MetricCard variant="soft" label="Pending Invite" value={counts.Pending} />
          <MetricCard variant="soft" label="Inactive" value={counts.Inactive} />
        </MetricCards>
      </PageSection>

      <PageSection>
        <Card>
          <Tabs value={status} onValueChange={(value) => setStatus(z.enum(STATUSES).parse(value))}>
            <TabsList aria-label="Filter users by status">
              {STATUSES.map((value) => (
                <TabsTrigger key={value} value={value}>
                  {value}
                  <Badge size="sm" variant="neutral">
                    {counts[value]}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={status}>
              <Table paramPrefix="users4" variant="soft">
                <TableHeader>
                  <TableSearch placeholder="Search users..." />
                  <TableFilter>
                    <Dropdown
                      name="role"
                      value={role || null}
                      onValueChange={(value) => setFilter("role", value ?? "")}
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

                {matches.length === 0 ? (
                  <EmptyState
                    title="No users match"
                    description="Try removing a filter or adjusting your search terms."
                  />
                ) : (
                  <div
                    role="list"
                    style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 16 }}
                  >
                    {matches.slice(0, visible).map((user, index) => (
                      <UserRow
                        key={user.id}
                        user={user}
                        onOpen={() => navigate(`/profile/user-${(index % 3) + 1}`)}
                        onDeactivate={(reason) =>
                          setUsers((current) =>
                            current.map((u) =>
                              u.id === user.id
                                ? { ...u, status: "Inactive", deactivationReason: reason }
                                : u,
                            ),
                          )
                        }
                        onDelete={() => setUsers((current) => current.filter((u) => u.id !== user.id))}
                      />
                    ))}
                    {hasMore ? (
                      <div ref={sentinelRef} style={{ display: "flex", justifyContent: "center", padding: 16 }}>
                        <DotsLoader label="Loading more users" />
                      </div>
                    ) : null}
                  </div>
                )}
              </Table>
            </TabsContent>
          </Tabs>
        </Card>
      </PageSection>

      <CreateUserModal open={createOpen} onOpenChange={setCreateOpen} onCreate={createUser} />
    </>
  );
}
