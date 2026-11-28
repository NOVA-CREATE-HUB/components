import { EnvelopeSimpleIcon, EyeIcon, InfoIcon, UserIcon } from "@phosphor-icons/react/ssr";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Textarea,
} from "@nova-create-hub/components";

export function FieldExample() {
  return (
    <div style={{ display: "grid", gap: 16, maxWidth: 420 }}>
      <Field>
        <FieldLabel optional>Name</FieldLabel>
        <FieldControl>
          <Input
            placeholder="Placeholder text..."
            leadingIcon={<UserIcon weight="regular" />}
            trailingIcon={<InfoIcon weight="fill" />}
          />
        </FieldControl>
        <FieldDescription>This is a hint text to help user.</FieldDescription>
      </Field>

      <Field>
        <FieldLabel>Email</FieldLabel>
        <FieldControl>
          <Input
            type="email"
            defaultValue="hello@example.com"
            leadingIcon={<EnvelopeSimpleIcon weight="regular" />}
          />
        </FieldControl>
        <FieldDescription>We will never share your email.</FieldDescription>
      </Field>

      <Field invalid>
        <FieldLabel>Password</FieldLabel>
        <FieldControl>
          <Input
            type="password"
            defaultValue="secret-value"
            trailingIcon={<EyeIcon weight="regular" />}
          />
        </FieldControl>
        <FieldError>Use at least 12 characters.</FieldError>
      </Field>

      <Field>
        <FieldLabel>Employee ID</FieldLabel>
        <FieldControl>
          <Input
            disabled
            placeholder="Placeholder text..."
            leadingIcon={<UserIcon weight="regular" />}
          />
        </FieldControl>
        <FieldDescription>This is a hint text to help user.</FieldDescription>
      </Field>

      <Field>
        <FieldLabel>Message</FieldLabel>
        <FieldControl>
          <Textarea rows={4} placeholder="How can we help?" />
        </FieldControl>
      </Field>
    </div>
  );
}
