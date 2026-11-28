import { createContext, useCallback, useMemo, useState, type ReactNode } from "react";
import type { RouterAdapterValue } from "../types/router-adapter";
import { registerSearchParamState, SearchParamState } from "../adapters/search-param-state";

/**
 * React context holding the current `RouterAdapterValue`.
 * Populated by `<RouterAdapterProvider>`.
 *
 * When no provider is present, the default entry point
 * (`src/index.ts`) uses `useReactRouterAdapter` directly
 * (react-router-dom) — it does NOT read from this context.
 *
 * The Next.js entry (`src/next-index.ts`) REQUIRES a provider.
 */
export const RouterAdapterContext = /* @__PURE__ */ createContext<RouterAdapterValue | null>(
	null,
);

/**
 * Provider to inject a custom router adapter.
 *
 * ```tsx
 * <RouterAdapterProvider value={adapter}>
 *   <App />
 * </RouterAdapterProvider>
 * ```
 */
export function RouterAdapterProvider({
	value,
	children,
}: {
	value: RouterAdapterValue;
	children: ReactNode;
}) {
	const [state] = useState(() => new SearchParamState());
	// The search string identifies the location, so an adapter that rebuilds its params each render is not read as a navigation.
	state.update({ source: value.searchParams.toString(), params: value.searchParams });

	// Updaters reach the adapter, so a write it queued in the same tick is kept.
	const setSearchParams = useCallback<RouterAdapterValue["setSearchParams"]>((next, options) => {
		state.write(value.setSearchParams, next, options, value.chainsUpdaters);
	}, [state, value.setSearchParams, value.chainsUpdaters]);

	registerSearchParamState(setSearchParams, state);
	const coordinated = useMemo(() => ({ ...value, setSearchParams }), [value, setSearchParams]);

	return (
		<RouterAdapterContext.Provider value={coordinated}>
			{children}
		</RouterAdapterContext.Provider>
	);
}
