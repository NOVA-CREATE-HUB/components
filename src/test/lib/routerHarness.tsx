import type { ReactNode } from "react";
import { renderHook } from "@testing-library/react";
import {
  MemoryRouter,
  useLocation,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";

interface LocationProbe {
  search: string;
  navigate: NavigateFunction | null;
}

function LocationCapture({
  children,
  probe,
}: {
  children: ReactNode;
  probe: LocationProbe;
}) {
  probe.search = useLocation().search;
  probe.navigate = useNavigate();

  return <>{children}</>;
}

/**
 * Renders a hook inside a memory router. `getSearchParams` reads the live URL
 * and `go` moves through history, so a test can press Back.
 */
export function renderHookWithLocation<TResult>(
  hook: () => TResult,
  initialEntries: string[] = ["/"],
) {
  const probe: LocationProbe = { search: "", navigate: null };

  const utils = renderHook(hook, {
    wrapper: ({ children }) => (
      <MemoryRouter initialEntries={initialEntries}>
        <LocationCapture probe={probe}>{children}</LocationCapture>
      </MemoryRouter>
    ),
  });

  return {
    ...utils,
    getSearchParams: () => new URLSearchParams(probe.search),
    go: (delta: number) => {
      if (!probe.navigate) {
        throw new Error("renderHookWithLocation: router is not mounted");
      }

      probe.navigate(delta);
    },
  };
}
