import { XCircleIcon } from "@phosphor-icons/react/ssr";
import type { TableBulkActionsProps } from "../../types/table";
import { Button } from "../button";
import { useTableContext } from "./TableContext";
import { cn } from "../../utils/cn";

export function TableBulkActions({
  selectedIds,
  selectedCount,
  onClear,
  actions,
  renderActions,
  classNames,
  className,
}: TableBulkActionsProps) {
  const { error } = useTableContext();
  const count = selectedCount ?? selectedIds.size;

  if (error || count === 0) return null;

  const hasActions =
    (actions && actions.length > 0) || renderActions instanceof Function;

  return (
    <div className="nova-table__bulk-actions-bar-wrapper">
      <div
        className={cn(
          "nova-table__bulk-actions-bar",
          classNames?.root,
          className,
        )}
      >
        <div className="nova-table__bulk-actions-left">
          <span
            className={cn("nova-table__bulk-actions-count", classNames?.count)}
          >
            Selected {count}
          </span>
          {onClear && (
            <button
              type="button"
              className="nova-table__bulk-actions-clear"
              onClick={onClear}
              aria-label="Clear selection"
            >
              <XCircleIcon size={14} />
              <span className="nova__table__bulk-actions-clear-label">
                Clear
              </span>
            </button>
          )}
        </div>
        {hasActions && (
          <div className="nova-table__bulk-actions-group">
            {renderActions instanceof Function
              ? renderActions({ selectedIds })
              : actions
                ? actions.map((action) => (
                    <Button
                      key={action.id}
                      size="sm"
                      variant={action.destructive ? "outline" : "secondary"}
                      className={cn(
                        action.destructive &&
                          "nova-table__bulk-actions-action--destructive",
                      )}
                      onClick={() => action.onClick(selectedIds)}
                    >
                      {action.icon}
                      {action.label}
                    </Button>
                  ))
                : null}
          </div>
        )}
      </div>
    </div>
  );
}
