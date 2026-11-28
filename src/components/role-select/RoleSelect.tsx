import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Modal } from "../modal/Modal";
import { useInMenu } from "../../contexts/menu-item-context";
import type { Role, RoleSelectProps } from "../../types/role-select";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import "./styles/role-select.css";

export function RoleSelect({
  title,
  roles,
  selectedRole,
  onClickRole,
  noConfirm = false,
  className,
  style,
  noAnimate,
}: RoleSelectProps) {
  const [open, setOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const inMenu = useInMenu();

  const selected = roles.find((role) => role.id === selectedRole) ?? null;

  const handleSelect = (role: Role) => {
    if (role.disabled || role.id === selectedRole) return;
    setOpen(false);

    if (noConfirm) {
      onClickRole(role);

      return;
    }

    setPendingRole(role);
  };

  const handleConfirm = () => {
    if (pendingRole) {
      onClickRole(pendingRole);
    }

    setPendingRole(null);
  };

  const handleCancel = () => {
    setPendingRole(null);
  };

  return (
    <div className={cn("nova-role-select", className)} style={style}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="nova-role-select__trigger"
            {...(inMenu ? { role: "menuitem", tabIndex: -1, "aria-haspopup": "menu" as const } : {})}
          >
            <span className="nova-role-select__trigger-label">
              {title ?? "View as"}
            </span>
            <span className="nova-role-select__trigger-value">
              {selected?.icon && (
                <span className="nova-role-select__trigger-icon" aria-hidden>
                  {selected.icon}
                </span>
              )}
              <span className="nova-role-select__trigger-text">
                {selected?.name ?? "Select role"}
              </span>
              <CaretDownIcon size={16} aria-hidden />
            </span>
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className="nova-role-select__popover nova-float"
            {...noAnimateProps(noAnimate)}
            side="bottom"
            align="start"
            sideOffset={4}
            role="menu"
          >
            <ul className="nova-role-select__list">
              {roles.map((role) => {
                const isSelected = role.id === selectedRole;

                return (
                  <li key={role.id}>
                    <button
                      type="button"
                      className={cn(
                        "nova-role-select__item",
                        role.disabled && "nova-role-select__item--disabled",
                        isSelected && "nova-role-select__item--current",
                      )}
                      onClick={() => handleSelect(role)}
                      disabled={role.disabled}
                      aria-pressed={isSelected}
                      aria-current={isSelected || undefined}
                      aria-disabled={isSelected || undefined}
                    >
                      <span className="nova-role-select__item-content">
                        {role.icon && (
                          <span className="nova-role-select__item-icon" aria-hidden>
                            {role.icon}
                          </span>
                        )}
                        <span className="nova-role-select__name">
                          {role.name}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "nova-role-select__radio",
                          isSelected && "nova-role-select__radio--selected",
                        )}
                        aria-hidden
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Modal
        open={pendingRole !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRole(null);
        }}
        title="Confirm Role Switch"
        description={<>The session switches to the {pendingRole?.name} portal.</>}
        className="nova-role-select__confirm"
        classNames={{ overlay: "nova-role-select__confirm-overlay" }}
        actions={[
          { label: "Cancel", variant: "outline", onClick: handleCancel },
          { label: "Switch", onClick: handleConfirm },
        ]}
      />
    </div>
  );
}
