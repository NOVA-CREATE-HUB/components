import {
  AppHeader,
  AppHeaderActions,
  AppHeaderBranding,
  AppHeaderNotificationItem,
  AppHeaderNotifications,
} from "@nova-create-hub/components";

const NOTIFICATIONS = [
  { id: 1, title: "Policy updated", text: "The records retention policy has a new version.", time: "2h ago", unread: true },
  { id: 2, title: "Review assigned", text: "The Q3 risk register review is assigned to the Compliance Officer.", time: "5h ago", unread: true },
  { id: 3, title: "Export ready", text: "The audit log export for September is ready to download.", time: "Yesterday", unread: false },
  { id: 4, title: "Account deactivated", text: "An inactive account was deactivated after 90 days.", time: "Yesterday", unread: false },
  { id: 5, title: "Training due", text: "Data protection training is due by 31 October.", time: "2 days ago", unread: false },
];

/** The view-all link stays pinned under the list however far it scrolls. */
export function AppHeaderNotificationsViewAllExample() {
  return (
    <AppHeader variant="plain">
      <AppHeaderBranding title="NOVA CREATE HUB Portal" subtitle="Component Library" />
      <AppHeaderActions>
        <AppHeaderNotifications onViewAll={() => console.log("Open the notifications page")}>
          {NOTIFICATIONS.map((item) => (
            <AppHeaderNotificationItem
              key={item.id}
              title={item.title}
              text={item.text}
              time={item.time}
              unread={item.unread}
            />
          ))}
        </AppHeaderNotifications>
      </AppHeaderActions>
    </AppHeader>
  );
}
