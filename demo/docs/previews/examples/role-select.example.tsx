import { EyeIcon, ScrollIcon, ShieldIcon } from "@phosphor-icons/react/ssr";
import { RoleSelect } from "@nova-create-hub/components";
import { useState } from "react";

const roles = [
  { id: "admin", name: "Admin", icon: <ShieldIcon size={16} /> },
  { id: "reviewer", name: "Reviewer", icon: <EyeIcon size={16} /> },
  { id: "auditor", name: "Auditor", icon: <ScrollIcon size={16} />, disabled: true },
];

export function RoleSelectExample() {
  const [selectedRole, setSelectedRole] = useState("admin");

  return (
    <RoleSelect
      title="View as"
      roles={roles}
      selectedRole={selectedRole}
      onClickRole={(role) => setSelectedRole(role.id)}
    />
  );
}
