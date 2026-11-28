import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useState } from "react";
import type { QuickActionsProps } from "../../types/quick-actions";
import { cn } from "../../utils/cn";
import { Button } from "../button";
import { QuickActionCard } from "./QuickActionCard";
import { Checkbox } from "../checkbox";
import { Modal } from "../modal";
import "./styles/quick-actions.css";

export function QuickActions({
  actions,
  title = "Quick actions",
  customizable = false,
  hiddenIds,
  onToggleVisibility,
  onAction,
  customizeLabel = "Customize",
  emptyMessage = "No quick actions available.",
  classNames,
  className,
  ...props
}: QuickActionsProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const handleItemClick = useCallback(
    (id: string) => {
      onAction?.(id);
    },
    [onAction],
  );

  return (
    <div
      className={cn("nova-quick-actions", classNames?.root, className)}
      {...props}
    >
      <div className={cn("nova-quick-actions__header", classNames?.header)}>
        <span
          className={cn("nova-quick-actions__title", classNames?.title)}
        >
          {title}
        </span>
        {customizable && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCustomizeOpen(true)}
            className={classNames?.customizeButton}
          >
            <SlidersHorizontalIcon size={14} aria-hidden />
            {customizeLabel}
          </Button>
        )}
      </div>

      {actions.length > 0 ? (
        <div className={cn("nova-quick-actions__grid", classNames?.grid)}>
          {actions.map((action) => (
            <QuickActionCard
              key={action.id}
              icon={action.icon}
              label={action.label}
              description={action.description}
              href={action.href}
              external={action.external}
              disabledReason={action.disabledReason}
              disabled={action.disabled}
              className={classNames?.item}
              classNames={{
                icon: classNames?.itemIcon,
                label: classNames?.itemLabel,
                description: classNames?.itemDescription,
              }}
              onClick={() => handleItemClick(action.id)}
            />
          ))}
        </div>
      ) : (
        <p className={cn("nova-quick-actions__empty", classNames?.empty)}>
          {emptyMessage}
        </p>
      )}

      {customizable && (
        <Modal
          open={customizeOpen}
          onOpenChange={setCustomizeOpen}
          title="Customize quick actions"
          description="Choose which shortcuts this section shows. The selection is saved on this device."
          className={classNames?.dialog}
          actions={[{ label: "Done" }]}
        >
              <div
                className={cn(
                  "nova-quick-actions__dialog-checkbox",
                  classNames?.dialogCheckbox,
                )}
              >
                {actions.map((action) => (
                  <Checkbox
                    key={action.id}
                    label={action.label}
                    checked={
                      hiddenIds ? !hiddenIds.has(action.id) : true
                    }
                    onCheckedChange={() =>
                      onToggleVisibility?.(action.id)
                    }
                  />
                ))}
              </div>
        </Modal>
      )}
    </div>
  );
}
