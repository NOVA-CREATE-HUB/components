import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { ButtonList } from "@nova-create-hub/components";

export function ButtonListExample() {
  return (
    <div style={{ display: "grid", gap: 24, width: "100%", maxWidth: 440 }}>
      <ButtonList
        actions={[
          { label: "Back", leadingIcon: <ArrowLeftIcon />, trailingIcon: <ArrowRightIcon /> },
          { label: "Continue", leadingIcon: <ArrowLeftIcon />, trailingIcon: <ArrowRightIcon /> },
        ]}
      />
      <ButtonList align="end" divider={false} actions={[{ label: "Cancel" }, { label: "Apply" }]} />
    </div>
  );
}
