import { InfoIcon } from "@phosphor-icons/react/ssr";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  PhoneNumberInput,
  Tooltip,
} from "@nova-create-hub/components";

function OptionalLabel() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      Phone Number <span style={{ fontWeight: 400 }}>(Optional)</span>
      <Tooltip content="We'll only use this to reach you about your application.">
        {/* The trigger is a real button so it can take focus and carry the
            tooltip's ARIA; an icon on its own can do neither. */}
        <button
          type="button"
          aria-label="Why we ask for a phone number"
          style={{ display: "inline-flex", padding: 0, border: 0, background: "none", color: "var(--nova-text-secondary)", cursor: "help" }}
        >
          <InfoIcon size={14} aria-hidden />
        </button>
      </Tooltip>
    </span>
  );
}

function Hint({ children }: { children: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <InfoIcon size={14} style={{ flexShrink: 0 }} />
      {children}
    </span>
  );
}

export function PhoneNumberInputFieldExample() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: 360 }}>
      <Field>
        <FieldLabel>
          <OptionalLabel />
        </FieldLabel>
        <FieldControl>
          <PhoneNumberInput />
        </FieldControl>
        <FieldDescription>
          <Hint>This is a hint text to help user.</Hint>
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel>
          <OptionalLabel />
        </FieldLabel>
        <FieldControl>
          <PhoneNumberInput value="+18020000000" onChange={() => {}} />
        </FieldControl>
        <FieldDescription>
          <Hint>This is a hint text to help user.</Hint>
        </FieldDescription>
      </Field>

      <Field invalid>
        <FieldLabel>
          <OptionalLabel />
        </FieldLabel>
        <FieldControl>
          <PhoneNumberInput invalid value="+18020000000" onChange={() => {}} />
        </FieldControl>
        <FieldError>
          <Hint>This is a hint text to help user.</Hint>
        </FieldError>
      </Field>

      <Field>
        <FieldLabel>
          <OptionalLabel />
        </FieldLabel>
        <FieldControl>
          <PhoneNumberInput disabled />
        </FieldControl>
        <FieldDescription>
          <Hint>This is a hint text to help user.</Hint>
        </FieldDescription>
      </Field>
    </div>
  );
}
