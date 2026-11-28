import { useState } from "react";
import { LoginScreen, ToastProvider, Toaster } from "@nova-create-hub/components";

const FAILURE = "Sign-in could not be completed. Check your connection and try again.";

// Pressing Login shows the dots loader; here the sign-in fails after 3s so the error toast shows and the demo can repeat.
function useDemoLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onLogin = () => {
    setError(null);
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setError(FAILURE);
    }, 3000);
  };

  return { loading, error, onLogin };
}

export function SplitLoginExample() {
  const login = useDemoLogin();

  return (
    <ToastProvider>
      <LoginScreen
        helpLink={{ label: "Contact the Service Desk", href: "/help" }}
        links={[
          { label: "Security Notice", href: "/security" },
          { label: "Accessibility", href: "/accessibility" },
          { label: "Privacy Policy", href: "/privacy" },
        ]}
        {...login}
      />
      <Toaster />
    </ToastProvider>
  );
}
