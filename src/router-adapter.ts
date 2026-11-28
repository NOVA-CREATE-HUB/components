export { RouterAdapterProvider } from "./contexts/router-adapter-context";

export { getRouterAdapter, setRouterAdapter } from "./adapters/registry";

export type {
	RouterAdapterValue,
	RouterLinkComponent,
	RouterLinkProps,
	RouterSearchParams,
} from "./types/router-adapter";
