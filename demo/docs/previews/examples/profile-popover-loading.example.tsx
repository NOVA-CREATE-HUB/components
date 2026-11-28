import { EyeIcon, ScrollIcon, ShieldIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ProfilePopover, RoleSelect } from "@nova-create-hub/components";

const roles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} /> },
  { id: "reviewer", name: "Reviewer", icon: <EyeIcon size={16} /> },
  { id: "auditor", name: "Auditor", icon: <ScrollIcon size={16} /> },
];

export function ProfilePopoverLoadingExample() {
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState("admin");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <button
        type="button"
        className="nova-profile-menu__item"
        style={{ alignSelf: "flex-start" }}
        onClick={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 1500);
        }}
      >
        <span>Simulate loading</span>
      </button>

      <ProfilePopover
        fullName="Yaw Boateng"
        email="y.boateng@nova.gov.gh"
        loading={loading}
        loadingLabel="Loading profile..."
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
  );
}
