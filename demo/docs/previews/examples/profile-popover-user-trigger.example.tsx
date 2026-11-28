import { EyeIcon, GearIcon, QuestionIcon, ScrollIcon, ShieldIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ProfilePopover, RoleSelect } from "@nova-create-hub/components";

const user = {
  name: "Kwame Asante",
  role: "Admin",
  initials: "KA",
  email: "kwame@novacreatehub.com",
};

const roles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} /> },
  { id: "reviewer", name: "Reviewer", icon: <EyeIcon size={16} /> },
  { id: "auditor", name: "Auditor", icon: <ScrollIcon size={16} /> },
];

export function ProfilePopoverUserTriggerExample() {
  const [variant, setVariant] = useState<"full" | "avatar">("full");
  const [selectedRole, setSelectedRole] = useState("admin");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <button
        type="button"
        className="nova-profile-menu__item"
        style={{ alignSelf: "flex-start" }}
        onClick={() => setVariant((v) => (v === "full" ? "avatar" : "full"))}
      >
        <span>Switch trigger to {variant === "full" ? "avatar" : "full"}</span>
      </button>

      <div
        style={{
          display: "inline-flex",
          padding: 8,
          borderRadius: "var(--nova-radius-2xl)",
          background: "var(--nova-surface-subtle)",
        }}
      >
        <ProfilePopover
          user={user}
          variant={variant}
          items={[
            {
              icon: <UserIcon size={20} aria-hidden />,
              label: "My Profile",
              onClick: () => console.log("My Profile"),
            },
            {
              icon: <GearIcon size={20} aria-hidden />,
              label: "Account Settings",
              onClick: () => console.log("Account Settings"),
            },
            {
              icon: <QuestionIcon size={20} aria-hidden />,
              label: "Help & Support",
              onClick: () => console.log("Help & Support"),
            },
          ]}
          onSignOut={() => console.log("Sign out")}
        >
          <RoleSelect
            title="View as"
            roles={roles}
            selectedRole={selectedRole}
            onClickRole={(role) => setSelectedRole(role.id)}
          />
        </ProfilePopover>
      </div>
    </div>
  );
}
