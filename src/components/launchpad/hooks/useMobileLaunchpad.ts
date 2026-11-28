import { useEffect, useState } from "react";

/** Phones and narrower: the width at which popovers go full width with a gutter. */
export const LAUNCHPAD_MOBILE_QUERY = "(max-width: 640px)";

export function useMobileLaunchpad(): boolean {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;

    return window.matchMedia(LAUNCHPAD_MOBILE_QUERY).matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const query = window.matchMedia(LAUNCHPAD_MOBILE_QUERY);
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);

    return () => query.removeEventListener("change", update);
  }, []);

  return isMobile;
}
