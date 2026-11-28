import { ArrowLeftIcon, CalendarBlankIcon, CheckIcon, EnvelopeIcon, LockIcon, MapPinIcon, PaperPlaneTiltIcon, PencilSimpleIcon, PhoneIcon, ShieldIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  MetricCard,
  MetricCards,
  PageSection,
  QuickActions,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Timeline,
  TimelineData,
  TimelineFooter,
  TimelineItem,
  TimelineTitle,
  useBreadcrumbs,
} from "@nova-create-hub/components";
import { auditTrail } from "demo/data/auditTrail";
import { demoUsers } from "demo/data/demoUsers";
import { useMockQuery } from "demo/hooks/useMockQuery";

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
    default:
      return "neutral" as const;
  }
}

export function ProfilePage4() {
  const navigate = useNavigate();
  const params = useParams<{ userId: string }>();
  const user = demoUsers.find((u) => u.id === params.userId) ?? demoUsers[0];
  useBreadcrumbs([
    { label: "Home", href: "/" },
    { label: "Profile", href: "/profile/user-1" },
    { label: user.name },
  ]);
  const { loading: profileLoading } = useMockQuery(null, 800);

  const actions = useMemo(
    () => [
      {
        id: "edit-profile",
        label: "Edit Profile",
        icon: <PencilSimpleIcon size={18} />,
        description: "Update personal information",
      },
      {
        id: "send-message",
        label: "Send Message",
        icon: <PaperPlaneTiltIcon size={18} />,
        description: "Send an email notification",
      },
      {
        id: "reset-password",
        label: "Reset Password",
        icon: <LockIcon size={18} />,
        description: "Trigger password reset",
      },
    ],
    [],
  );

  const [hiddenQuickActions, setHiddenQuickActions] = useState<Set<string>>(
    () => new Set(),
  );

  const visibleActions = useMemo(
    () => actions.filter((a) => !hiddenQuickActions.has(a.id)),
    [actions, hiddenQuickActions],
  );

  return (
    <>
      <PageSection>
        <SectionHeader>
          <SectionTitle>{user.name}</SectionTitle>
          <SectionDescription>
            User profile and activity history.
          </SectionDescription>
          <Button variant="ghost" onClick={() => navigate("/")}>
            <ArrowLeftIcon size={14} />
            Back to Dashboard
          </Button>
        </SectionHeader>
      </PageSection>

      <PageSection>
        <div className="user-profile__layout">
          <div className="user-profile__left">
            <Card className="user-profile__header-card">
              <div className="user-profile__avatar">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div className="user-profile__info">
                <div className="user-profile__name-row">
                  <h2 className="user-profile__name">{user.name}</h2>
                  <Badge variant={statusVariant(user.status)}>
                    {user.status}
                  </Badge>
                </div>
                <div className="user-profile__details">
                  <div className="user-profile__detail">
                    <EnvelopeIcon size={14} />
                    {user.email}
                  </div>
                  <div className="user-profile__detail">
                    <PhoneIcon size={14} />
                    {user.phone}
                  </div>
                  <div className="user-profile__detail">
                    <ShieldIcon size={14} />
                    {user.role}
                  </div>
                  <div className="user-profile__detail">
                    <MapPinIcon size={14} />
                    {user.location}
                  </div>
                  <div className="user-profile__detail">
                    <CalendarBlankIcon size={14} />
                    Joined {user.joined}
                  </div>
                </div>
                {user.bio && (
                  <p className="user-profile__bio">{user.bio}</p>
                )}
              </div>
            </Card>

            <MetricCards columns={3}>
              <MetricCard
                variant="soft"
                loading={profileLoading}
                label="Actions Taken"
                value={24}
                description="This month"
                trend="up"
                trendValue="+8%"
                icon={<UserIcon size={18} aria-hidden />}
              />
              <MetricCard
                variant="soft"
                loading={profileLoading}
                label="Documents Filed"
                value={12}
                description="Total submitted"
                icon={<CheckIcon size={18} aria-hidden />}
              />
              <MetricCard
                variant="soft"
                loading={profileLoading}
                label="Last Active"
                value="2h ago"
                description="Online activity"
                icon={<CalendarBlankIcon size={18} aria-hidden />}
              />
            </MetricCards>

            <QuickActions
              title="User actions"
              actions={visibleActions}
              customizable
              hiddenIds={hiddenQuickActions}
              onToggleVisibility={(id) => {
                setHiddenQuickActions((prev) => {
                  const next = new Set(prev);

                  if (next.has(id)) {
                    next.delete(id);
                  } else {
                    next.add(id);
                  }

                  return next;
                });
              }}
            />
          </div>

          <div className="user-profile__right">
            <Card>
              <h3 className="user-profile__card-title">Activity</h3>
              <Timeline>
                {auditTrail.slice(0, 6).map((event) => (
                  <TimelineItem
                    key={event.id}
                    mode={event.mode}
                  >
                    <TimelineTitle>{event.title}</TimelineTitle>
                    <TimelineData>{event.date}</TimelineData>
                    <TimelineFooter>{event.description}</TimelineFooter>
                  </TimelineItem>
                ))}
              </Timeline>
            </Card>
          </div>
        </div>
      </PageSection>
    </>
  );
}
