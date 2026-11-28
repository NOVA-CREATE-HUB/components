import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type ReactElement,
} from "react";
import type {
  StepLabelProps,
  StepProps,
  StepState,
  StepperProps,
} from "../../types/stepper";
import { cn } from "../../utils/cn";
import { StepperContext, useStepperContext } from "./StepperContext";
import "./styles/stepper.css";

function StepCheck({ className }: { className?: string }) {
  return (
    <svg
      className={cn("nova-stepper__check", className)}
      width="14"
      height="14"
      viewBox="0 0 14 14"
      aria-hidden="true"
    >
      <path
        d="M2 7.5L5.5 11L12 3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const StepperRoot = /* @__PURE__ */ forwardRef<HTMLOListElement, StepperProps>(function Stepper(
  {
    value,
    variant = "default",
    size,
    connectors = true,
    clickable = false,
    onValueChange,
    doneLabel,
    classNames,
    className,
    children,
    ...props
  },
  ref,
) {
  const steps = Children.toArray(children).filter(
    (child): child is ReactElement<StepProps> =>
      isValidElement(child) && child.type === Step,
  );

  const contextValue = { value, variant, connectors, doneLabel, clickable, onValueChange };

  return (
    <StepperContext.Provider value={contextValue}>
      <ol
        ref={ref}
        className={cn(
          "nova-stepper",
          variant === "workflow" && "nova-stepper--workflow",
          size && `nova-stepper--${size} nova-stepper--${size}`,
          !connectors && "nova-stepper--bare",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {steps.map((step, index) =>
          cloneElement(step, {
            __isLast: index === steps.length - 1,
            key: step.key ?? `nova-step-${index}`,
          }),
        )}
      </ol>
    </StepperContext.Provider>
  );
});

export const Step = /* @__PURE__ */ forwardRef<HTMLLIElement, StepProps>(function Step(
  {
    value,
    disabled = false,
    icon,
    description,
    doneLabel: stepDoneLabel,
    classNames,
    className,
    children,
    __isLast = false,
    ...props
  },
  ref,
) {
  const {
    value: current,
    variant,
    connectors,
    doneLabel,
    clickable,
    onValueChange,
  } = useStepperContext();

  const workflow = variant === "workflow";

  const state: StepState =
    value < current ? "complete" : value === current ? "active" : "upcoming";

  const isComplete = state === "complete";
  const isActive = state === "active";
  const canClick = clickable && !disabled;

  // A workflow step with an icon shows it in the marker for every state; the
  // fill and ring say how far along it is. Without an icon it falls back to
  // the number and check.
  const iconMarker = workflow && icon != null;

  const marker = (
    <span className={cn("nova-stepper__marker", classNames?.marker)}>
      {iconMarker ? (
        <span aria-hidden className="nova-stepper__icon">
          {icon}
        </span>
      ) : (
        <>
          <span
            className={cn(
              "nova-stepper__number",
              isComplete && "nova-stepper__number--hidden",
              classNames?.number,
            )}
            aria-hidden={isComplete}
          >
            {value}
          </span>
          {isComplete ? <StepCheck className={classNames?.check} /> : null}
        </>
      )}
    </span>
  );

  const subtext = workflow && isComplete ? (stepDoneLabel ?? doneLabel) : description;
  const hasText = workflow || description != null;

  const text = hasText ? (
    <span className="nova-stepper__text">
      {children}
      {subtext != null && subtext !== false ? (
        <span
          key={isComplete ? "done" : "description"}
          className={cn("nova-stepper__description", classNames?.description)}
        >
          {subtext}
        </span>
      ) : null}
    </span>
  ) : (
    children
  );

  return (
    <li
      ref={ref}
      // When the step is clickable the button carries aria-current instead, so
      // the state is announced on the element that actually takes focus. A
      // static step has no such element, so it stays on the <li>.
      aria-current={isActive && !canClick ? "step" : undefined}
      className={cn(
        "nova-stepper__item",
        `nova-stepper__item--${state} nova-stepper__item--${state}`,
        disabled && "nova-stepper__item--disabled",
        canClick && "nova-stepper__item--clickable",
        classNames?.root,
        className,
      )}
      {...props}
    >
      {canClick ? (
        <button
          type="button"
          className={cn("nova-stepper__button", classNames?.button)}
          onClick={() => onValueChange?.(value)}
          aria-label={`Go to step ${value}`}
          // On the button, not the <li>: tab focus lands here, and a current
          // step announced on a wrapper the user never reaches is not announced.
          aria-current={isActive ? "step" : undefined}
        >
          {marker}
          {text}
        </button>
      ) : (
        <>
          {marker}
          {text}
        </>
      )}
      {!__isLast && connectors ? (
        <span
          className={cn("nova-stepper__connector", classNames?.connector)}
          aria-hidden="true"
        >
          <span className="nova-stepper__connector-track" aria-hidden="true" />
          <span
            className={cn(
              "nova-stepper__connector-fill",
              isComplete && "nova-stepper__connector-fill--visible",
            )}
            aria-hidden="true"
          />
        </span>
      ) : null}
    </li>
  );
});

export const StepLabel = /* @__PURE__ */ forwardRef<HTMLSpanElement, StepLabelProps>(
  function StepLabel({ classNames, className, children, ...props }, ref) {
    return (
      <span
        ref={ref}
        className={cn("nova-stepper__label", classNames?.root, className)}
        {...props}
      >
        {children}
      </span>
    );
  },
);


export const Stepper = /* @__PURE__ */ Object.assign(StepperRoot, {
  Step,
  StepLabel,
});
