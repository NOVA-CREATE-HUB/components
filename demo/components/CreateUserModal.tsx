import { ArrowLeftIcon, ArrowRightIcon, ClipboardTextIcon, PhoneIcon, ShieldIcon, UserIcon, UserPlusIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Button,
  Dropdown,
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
  Form,
  FormField,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  Stepper,
} from "@nova-create-hub/components";
import { demoUserRoles } from "demo/data/demoUsers";

const step1Schema = z.object({
  name: z.string().min(1, "Full name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
});

const step2Schema = z.object({
  phone: z.string().min(1, "Phone number is required"),
  department: z.string().min(1, "Department is required"),
});

const step3Schema = z.object({
  role: z.string().min(1, "Select a role"),
  status: z.string().min(1, "Select a status"),
});

const fullSchema = step1Schema.merge(step2Schema).merge(step3Schema);

export type CreateUserValues = z.infer<typeof fullSchema>;

const statusOptions = [
  { value: "Active", label: "Active" },
  { value: "Pending", label: "Pending" },
  { value: "Inactive", label: "Inactive" },
];

const STEPS = [
  { title: "Personal info", description: "Name and email", icon: <UserIcon /> },
  { title: "Contact details", description: "Phone and department", icon: <PhoneIcon /> },
  { title: "Role", description: "Access and status", icon: <ShieldIcon /> },
  { title: "Review", description: "Check and create", icon: <ClipboardTextIcon /> },
];

const SCHEMAS = [step1Schema, step2Schema, step3Schema];

const EMPTY: CreateUserValues = {
  name: "",
  email: "",
  phone: "",
  department: "",
  role: "",
  status: "Active",
};

interface CreateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (values: CreateUserValues) => void;
}

/** Create-user form as a Modal, with the workflow Stepper showing the steps. */
export function CreateUserModal({ open, onOpenChange, onCreate }: CreateUserModalProps) {
  const [step, setStep] = useState(1);

  const form = useForm<CreateUserValues>({
    resolver: zodResolver(fullSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });

  const values = form.watch();

  const validateStep = useCallback(
    async (s: number) => {
      const schema = SCHEMAS[s - 1];

      if (!schema) return true;

      // SAFETY: the step schema uses only fields from the schema that infers CreateUserValues.
      return form.trigger(Object.keys(schema.shape) as (keyof CreateUserValues)[]);
    },
    [form],
  );

  const goTo = useCallback(
    async (target: number) => {
      // Going back is always allowed; going forward needs the current step valid.
      if (target < step || (await validateStep(step))) setStep(target);
    },
    [step, validateStep],
  );

  const handleOpenChange = useCallback(
    (next: boolean) => {
      onOpenChange(next);

      if (!next) {
        form.reset(EMPTY);
        setStep(1);
      }
    },
    [form, onOpenChange],
  );

  const handleCreate = useCallback(async () => {
    if (await form.trigger()) {
      onCreate(form.getValues());
      handleOpenChange(false);
    }
  }, [form, handleOpenChange, onCreate]);

  const review: [string, [string, string][]][] = [
    ["Personal info", [["Name", values.name], ["Email", values.email]]],
    ["Contact details", [["Phone", values.phone], ["Department", values.department]]],
    ["Role", [["Role", values.role], ["Status", values.status]]],
  ];

  return (
    <Modal open={open} onOpenChange={handleOpenChange}>
        <ModalContent showCloseButton size="max">
          <ModalHeader>
            <ModalTitle>Create user</ModalTitle>
            <ModalDescription>Set up a new member account with a role and status.</ModalDescription>
          </ModalHeader>
          <ModalBody>
            <div className="create-user-stepper">
              <Stepper variant="workflow" aria-label="Create user steps" value={step} clickable onValueChange={goTo}>
                {STEPS.map((item, index) => (
                  <Stepper.Step
                    key={item.title}
                    value={index + 1}
                    icon={item.icon}
                    description={item.description}
                  >
                    <Stepper.StepLabel>{item.title}</Stepper.StepLabel>
                  </Stepper.Step>
                ))}
              </Stepper>
            </div>

            <Form {...form}>
              {step === 1 ? (
                <div className="create-user-form__fields">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field, fieldState }) => (
                      <Field invalid={!!fieldState.error}>
                        <FieldLabel>Full name</FieldLabel>
                        <FieldControl>
                          <Input placeholder="Ama Serwaa" {...field} />
                        </FieldControl>
                        <FieldError>{fieldState.error?.message}</FieldError>
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field, fieldState }) => (
                      <Field invalid={!!fieldState.error}>
                        <FieldLabel>Email</FieldLabel>
                        <FieldControl>
                          <Input type="email" placeholder="ama@novacreatehub.com" {...field} />
                        </FieldControl>
                        <FieldError>{fieldState.error?.message}</FieldError>
                      </Field>
                    )}
                  />
                </div>
              ) : null}

              {step === 2 ? (
                <div className="create-user-form__fields">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field, fieldState }) => (
                      <Field invalid={!!fieldState.error}>
                        <FieldLabel>Phone number</FieldLabel>
                        <FieldControl>
                          <Input placeholder="+233 24 123 4567" {...field} />
                        </FieldControl>
                        <FieldError>{fieldState.error?.message}</FieldError>
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="department"
                    render={({ field, fieldState }) => (
                      <Field invalid={!!fieldState.error}>
                        <FieldLabel>Department</FieldLabel>
                        <FieldControl>
                          <Input placeholder="e.g. Information Technology" {...field} />
                        </FieldControl>
                        <FieldError>{fieldState.error?.message}</FieldError>
                      </Field>
                    )}
                  />
                </div>
              ) : null}

              {step === 3 ? (
                <div className="create-user-form__fields">
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field, fieldState }) => (
                      <Field invalid={!!fieldState.error}>
                        <FieldLabel>Role</FieldLabel>
                        <FieldControl>
                          <Dropdown
                            aria-label="Role"
                            value={field.value || null}
                            onValueChange={(value) => field.onChange(value ?? "")}
                            options={demoUserRoles}
                            placeholder="Select a role"
                          />
                        </FieldControl>
                        <FieldError>{fieldState.error?.message}</FieldError>
                      </Field>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field, fieldState }) => (
                      <Field invalid={!!fieldState.error}>
                        <FieldLabel>Status</FieldLabel>
                        <FieldControl>
                          <Dropdown
                            aria-label="Status"
                            value={field.value || null}
                            onValueChange={(value) => field.onChange(value ?? "")}
                            options={statusOptions}
                            placeholder="Select status"
                          />
                        </FieldControl>
                        <FieldError>{fieldState.error?.message}</FieldError>
                      </Field>
                    )}
                  />
                </div>
              ) : null}

              {step === 4 ? (
                <div className="create-user-form__review">
                  {review.map(([heading, rows]) => (
                    <div key={heading} className="create-user-form__review-section">
                      <h4 className="create-user-form__review-heading">{heading}</h4>
                      {rows.map(([label, value]) => (
                        <div key={label} className="create-user-form__review-row">
                          <span className="create-user-form__review-label">{label}</span>
                          <span className="create-user-form__review-value">{value}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : null}
            </Form>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>
              <ArrowLeftIcon size={14} />
              Back
            </Button>
            {step < STEPS.length ? (
              <Button variant="primary" onClick={() => goTo(step + 1)}>
                Next
                <ArrowRightIcon size={14} />
              </Button>
            ) : (
              <Button variant="primary" onClick={handleCreate}>
                <UserPlusIcon size={14} />
                Create user
              </Button>
            )}
          </ModalFooter>
        </ModalContent>
    </Modal>
  );
}
