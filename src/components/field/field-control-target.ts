import type { ReactElement } from "react";

const FIELD_CONTROL = Symbol.for("@nova-create-hub/components/field-control");

/** Keep control identity across minification and separate package entries. */
export function markFieldControl<T extends ReactElement["type"]>(control: T): T {
  Object.defineProperty(control, FIELD_CONTROL, { value: true });

  return control;
}

export function isFieldControl(type: ReactElement["type"]): boolean {
  const control: object = Object(type);

  if (FIELD_CONTROL in control) return true;

  return "type" in control && isFieldControl(Object(control.type));
}
