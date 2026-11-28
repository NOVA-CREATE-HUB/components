import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

const STORAGE_KEY = "nova-demo-signed-in";

export function isSignedIn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function signIn(): void {
  try {
    localStorage.setItem(STORAGE_KEY, "true");
  } catch {
    // Storage can be blocked; the session then lasts until the next load.
  }
}

export function signOut(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();

  if (!isSignedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
