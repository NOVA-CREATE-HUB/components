import { useCallback, useContext, useMemo, type ContextType } from "react";
import { Link, useSearchParams, UNSAFE_DataRouterContext, UNSAFE_LocationContext, UNSAFE_NavigationContext } from "react-router-dom";
import type { RouterAdapterValue } from "../types/router-adapter";
import { registerSearchParamState, SearchParamState, type SearchParamRouter } from "./search-param-state";

type DataRouter = NonNullable<ContextType<typeof UNSAFE_DataRouterContext>>["router"];

type Navigator = ContextType<typeof UNSAFE_NavigationContext>["navigator"];

/** The data router's committed location, its pending navigation on this path, a navigation leaving it, and what blockers hold. */
function dataRouterSource(router: DataRouter): SearchParamRouter {
	return {
		read: () => {
			const { location, navigation, blockers } = router.state;
			const target = navigation.location;
			const samePath = target?.pathname === location.pathname;

			return {
				source: location.key,
				params: new URLSearchParams(location.search),
				pathname: location.pathname,
				pending: target && samePath ? { key: target.key, params: new URLSearchParams(target.search) } : undefined,
				leaving: target && !samePath ? target.key : undefined,
				held: [...blockers.values()].flatMap(blocker => (blocker.state === "unblocked" ? [] : [{ state: blocker.state, key: blocker.location.key }])),
			};
		},
		subscribe: onChange => {
			// A blocker that unmounts while holding a navigation is deleted without notifying subscribers, so its release is reported here.
			const deleteBlocker = router.deleteBlocker.bind(router);

			router.deleteBlocker = key => {
				deleteBlocker(key);
				onChange();
			};

			return router.subscribe(() => onChange());
		},
	};
}

interface HistoryLocation {
	key: string;
	pathname: string;
	search: string;
}

/** The current location of a MemoryRouter or BrowserRouter history, which those routers hand over as the navigator. Anything else gives none. */
function historyLocation(navigator: Navigator): HistoryLocation | undefined {
	const location: unknown = "location" in navigator ? navigator.location : undefined;

	if (!(location instanceof Object) || !("key" in location) || !("pathname" in location) || !("search" in location)) return undefined;
	const { key, pathname, search } = location;

	return String(key) === key && String(pathname) === pathname && String(search) === search ? { key, pathname, search } : undefined;
}

/** The path below the router's basename, as react-router's own locations give it. */
function belowBasename(pathname: string, basename: string) {
	if (basename === "/" || !pathname.toLowerCase().startsWith(basename.toLowerCase())) return pathname;

	// react-router keeps a trailing slash on a basename; the path below it starts at that slash.
	return pathname.slice(basename.endsWith("/") ? basename.length - 1 : basename.length) || "/";
}

/** A history's current location. It is never listened to: a memory history keeps a single listener, the router's own. */
function historySource(navigator: Navigator, basename: string): SearchParamRouter | undefined {
	if (!historyLocation(navigator)) return undefined;

	return {
		read: () => {
			const location = historyLocation(navigator);

			return location ? { source: location.key, params: new URLSearchParams(location.search), pathname: belowBasename(location.pathname, basename) } : { source: "", params: new URLSearchParams() };
		},
	};
}

const states = new WeakMap<object, SearchParamState>();

const fallbackState = new SearchParamState();

/** The search coordination state of the surrounding react-router router, shared by every adapter under it, or none outside a router. */
export function useReactRouterSearchState(): SearchParamState | undefined {
	const router = useContext(UNSAFE_DataRouterContext)?.router;
	// Context reads, not useLocation, so an injected adapter rendered outside any router gets none instead of a throw.
	const navigation = useContext(UNSAFE_NavigationContext);
	const navigator: Navigator | undefined = navigation?.navigator;
	const location = useContext(UNSAFE_LocationContext)?.location;

	if (!navigator || !location) return undefined;
	const identity = router ?? navigator;
	let state = states.get(identity);

	if (!state) {
		state = new SearchParamState(router ? dataRouterSource(router) : historySource(navigator, navigation.basename));
		states.set(identity, state);
	}

	state.update({ source: location.key, params: new URLSearchParams(location.search), pathname: location.pathname });

	return state;
}

/**
 * Default router adapter backed by react-router-dom's `useSearchParams`
 * and `Link`. This is the standard adapter for Vite / react-router consumers.
 *
 * Injected into the registry by `src/index.ts`.
 */
export function useReactRouterAdapter(): RouterAdapterValue {
	const [searchParams, nativeSetSearchParams] = useSearchParams();
	// useSearchParams has already required a router, so the state exists.
	const scope = useReactRouterSearchState() ?? fallbackState;

	const setSearchParams = useCallback<RouterAdapterValue["setSearchParams"]>((next, options) => {
		scope.write(nativeSetSearchParams, next, options);
	}, [scope, nativeSetSearchParams]);

	registerSearchParamState(setSearchParams, scope);

	// Declares it, so a wrapper that spreads this adapter and swaps the setter keeps sharing the router's coordination.
	return useMemo(() => ({ searchParams, setSearchParams, Link, sharesRouterLocation: true }), [searchParams, setSearchParams]);
}
