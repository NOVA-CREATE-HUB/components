// Side-effect entry for per-component imports: registers the react-router
// adapter that `@nova-create-hub/components` registers on its own.
import { setRouterAdapter, setRouterSearchState } from "./adapters/registry";
import { useReactRouterAdapter, useReactRouterSearchState } from "./adapters/react-router-adapter";

setRouterAdapter(useReactRouterAdapter);

setRouterSearchState(useReactRouterSearchState);
