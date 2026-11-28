import { Button, Popup } from "@nova-create-hub/components";
import { useCallback, useState } from "react";
import { POPUP_LONG_TITLE as COPY } from "./popup-long-title.labels";

export function PopupLongTitleExample() {
  const [active, setActive] = useState<"plain" | "actions" | null>(null);
  const openPlain = useCallback(() => setActive("plain"), []);
  const openActions = useCallback(() => setActive("actions"), []);
  const close = useCallback(() => setActive(null), []);

  return (
    <>
      <Button variant="secondary" onClick={openPlain}>{COPY.open}</Button>
      <Popup
        open={active === "plain"}
        onOpenChange={close}
        title={COPY.title}
        description={COPY.description}
      />
      <Button variant="secondary" onClick={openActions}>{COPY.openWithActions}</Button>
      <Popup
        open={active === "actions"}
        onOpenChange={close}
        title={COPY.title}
        description={COPY.description}
        headerActions={<Button size="sm" variant="outline" onClick={close}>{COPY.done}</Button>}
      />
    </>
  );
}
