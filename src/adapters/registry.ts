import { useContext } from "react";
import { RouterAdapterContext } from "../contexts/router-adapter-context";
import type { RouterAdapterValue } from "../types/router-adapter";
import { registerSearchParamState, SearchParamState, searchParamState } from "./search-param-state";

let inject: (() => RouterAdapterValue) | null = null;

let useRouterSearchState: (() => SearchParamState | undefined) | null = null;

/** One state for an injected adapter outside any known router, so table writes and search resets still coordinate. */
const injectedState = new SearchParamState();

type Setter = RouterAdapterValue["setSearchParams"];

const wrappers = new WeakMap<SearchParamState, WeakMap<Setter, Setter>>();

// Whether each adapter setter chains updaters, as its adapter last declared, read at call time.
const chainsFor = new WeakMap<Setter, boolean>();

/** The coordinated setter for `setter` under `state`, kept per setter so its identity lasts as long as the adapter's own. */
function coordinatedSetter(state: SearchParamState, setter: Setter): Setter {
	const forState = wrappers.get(state) ?? new WeakMap<Setter, Setter>();
	let wrapped = forState.get(setter);

	if (!wrapped) {
		wrapped = (next, options) => state.write(setter, next, options, chainsFor.get(setter) ?? false);
		registerSearchParamState(wrapped, state);
		forState.set(setter, wrapped);
		wrappers.set(state, forState);
	}

	return wrapped;
}

/**
 * Gives an injected adapter that coordinates nothing itself the coordination of the router around it: pending navigations, blockers and resets
 * shared with every table under that router. Outside a known router, the search string identifies the location.
 */
function coordinate(value: RouterAdapterValue, routed: SearchParamState | undefined): RouterAdapterValue {
	if (searchParamState(value.setSearchParams)) return value;
	// Under a react-router router an injected adapter shares the router's coordination, unless it declares it keeps its own store.
	const state = value.sharesRouterLocation !== false && routed ? routed : injectedState;

	chainsFor.set(value.setSearchParams, value.chainsUpdaters ?? false);

	if (state === injectedState) state.update({ source: value.searchParams.toString(), params: value.searchParams });

	return { ...value, setSearchParams: coordinatedSetter(state, value.setSearchParams) };
}

/** Registered by the react-router entries: the hook that returns the surrounding router's coordination state. */
export function setRouterSearchState(hook: () => SearchParamState | undefined): void {
	useRouterSearchState = hook;
}

/**
 * Inject the router adapter factory. Called once by the entry point
 * (`src/index.ts` or `src/next-index.ts`) at module load time.
 *
 * - Default entry injects `useReactRouterAdapter` (react-router-dom)
 * - Next.js entry injects `useContextRouterAdapter` (context-only)
 */
export function setRouterAdapter(fn: () => RouterAdapterValue): void {
	inject = fn;
}

/**
 * Called by every hook/component that needs router primitives.
 * Returns the search params + Link component for the current framework.
 *
 * This MUST be called at the top of a hook or component function
 * (like any hook) — the returned adapter function internally
 * calls hooks.
 */
export function getRouterAdapter(): RouterAdapterValue {
	// A custom provider wins when present, keeping the default entry compatible.
	// Must stay unconditional: getRouterAdapter is called as a hook.
	// eslint-disable-next-line react-hooks/rules-of-hooks
	const ctx = useContext(RouterAdapterContext);

	if (ctx) {
		return ctx;
	}

	if (!inject) {
		throw new Error(
			"RouterAdapter not configured. " +
				"Ensure you import from the correct entry point and have " +
				"the required peer dependency installed.\n" +
				"  react-router-dom: import from '@nova-create-hub/components'\n" +
				"  Next.js:         import from '@nova-create-hub/components/next'" +
				"\n  per-component imports: import '@nova-create-hub/components/react-router' once" +
				"\n  custom routers: wrap components in RouterAdapterProvider from '@nova-create-hub/components/router-adapter'",
		);
	}

	// Hooks run in the same order every call: the router's state first, then the injected adapter. getRouterAdapter is called as a hook.
	// eslint-disable-next-line react-hooks/rules-of-hooks
	const routed = useRouterSearchState?.();

	return coordinate(inject(), routed);
}
