import { getRouterAdapter } from "../../adapters/registry";
import type { TableError } from "../../types/table";
import { Button } from "../button";
import { EmptyState } from "../empty-state/EmptyState";
import { TABLE_LABELS } from "./labels";
import { resetTableSearch } from "../../hooks/tableSearchReset";

export function TableErrorState({ error, paramPrefix }: { error: TableError; paramPrefix?: string }) {
  let router: ReturnType<typeof getRouterAdapter> | undefined;

  try {
    router = getRouterAdapter();
  } catch {
    // Standalone content can show a failure without a router or URL state.
  }

  const key = (name: string) => paramPrefix ? `${paramPrefix}.${name}` : name;
  const ownedKeys = ["page", "pageSize", "search", "sort", "direction"].map(key);
  const isOwned = (name: string) => ownedKeys.includes(name) || name.startsWith(key("f_"));
  const canReset = Boolean(error.onReset || (router && [...router.searchParams.keys()].some(isOwned)));

  const reset = () => {
    if (router) resetTableSearch(router.setSearchParams, paramPrefix);

    if (error.onReset) {
      error.onReset();

      return;
    }

    router?.setSearchParams(previous => new URLSearchParams(
      [...previous].filter(([name]) => !isOwned(name)),
    ), { replace: true });
  };

  return <EmptyState icon="!" title={error.title} description={error.description}
    action={error.onRetry || canReset ? <div className="nova-table__error-actions">
      {error.onRetry && <Button onClick={error.onRetry}>{error.retryLabel ?? TABLE_LABELS.retry}</Button>}
      {canReset && <Button variant="outline" onClick={reset}>{error.resetLabel ?? TABLE_LABELS.reset}</Button>}
    </div> : undefined} />;
}
