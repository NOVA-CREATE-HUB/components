import type { ComponentType, ReactNode, HTMLAttributes } from "react";

/**
 * URL search params adapater returned by `useRouterAdapter()`.
 * Hooks and components use this instead of calling `useSearchParams` directly.
 *
 * The default implementation wraps react-router-dom.
 * For Next.js, consumers provide a Next.js adapter via `RouterAdapterProvider`.
 */
export interface RouterSearchParams {
	/**
	 * Current URL search params. Reactive: changes trigger re-renders.
	 * Must be referentially stable between unrelated renders, the same object
	 * until the search string changes. Hooks that hold a pending write against
	 * this object depend on that.
	 */
	searchParams: URLSearchParams;
	/**
	 * Update URL search params. Accepts either a fully-constructed
	 * `URLSearchParams` or a function that receives the current params.
	 * Table writes reach it as finished params unless `chainsUpdaters` is set.
	 * Return `false` when the write is refused (a guard dropped it), so tables do not build the next write on it.
	 * Typed as returning `void`, which TypeScript lets any setter satisfy, so one that returns `navigate(...)` or `router.push(...)` still fits; any value but `false` is ignored.
	 */
	setSearchParams: (
		next: URLSearchParams | ((prev: URLSearchParams) => URLSearchParams),
		options?: { replace?: boolean },
	) => void;
	/**
	 * Set when `setSearchParams` chains updaters over writes already queued, as React's `setState` does.
	 * Table writes then reach it as updaters, so a write the adapter queued in the same tick is kept.
	 * Unset, tables compose their writes themselves and hand over finished params.
	 */
	chainsUpdaters?: boolean;
	/**
	 * Whether an adapter injected with `setRouterAdapter` under a react-router router has that router's location as its params.
	 * Unset or `true`, its table writes share the router's coordination: pending navigations, blockers and resets.
	 * An adapter on its own store sets `false` and coordinates its own writes.
	 */
	sharesRouterLocation?: boolean;
	/**
	 * Subscribe to external param changes (e.g. browser back/forward).
	 * Only needed by hooks using `useSyncExternalStore`.
	 */
	subscribe?: (onStoreChange: () => void) => () => void;
}

/**
 * Props accepted by the Link component in the router adapter.
 */
export interface RouterLinkProps extends Omit<HTMLAttributes<HTMLElement>, "href"> {
	to: string;
	className?: string;
	children?: ReactNode;
	onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

export type RouterLinkComponent = ComponentType<RouterLinkProps>;

/**
 * Everything a consuming hook/component needs from the host router:
 * search params + link rendering.
 */
export interface RouterAdapterValue {
	searchParams: URLSearchParams;
	setSearchParams: RouterSearchParams["setSearchParams"];
	subscribe?: RouterSearchParams["subscribe"];
	chainsUpdaters?: RouterSearchParams["chainsUpdaters"];
	sharesRouterLocation?: RouterSearchParams["sharesRouterLocation"];
	Link: RouterLinkComponent;
}
