import { CalendarPlusIcon, ClipboardTextIcon, HandIcon, TrayArrowDownIcon, UsersIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { Button, Card, Stepper } from "@nova-create-hub/components";

const STEPS = [
  { title: "Appeal transfers in", description: "From the Accreditation System", icon: <TrayArrowDownIcon /> },
  { title: "Registrar validates", description: "Completeness only", icon: <ClipboardTextIcon /> },
  { title: "Assigned automatically", description: "To the standing tribunal", icon: <UsersIcon /> },
  { title: "COI declarations", description: "Conflicted members step down", icon: <HandIcon /> },
  { title: "Hearing proposed", description: "Registrar proposes, Chair confirms", icon: <CalendarPlusIcon /> },
];

export function StepperWorkflowExample() {
  // Your own state machine: the step the record is on.
  const [current, setCurrent] = useState(2);
  const [opened, setOpened] = useState<number | null>(null);

  return (
    <Card style={{ width: "100%" }}>
      <Stepper
        variant="workflow"
        aria-label="Appeal workflow"
        value={current}
        clickable
        onValueChange={setOpened}
      >
        {STEPS.map((step, index) => (
          <Stepper.Step
            key={step.title}
            value={index + 1}
            icon={step.icon}
            description={step.description}
            // Only steps that are done or underway can be opened.
            disabled={index + 1 > current}
          >
            <Stepper.StepLabel>{step.title}</Stepper.StepLabel>
          </Stepper.Step>
        ))}
      </Stepper>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16 }}>
        <Button variant="outline" size="sm" disabled={current === 1} onClick={() => setCurrent((v) => v - 1)}>
          Back
        </Button>
        <Button size="sm" disabled={current > STEPS.length} onClick={() => setCurrent((v) => v + 1)}>
          Complete step
        </Button>
        <span style={{ marginLeft: 8, fontSize: 14 }}>
          {opened ? `Opened step ${opened}` : "Click a step to open it"}
        </span>
      </div>
    </Card>
  );
}
