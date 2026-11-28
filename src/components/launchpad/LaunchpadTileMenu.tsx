import { DotsThreeIcon } from "@phosphor-icons/react/ssr";
import { useCallback } from "react";
import { focusFirstMenuItem, handleMenuKeyDown } from "../../utils/menuKeyboard";
import { Popover, PopoverContent, PopoverPortal, PopoverTrigger } from "../popover/Popover";
import "../popover/styles/actions-menu.css";

const MENU_LABEL = "Arrange";

const MOVE_LEFT_LABEL = "Move left";

const MOVE_RIGHT_LABEL = "Move right";

const MOVE_TO_FOLDER_LABEL = "Move to folder";

/** A place a system can be moved into: a folder, or another system that becomes a folder with it. */
export interface LaunchpadDestination {
  id: string;
  /** What the menu item reads, such as "Finance" for a folder or "New folder with Payroll" for a system. */
  label: string;
}

export interface LaunchpadTileMenuProps {
  /** The tile's name, so the trigger reads "Arrange Payroll". */
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  /** Folders and systems this tile can join. Empty for a folder, which never goes into another. */
  destinations: readonly LaunchpadDestination[];
  onMove: (step: -1 | 1) => void;
  onMoveTo: (destinationId: string) => void;
  /** Where focus goes when the menu closes: the tile, wherever it now sits. */
  onRestoreFocus: () => void;
}

/**
 * The single-pointer way to arrange a tile (WCAG 2.5.7): move it a place left or right, or into a folder, with no
 * dragging. Keyboard readers open it from the tile with the Menu key or Shift+F10, so the trigger is out of the tab
 * order.
 */
export function LaunchpadTileMenu({ name, open, onOpenChange, canMoveLeft, canMoveRight, destinations, onMove, onMoveTo, onRestoreFocus }: LaunchpadTileMenuProps) {
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  const handleOpenAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
    focusFirstMenuItem(event.currentTarget);
  }, []);

  const handleCloseAutoFocus = useCallback(
    (event: Event) => {
      event.preventDefault();
      onRestoreFocus();
    },
    [onRestoreFocus],
  );

  const choose = useCallback(
    (action: () => void) => {
      onOpenChange(false);
      action();
    },
    [onOpenChange],
  );

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger className="nova-launchpad__tile-menu" aria-label={`${MENU_LABEL} ${name}`} aria-haspopup="menu" tabIndex={-1}>
        <DotsThreeIcon size={14} weight="bold" aria-hidden />
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent
          className="nova-table__actions-menu nova-launchpad__tile-menu-list"
          role="menu"
          aria-label={`${MENU_LABEL} ${name}`}
          side="bottom"
          align="end"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={handleOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
          onKeyDown={(event) => handleMenuKeyDown(event, close)}
        >
          {canMoveLeft ? (
            <button type="button" role="menuitem" tabIndex={-1} className="nova-table__actions-item" onClick={() => choose(() => onMove(-1))}>
              {MOVE_LEFT_LABEL}
            </button>
          ) : null}
          {canMoveRight ? (
            <button type="button" role="menuitem" tabIndex={-1} className="nova-table__actions-item" onClick={() => choose(() => onMove(1))}>
              {MOVE_RIGHT_LABEL}
            </button>
          ) : null}
          {destinations.length > 0 ? (
            <div role="group" aria-label={MOVE_TO_FOLDER_LABEL} className="nova-table__actions-group">
              {canMoveLeft || canMoveRight ? <div role="separator" className="nova-table__actions-separator" /> : null}
              <div className="nova-table__actions-section-label" aria-hidden="true">
                {MOVE_TO_FOLDER_LABEL}
              </div>
              {destinations.map((destination) => (
                <button
                  key={destination.id}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className="nova-table__actions-item"
                  onClick={() => choose(() => onMoveTo(destination.id))}
                >
                  {destination.label}
                </button>
              ))}
            </div>
          ) : null}
        </PopoverContent>
      </PopoverPortal>
    </Popover>
  );
}
