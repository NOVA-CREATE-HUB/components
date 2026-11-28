import { z } from "zod";
import type { ReactElement } from "react";

/**
 * Tags a component for slot detection (`child.type.componentId`) and returns
 * the same component. Called as `/* @__PURE__ *\/ withComponentId(...)` in
 * place of a top-level `X.componentId = "X"` assignment, which bundlers treat
 * as a side effect and so keep `X` in apps that never use it.
 */
export function withComponentId<T extends object>(component: T, id: string): T {
  return Object.assign(component, { componentId: id });
}

const componentIdentitySchema = z.object({ componentId: z.string().optional() });

export function componentIdentity(type: ReactElement["type"]): string | undefined {
  if (type instanceof Function) {
    if (!("componentId" in type)) return undefined;
    const id = z.string().safeParse(type.componentId);

    return id.success ? id.data : undefined;
  }

  const identity = componentIdentitySchema.safeParse(type);

  return identity.success ? identity.data.componentId : undefined;
}
