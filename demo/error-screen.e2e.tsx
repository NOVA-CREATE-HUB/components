import { createRoot } from "react-dom/client";
import { ErrorScreen } from "../src/components/error-screen";
import type { ErrorScreenVariant } from "../src/types/error-screen";
import "../src/styles/theme.css";

const variants: ErrorScreenVariant[] = [
  "not-found", "server-error", "forbidden", "maintenance", "offline", "session-expired",
];

const params = new URLSearchParams(window.location.search);

const variant = variants.find((value) => value === params.get("variant")) ?? "not-found";

document.documentElement.dataset.novaTheme = params.get("theme") === "dark" ? "dark" : "light";

document.body.style.margin = "0";

if (params.has("scale")) document.documentElement.style.setProperty("--nova-text-scale", "2");

function recordAction() {
  document.documentElement.dataset.lastAction = variant;
}

const root = document.getElementById("root");

if (!root) throw new Error("The error screen test root is missing.");

createRoot(root).render(
  <ErrorScreen
    variant={variant}
    noAnimate={params.has("still")}
    logoHref="?destination=home"
    navItems={[
      { label: "Home", href: "?destination=home" },
      { label: "Admissions", href: "?destination=admissions" },
      { label: "Examinations", href: "?destination=examinations" },
      { label: "Results", href: "?destination=results" },
      { label: "Contact", href: "?destination=contact" },
    ]}
    helpHref="?destination=contact"
    reference={variant === "server-error" ? (params.has("long") ? "REFERENCE".repeat(30) : "NOVA-500-7F3A2C") : undefined}
    note={variant === "maintenance" ? "Back by 18:00 GMT" : undefined}
    primaryAction={params.has("callback") ? { onClick: recordAction } : undefined}
    secondaryAction={
      variant === "not-found" || variant === "forbidden" || variant === "maintenance"
        ? { onClick: recordAction }
        : undefined
    }
    title={params.has("long") ? "This record is temporarily unavailable for your organisation" : undefined}
    description={params.has("long") ? "Contact your administrator to request access to this record. Include the reference below so they can find the request and help you continue." : undefined}
  />,
);
