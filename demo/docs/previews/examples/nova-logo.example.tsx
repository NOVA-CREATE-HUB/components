import { NovaLogo } from "@nova-create-hub/components";

const SWATCH = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 24, padding: 20, borderRadius: 12 } as const;

export function NovaLogoExample() {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={SWATCH}>
        <NovaLogo height={56} />
        <NovaLogo layout="lockup" height={56} />
      </div>
      <div style={{ ...SWATCH, background: "#fff" }}>
        <NovaLogo surface="light" height={56} />
        <NovaLogo layout="lockup" surface="light" height={56} />
      </div>
      <div style={{ ...SWATCH, background: "#111111" }}>
        <NovaLogo surface="dark" height={56} />
        <NovaLogo layout="lockup" surface="dark" height={56} />
      </div>
      <div style={{ ...SWATCH, background: "#5f6267" }}>
        <NovaLogo surface="photo" height={56} />
        <NovaLogo layout="lockup" surface="photo" height={56} />
      </div>
    </div>
  );
}
