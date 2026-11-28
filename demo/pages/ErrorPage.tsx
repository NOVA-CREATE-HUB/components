import { useSearchParams } from "react-router-dom";
import { ErrorScreen, type ErrorScreenVariant } from "@nova-create-hub/components";

const VARIANTS: readonly ErrorScreenVariant[] = [
  "not-found",
  "server-error",
  "forbidden",
  "maintenance",
  "offline",
  "session-expired",
];

const NAV = [
  { label: "Home", href: "/" },
  { label: "Admissions", href: "/admissions" },
  { label: "Examinations", href: "/examinations" },
  { label: "Results", href: "/results" },
  { label: "Contact", href: "/contact" },
];

/** /error?variant=offline shows any variant; unknown values fall back to not found. */
export function ErrorPage() {
  const [params] = useSearchParams();
  const requested = params.get("variant");
  const variant = VARIANTS.find((entry) => entry === requested) ?? "not-found";

  return (
    <ErrorScreen
      variant={variant}
      navItems={NAV}
      helpHref="/contact"
      reference={variant === "server-error" ? "NOVA-500-7F3A2C" : undefined}
      note={variant === "maintenance" ? "Back by 18:00 GMT" : undefined}
      secondaryAction={
        variant === "not-found"
          ? { href: "/search" }
          : variant === "forbidden"
            ? { href: "/access-requests/new" }
            : variant === "maintenance"
              ? { href: "/status" }
              : undefined
      }
    />
  );
}
