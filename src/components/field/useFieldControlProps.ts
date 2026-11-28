import { useContext, useMemo } from "react";
import type { AriaAttributes } from "react";
import { FieldContext } from "./FieldContext";

interface FieldControlInput {
  id?: string;
  invalid?: boolean;
  ariaInvalid?: AriaAttributes["aria-invalid"];
  ariaDescribedBy?: string;
}

export function useFieldControlProps({ id, invalid, ariaInvalid, ariaDescribedBy }: FieldControlInput) {
  const field = useContext(FieldContext);
  const resolvedInvalid = ariaInvalid ?? ((invalid ?? field?.invalid) || undefined);

  const describedBy = useMemo(() => {
    const sources = [ariaDescribedBy, field?.hasDescription ? field.descriptionId : undefined, field?.hasError ? field.errorId : undefined];

    return [...new Set(sources.flatMap((source) => source?.split(/\s+/).filter(Boolean) ?? []))].join(" ") || undefined;
  }, [ariaDescribedBy, field]);

  return {
    id,
    labelId: field?.labelId,
    ariaInvalid: resolvedInvalid,
    isInvalid: resolvedInvalid !== undefined && resolvedInvalid !== false && resolvedInvalid !== "false",
    describedBy,
  };
}
