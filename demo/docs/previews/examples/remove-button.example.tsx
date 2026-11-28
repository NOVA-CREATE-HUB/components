import { BuildingsIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ListItem, RemoveButton } from "@nova-create-hub/components";

const START = ["Finance", "Legal", "Operations"];

export function RemoveButtonExample() {
  const [rows, setRows] = useState(START);

  return (
    <div role="list" style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 420 }}>
      {rows.map((name) => (
        <ListItem
          key={name}
          role="listitem"
          icon={<BuildingsIcon size={16} />}
          title={name}
          trailing={<RemoveButton label={`Remove ${name}`} onClick={() => setRows((all) => all.filter((row) => row !== name))} />}
        />
      ))}
    </div>
  );
}
