import { Children, Fragment, cloneElement, isValidElement, useId, useLayoutEffect, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import type {
  FieldControlProps,
  FieldDescriptionProps,
  FieldErrorProps,
  FieldLabelProps,
  FieldProps,
} from "../../types/field";
import { cn } from "../../utils/cn";
import { Slot } from "../../utils/slot";
import { FieldContext, useFieldContext } from "./FieldContext";
import { FieldControlScope, hasWidgetRole, mergeFieldIds } from "./FieldControlScope";
import { isFieldControl } from "./field-control-target";
import "./styles/field.css";

export function Field({
  invalid = false,
  classNames,
  className,
  children,
  ...props
}: FieldProps) {
  const generatedId = useId();
  const id = generatedId.replace(/:/g, "");
  const [labelId, setLabelId] = useState<string>();
  const [hasDescription, setHasDescription] = useState(false);
  const [hasError, setHasError] = useState(false);
  const parts = fieldParts(children, id);
  const resolvedLabelId = parts.labelId ?? labelId;
  const described = parts.hasDescription || hasDescription;
  const errored = parts.hasError || hasError;

  const contextValue = useMemo(
    () => ({
      id,
      labelId: resolvedLabelId,
      descriptionId: `${id}-description`,
      errorId: `${id}-error`,
      invalid,
      hasDescription: described,
      hasError: errored,
      setLabelId,
      setHasDescription,
      setHasError,
    }),
    [described, errored, id, invalid, resolvedLabelId],
  );

  return (
    <FieldContext.Provider value={contextValue}>
      <div
        className={cn("nova-field", invalid && "nova-field--invalid", classNames?.root, className)}
        {...props}
      >
        {children}
      </div>
    </FieldContext.Provider>
  );
}

export function FieldLabel({
  id: providedId,
  optional,
  required,
  classNames,
  className,
  children,
  ...props
}: FieldLabelProps) {
  const { id, setLabelId } = useFieldContext();
  const labelId = providedId ?? `${id}-label`;

  useLayoutEffect(() => {
    setLabelId(labelId);

    return () => setLabelId(undefined);
  }, [labelId, setLabelId]);

  return (
    <label
      id={labelId}
      htmlFor={id}
      className={cn("nova-field__label", classNames?.label, className)}
      {...props}
    >
      {children}
      {required ? (
        <span className={cn("nova-field__required", classNames?.required)} aria-hidden="true">
          *
        </span>
      ) : null}
      {optional ? (
        <span className={cn("nova-field__optional", classNames?.optional)}>
          {optional === true ? "(Optional)" : optional}
        </span>
      ) : null}
    </label>
  );
}

export function FieldDescription({
  classNames,
  className,
  children,
  ...props
}: FieldDescriptionProps) {
  const { descriptionId, setHasDescription } = useFieldContext();

  useLayoutEffect(() => {
    if (!children) {
      return;
    }

    setHasDescription(true);

    return () => {
      setHasDescription(false);
    };
  }, [children, setHasDescription]);

  if (!children) {
    return null;
  }

  return (
    <p
      id={descriptionId}
      className={cn("nova-field__description", classNames?.description, className)}
      {...props}
    >
      <WarningCircleIcon size={16} weight="fill" aria-hidden="true" className="nova-field__hint-icon" />
      <span>{children}</span>
    </p>
  );
}

export function FieldError({
  classNames,
  className,
  children,
  ...props
}: FieldErrorProps) {
  const { errorId, setHasError } = useFieldContext();

  useLayoutEffect(() => {
    if (!children) {
      return;
    }

    setHasError(true);

    return () => {
      setHasError(false);
    };
  }, [children, setHasError]);

  if (!children) {
    return null;
  }

  return (
    <p
      id={errorId}
      role="alert"
      className={cn("nova-field__error", classNames?.error, className)}
      {...props}
    >
      <WarningCircleIcon size={16} weight="fill" aria-hidden="true" className="nova-field__hint-icon" />
      <span>{children}</span>
    </p>
  );
}

interface ControlChildren {
  children?: ReactNode;
  id?: string;
  role?: string;
  type?: string;
  hidden?: boolean;
  "aria-hidden"?: boolean | "true" | "false";
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const CONTROL_CONTAINERS = new Set<ReactElement["type"]>([Fragment, "div", "span", "section", "fieldset", "article", "header", "footer", "main", "aside", "p", "ul", "ol", "li", "label"]);

interface FieldParts {
  labelId?: string;
  hasDescription: boolean;
  hasError: boolean;
}

function fieldParts(children: ReactNode, id: string): FieldParts {
  const parts: FieldParts = { hasDescription: false, hasError: false };

  Children.forEach(children, (child) => {
    if (!isValidElement<ControlChildren>(child) || child.type === Field || child.type === FieldControl) return;

    if (child.type === FieldLabel) parts.labelId = child.props.id ?? `${id}-label`;
    else if (child.type === FieldDescription) parts.hasDescription = Boolean(child.props.children);
    else if (child.type === FieldError) parts.hasError = Boolean(child.props.children);
    else if (child.type === Fragment || String(child.type) === child.type) {
      const nested = fieldParts(child.props.children, id);
      parts.labelId ??= nested.labelId;
      parts.hasDescription ||= nested.hasDescription;
      parts.hasError ||= nested.hasError;
    }
  });

  return parts;
}

interface FieldAttributes {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

interface AssignedControl {
  children: ReactNode;
  status: "unassigned" | "assigned" | "deferred";
}

function cloneWithChildren(element: ReactElement<ControlChildren>, children: ReactNode) {
  if (Array.isArray(children)) return cloneElement(element, undefined, ...children);

  return cloneElement(element, undefined, children);
}

function assignRenderedControl(children: ReactNode, attributes: FieldAttributes, labelId?: string): AssignedControl {
  let status: AssignedControl["status"] = "unassigned";

  const assign = (child: ReactNode): ReactNode => {
    if (Array.isArray(child)) return child.map(assign);

    if (status !== "unassigned" || !isValidElement<ControlChildren>(child) || child.type === Field || child.type === FieldControl) return child;

    if (child.props.hidden || child.props["aria-hidden"] === true || child.props["aria-hidden"] === "true" || child.props.role === "toolbar") return child;

    const native = child.type === "input" ? child.props.type !== "hidden" : child.type === "select" || child.type === "textarea" || child.type === "button";
    const widget = hasWidgetRole(child.props.role);

    if (native || widget || isFieldControl(child.type)) {
      status = "assigned";

      return cloneElement(child, {
        ...attributes,
        "aria-describedby": mergeFieldIds(child.props["aria-describedby"], attributes["aria-describedby"]) || undefined,
        "aria-labelledby": widget ? mergeFieldIds(labelId, child.props["aria-labelledby"]) || undefined : child.props["aria-labelledby"],
      });
    }

    if (child.type !== Fragment && String(child.type) !== child.type) {
      if (Children.toArray(child.props.children).some(isValidElement)) status = "deferred";

      return child;
    }

    const nested = assignRenderedControl(child.props.children, attributes, labelId);
    status = nested.status;

    return status === "assigned" ? cloneWithChildren(child, nested.children) : child;
  };

  // Children.map rewrites keys; keep the caller's arrays and single-child shape.
  let next: ReactNode;

  if (Array.isArray(children)) next = children.map(assign);
  else if (isValidElement(children)) next = assign(children);
  else {
    const nodes: ReactNode[] = [];

    Children.forEach(children, (child) => nodes.push(assign(child)));
    next = nodes;
  }

  return { children: next, status };
}

export function FieldControl({ classNames, className, children }: FieldControlProps) {
  const { id, labelId, descriptionId, errorId, invalid, hasDescription, hasError } =
    useFieldContext();

  const [renderTargetMismatch, setRenderTargetMismatch] = useState(false);

  const describedBy = [
    hasDescription ? descriptionId : null,
    hasError ? errorId : null,
  ]
    .filter(Boolean)
    .join(" ");

  const child = isValidElement<ControlChildren>(children) ? children : undefined;
  const widget = hasWidgetRole(child?.props.role);

  const attributes: FieldAttributes = {
    id,
    "aria-describedby": describedBy || undefined,
  };

  if (invalid) attributes["aria-invalid"] = true;

  if (child && CONTROL_CONTAINERS.has(child.type) && !widget) {
    const control = renderTargetMismatch
      ? child
      : cloneWithChildren(child, assignRenderedControl(child.props.children, attributes, labelId).children);

    return (
      <FieldControlScope id={id} labelId={labelId} invalid={invalid} describedBy={describedBy} onRenderTargetMismatch={setRenderTargetMismatch} className={cn(classNames?.control, className)}>
        {control}
      </FieldControlScope>
    );
  }

  return (
    <Slot
      {...attributes}
      aria-labelledby={widget ? mergeFieldIds(labelId, child?.props["aria-labelledby"]) || undefined : child?.props["aria-labelledby"]}
      className={cn(classNames?.control, className)}
    >
      {child}
    </Slot>
  );
}
