import { createContext, useContext } from "react";

/**
 * True below AppLayout's `<main>`. A page may carry one main landmark, so a
 * component that renders its own (ErrorScreen) reads this and renders a
 * `<section>` instead.
 */
export const MainLandmarkContext = /* @__PURE__ */ createContext(false);

/** Whether an ancestor already renders the page's main landmark. */
export function useInsideMainLandmark(): boolean {
  return useContext(MainLandmarkContext);
}
