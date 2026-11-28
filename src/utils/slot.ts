import {
  cloneElement,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type Ref,
} from "react";

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (ref instanceof Function) {
    ref(value);

    return;
  }

  if (ref) {
    ref.current = value;
  }
}

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (value: T | null) => {
    refs.forEach((ref) => {
      if (ref) {
        setRef(ref, value);
      }
    });
  };
}

export interface SlotProps extends HTMLAttributes<HTMLElement> {
  children?: ReactElement;
  ref?: Ref<HTMLElement>;
}

export function Slot({ children, className, ref, ...props }: SlotProps) {
  if (!isValidElement<SlotProps>(children)) {
    return null;
  }

  const childProps = children.props;

  const mergedClassName = [className, childProps.className].filter(Boolean).join(" ");

  return cloneElement(children, {
    ...childProps,
    ...props,
    className: mergedClassName || undefined,
    ref: mergeRefs(ref, childProps.ref),
  });
}
