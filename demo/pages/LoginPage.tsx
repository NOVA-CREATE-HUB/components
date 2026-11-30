import { z } from "zod";
import { useLocation, useNavigate } from "react-router-dom";
import { LoginScreen } from "@nova-create-hub/components";
import { signIn } from "../auth";

const SIGN_IN_DELAY_MS = 1500;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const destination =
    z.object({ from: z.string().optional() }).nullable().parse(location.state)?.from ?? "/";

  // The demo has no server, so a short wait stands in for the real round trip.
  const handleLogin = () =>
    new Promise<void>((resolve) => {
      window.setTimeout(() => {
        signIn();
        navigate(destination, { replace: true });
        resolve();
      }, SIGN_IN_DELAY_MS);
    });

  return (
    <LoginScreen onLogin={handleLogin} />
  );
}
