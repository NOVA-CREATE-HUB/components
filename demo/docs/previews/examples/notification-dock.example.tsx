import {
  CalendarBlankIcon,
  CheckCircleIcon,
  FileTextIcon,
  ShieldWarningIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/ssr";
import { useState, type CSSProperties } from "react";
import {
  AppHeaderNotificationGroup,
  AppHeaderNotificationItem,
  NotificationDock,
} from "@nova-create-hub/components";

const FRAME_STYLE: CSSProperties = {
  position: "relative",
  width: "100%",
  height: 440,
  overflow: "hidden",
  borderRadius: "var(--nova-radius-xl)",
  background: "var(--nova-main-bg)",
  transform: "translateZ(0)",
};

// SAFETY: CSSProperties has no index signature, and the key is a real --nova-* token.
const DOCK_STYLE = { "--nova-notification-dock-height": "calc(100% - 2rem)" } as CSSProperties;

interface Sample {
  id: string;
  title: string;
  text: string;
  time: string;
  unread?: boolean;
  Icon?: typeof ShieldWarningIcon;
}

const TODAY: Sample[] = [
  {
    id: "risk-review",
    title: "Risk review due today",
    text: "The Finance directorate risk review closes at 17:00.",
    time: "12m ago",
    unread: true,
    Icon: ShieldWarningIcon,
  },
  {
    id: "evidence",
    title: "Evidence pack received",
    text: "Records and Archives accepted the evidence for the data protection obligation.",
    time: "38m ago",
    unread: true,
    Icon: FileTextIcon,
  },
  {
    id: "policy",
    title: "Policy acknowledgement",
    text: "142 of 150 staff have acknowledged the information security policy.",
    time: "1h ago",
    unread: true,
    Icon: CheckCircleIcon,
  },
  {
    id: "profile",
    title: "Profile updated",
    text: "The HRMS sync changed your directorate.",
    time: "2h ago",
    Icon: UserCircleIcon,
  },
];

const EARLIER: Sample[] = [
  {
    id: "access-review",
    title: "Access review opened",
    text: "The quarterly access review for the GRC system closes on Friday.",
    time: "Yesterday",
    Icon: CalendarBlankIcon,
  },
  {
    id: "no-icon",
    title: "Document moved",
    text: "The audit plan moved to the 2027 folder.",
    time: "Yesterday",
  },
  {
    id: "training",
    title: "Training due",
    text: "Data protection training is due by 31 October.",
    time: "2 days ago",
    Icon: CheckCircleIcon,
  },
];

/** A docked notifications row, shown inside a frame standing in for the page. */
export function NotificationDockExample() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
      <div style={FRAME_STYLE}>
        <div style={{ padding: "2rem" }}>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--nova-text)" }}>
            Case list
          </p>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--nova-text-muted)" }}>
            Seven cases are open for review.
          </p>
        </div>
        <NotificationDock
          label="Notifications"
          count={3}
          expanded={expanded}
          onExpandedChange={setExpanded}
          onActivate={() => console.log("Open the notifications page")}
          style={DOCK_STYLE}
        >
          <AppHeaderNotificationGroup label="Today" icon={<CalendarBlankIcon size={14} weight="duotone" aria-hidden />}>
            {TODAY.map((item) => (
              <AppHeaderNotificationItem
                key={item.id}
                title={item.title}
                text={item.text}
                time={item.time}
                unread={item.unread}
                icon={item.Icon ? <item.Icon size={16} weight="duotone" aria-hidden /> : undefined}
                onClick={() => console.log("Open notification", item.id)}
              />
            ))}
          </AppHeaderNotificationGroup>
          <AppHeaderNotificationGroup label="Earlier">
            {EARLIER.map((item) => (
              <AppHeaderNotificationItem
                key={item.id}
                title={item.title}
                text={item.text}
                time={item.time}
                icon={item.Icon ? <item.Icon size={16} weight="duotone" aria-hidden /> : undefined}
                onClick={() => console.log("Open notification", item.id)}
              />
            ))}
          </AppHeaderNotificationGroup>
        </NotificationDock>
      </div>
    </div>
  );
}
