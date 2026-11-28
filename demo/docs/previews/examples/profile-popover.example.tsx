import { EyeIcon, GearIcon, QuestionIcon, ScrollIcon, ShieldIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ProfilePopover, RoleSelect } from "@nova-create-hub/components";

const roles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} /> },
  { id: "reviewer", name: "Reviewer", icon: <EyeIcon size={16} /> },
  { id: "auditor", name: "Auditor", icon: <ScrollIcon size={16} /> },
];

export function ProfilePopoverExample() {
  const [selectedRole, setSelectedRole] = useState("admin");

  return (
    <ProfilePopover
      fullName="Yaw Boateng"
      email="y.boateng@nova.gov.gh"
      items={[
        {
          icon: <UserIcon size={20} />,
          label: "My Profile",
          onClick: () => console.log("My Profile"),
        },
        {
          icon: <GearIcon size={20} />,
          label: "Account Settings",
          onClick: () => console.log("Account Settings"),
        },
        {
          icon: <QuestionIcon size={20} />,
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
  );
}
