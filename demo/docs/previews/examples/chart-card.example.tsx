import { ChartBarIcon, GridNineIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ChartCard, DashboardGrid, Dropdown } from "@nova-create-hub/components";

const BASIS = [
  { value: "residual", label: "Residual" },
  { value: "inherent", label: "Inherent" },
];

const VIEWS = [
  { value: "matrix", label: "Matrix", icon: <GridNineIcon size={16} /> },
  { value: "bands", label: "By band", icon: <ChartBarIcon size={16} /> },
];

// The body is a placeholder; a real card renders its chart there.
export function ChartCardExample() {
  const [basis, setBasis] = useState("residual");
  const [view, setView] = useState("matrix");

  return (
    <DashboardGrid layout="wide-narrow" style={{ width: "100%" }}>
      <ChartCard
        title="Risk matrix"
        views={VIEWS}
        view={view}
        onViewChange={setView}
        actions={
          <div style={{ width: 160 }}>
            <Dropdown aria-label="Basis" options={BASIS} value={basis} onValueChange={(next) => setBasis(next ?? "residual")} />
          </div>
        }
      >
        <div style={{ flex: 1, minHeight: 160, display: "grid", placeItems: "center" }}>
          {view === "matrix" ? "Matrix view" : "Band view"} · {basis}
        </div>
      </ChartCard>
      <ChartCard title="Reviews due">
        <div style={{ flex: 1, display: "grid", placeItems: "center" }}>Chart</div>
      </ChartCard>
    </DashboardGrid>
  );
}
