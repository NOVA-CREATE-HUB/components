import { GavelIcon, ScalesIcon } from "@phosphor-icons/react/ssr";
import { Badge, ListItem, ProgressBar } from "@nova-create-hub/components";

export function ListItemExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
      {/* Icon, text and a plain-text trailing slot. */}
      <ListItem
        icon={<GavelIcon />}
        title="First Member"
        description="Judge · 24 Aug 2025 to 23 Aug 2026 · appointed by Governance Board"
        trailing="Term ended"
      />
      {/* Badge inline beside the title, a status pinned to the top line. */}
      <ListItem
        title="LEAT/2026/ACC/0027"
        meta={
          <Badge variant="neutral" size="sm">
            Decided
          </Badge>
        }
        description="You sign the decision and send to the chairman"
        trailing="29% used"
        trailingAlign="start"
      />
      {/* A counter inline beside the title, a progress bar on the right. */}
      <ListItem
        title="LEAT/2026/ACC/0001"
        meta="· 56% used"
        description="Awaiting COI Declarations"
        trailing={
          <div style={{ display: "flex", alignItems: "center", gap: 16, width: 240 }}>
            <ProgressBar value={60} aria-label="Progress" />
            <span>60%</span>
          </div>
        }
      />
      {/* Clickable: hover fill, keyboard focus, and the trailing button still works. */}
      <ListItem
        icon={<GavelIcon />}
        title="Second Member"
        description="Judge · click the row to open it"
        trailing={<Badge variant="info">Open</Badge>}
        onClick={() => window.alert("Row opened")}
      />
      {/* Anything at all under the description. */}
      <ListItem icon={<ScalesIcon />} title="Fourth Member" description="Practitioner">
        <Badge variant="neutral" size="sm">
          Past member
        </Badge>
      </ListItem>
    </div>
  );
}
