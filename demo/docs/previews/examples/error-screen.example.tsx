import { ErrorScreen, type ErrorScreenVariant } from "@nova-create-hub/components";
import { useState } from "react";

const VARIANTS: { value: ErrorScreenVariant; label: string }[] = [
  { value: "not-found", label: "404" },
  { value: "server-error", label: "500" },
  { value: "forbidden", label: "403" },
  { value: "maintenance", label: "503" },
  { value: "offline", label: "Offline" },
  { value: "session-expired", label: "Session" },
];

export function ErrorScreenExample() {
  const [variant, setVariant] = useState<ErrorScreenVariant>("not-found");

  return (
    <div style={{ display: "grid", gap: 12, width: "100%" }}>
      <div role="radiogroup" aria-label="Error variant" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {VARIANTS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={variant === option.value}
            onClick={() => setVariant(option.value)}
            className="demo-button"
          >
            {option.label}
          </button>
        ))}
      </div>
      {/* The page fills the screen; the preview frames it at a fixed height. */}
      <div style={{ height: 640, overflow: "hidden", border: "1px solid var(--nova-border)", borderRadius: 12 }}>
        <ErrorScreen
          variant={variant}
          focusOnMount={false}
          style={{ height: "100%" }}
          navItems={[
            { label: "Home", href: "#" },
            { label: "Admissions", href: "#" },
            { label: "Results", href: "#" },
            { label: "Contact", href: "#" },
          ]}
          helpHref="#"
          reference={variant === "server-error" ? "NOVA-500-7F3A2C" : undefined}
          note={variant === "maintenance" ? "Back by 18:00 GMT" : undefined}
          secondaryAction={
            variant === "not-found" || variant === "forbidden" || variant === "maintenance"
              ? { onClick: () => undefined }
              : undefined
          }
        />
      </div>
    </div>
  );
}
