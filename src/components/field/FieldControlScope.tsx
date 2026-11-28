import { Fragment, useLayoutEffect, useRef } from "react";
import type { ReactElement } from "react";
import { Slot } from "../../utils/slot";

const WIDGET_ROLES = ["textbox", "searchbox", "combobox", "listbox", "spinbutton", "slider", "switch", "checkbox", "radio", "radiogroup", "button"];

const NATIVE_CONTROLS = "input:not([type='hidden']),select,textarea,button";

const CONTROL_SELECTOR = [NATIVE_CONTROLS, ...WIDGET_ROLES.map((role) => `[role~='${role}']`)].join(",");

export function hasWidgetRole(role?: string): boolean {
  return role?.split(/\s+/).some((value) => WIDGET_ROLES.includes(value)) ?? false;
}

interface FieldControlScopeProps {
  id: string;
  labelId?: string;
  invalid: boolean;
  describedBy: string;
  onRenderTargetMismatch: (mismatch: boolean) => void;
  className?: string;
  children: ReactElement;
}

export function mergeFieldIds(...values: Array<string | null | undefined>): string | null {
  return [...new Set(values.flatMap((value) => value?.split(/\s+/).filter(Boolean) ?? []))].join(" ") || null;
}

function setAttribute(element: Element, name: string, value: string | null) {
  if (element.getAttribute(name) === value) return;

  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

function controlAttribute(element: Element, name: string, resolve: (original: string | null) => string | null) {
  let original = element.getAttribute(name);
  let applied = original;

  return {
    sync() {
      const current = element.getAttribute(name);

      if (current !== applied) original = current;
      applied = resolve(original);
      setAttribute(element, name, applied);
    },
    restore() {
      if (element.getAttribute(name) === applied) setAttribute(element, name, original);
    },
  };
}

export function FieldControlScope({ id, labelId, invalid, describedBy, onRenderTargetMismatch, className, children }: FieldControlScopeProps) {
  const scope = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = scope.current;

    if (!root) return;

    let current: Element | undefined;
    let attributes: ReturnType<typeof controlAttribute>[] = [];

    const assignControl = () => {
      // Read rendered controls: component names and memo/forwardRef wrappers do not survive every build.
      const target = Array.from(root.querySelectorAll(CONTROL_SELECTOR)).find((element) => {
        if (element.closest("[data-nova-field-scope]") !== root || element.closest(".nova-field") !== root.closest(".nova-field")) return false;

        const excluded = element.closest("[aria-hidden='true'],[hidden],[role='toolbar']");
        const composite = element.closest("[data-nova-field-composite]");

        if (composite && root.contains(composite) && !element.hasAttribute("data-nova-field-main")) return false;

        return !excluded || !root.contains(excluded);
      });

      if (target !== current) {
        attributes.forEach((attribute) => attribute.restore());
        current = target;
        attributes = [];

        if (target) {
          attributes = [
            controlAttribute(target, "id", () => id),
            controlAttribute(target, "aria-invalid", (original) => invalid ? "true" : original),
            controlAttribute(target, "aria-describedby", (original) => mergeFieldIds(original, describedBy)),
          ];

          if (!target.matches(NATIVE_CONTROLS) && labelId) {
            attributes.push(controlAttribute(target, "aria-labelledby", (original) => original || (target.getAttribute("aria-label") ? null : labelId)));
          }
        }
      }

      for (const element of root.querySelectorAll("[id]")) {
        if (element !== target && element.id === id && element.closest("[data-nova-field-scope]") === root && element.closest(".nova-field") === root.closest(".nova-field")) {
          onRenderTargetMismatch(true);
          element.removeAttribute("id");
        }
      }

      attributes.forEach((attribute) => attribute.sync());
    };

    assignControl();
    const observer = new MutationObserver(assignControl);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["role", "hidden", "aria-hidden", "type", "id", "aria-invalid", "aria-describedby", "aria-labelledby", "aria-label"] });

    return () => {
      observer.disconnect();
      attributes.forEach((attribute) => attribute.restore());
    };
  }, [id, labelId, invalid, describedBy, onRenderTargetMismatch, children]);

  if (children.type === Fragment) {
    return <span ref={scope} data-nova-field-scope="" className={["nova-field__control-scope", className].filter(Boolean).join(" ")}>{children}</span>;
  }

  return <Slot ref={scope} data-nova-field-scope="" className={className}>{children}</Slot>;
}
