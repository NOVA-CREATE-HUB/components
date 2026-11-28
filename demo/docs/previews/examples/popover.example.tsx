import { CopyIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react/ssr";
import {
  Button,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@nova-create-hub/components";

const menuItems = [
  { label: "Edit", icon: PencilSimpleIcon, destructive: false },
  { label: "Duplicate", icon: CopyIcon, destructive: false },
  { label: "Delete", icon: TrashIcon, destructive: true },
] as const;

export function PopoverExample() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="secondary">Actions</Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={4}
        className="nova-popover--menu"
      >
        <div className="nova-popover__menu" role="menu">
          {menuItems.map(({ label, icon: Icon, destructive }) => (
            <PopoverClose asChild key={label}>
              <button
                type="button"
                className={[
                  "nova-popover__menu-item",
                  destructive ? "nova-popover__menu-item--destructive" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                role="menuitem"
              >
                <Icon size={16} aria-hidden />
                {label}
              </button>
            </PopoverClose>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
