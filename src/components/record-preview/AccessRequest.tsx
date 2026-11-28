import { LockKeyIcon } from "@phosphor-icons/react/ssr";
import {
  useCallback,
  useRef,
  useState,
  useEffect,
  useId,
  useMemo,
} from "react";
import type {
  RecordPreviewItem,
  RecordPreviewProps,
} from "../../types/record-preview";
import { Button } from "../button";
import { EmptyState } from "../empty-state";
import { Modal } from "../modal";
import { Textarea } from "../textarea";
import { RECORD_PREVIEW as COPY } from "./labels";

interface AccessRequestProps {
  item: RecordPreviewItem;
  recordId: string;
  onRequestAccess: RecordPreviewProps["onRequestAccess"];
}

export function AccessRequest({
  item,
  recordId,
  onRequestAccess,
}: AccessRequestProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const mounted = useRef(true);
  const submitting = useRef(false);
  const id = useId();

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const changeOpen = useCallback((value: boolean) => {
    if (!submitting.current) setOpen(value);
  }, []);

  const show = useCallback(() => changeOpen(true), [changeOpen]);
  const cancel = useCallback(() => changeOpen(false), [changeOpen]);

  const submit = useCallback(async () => {
    if (!onRequestAccess || !reason.trim() || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setFailed(false);

    try {
      await onRequestAccess({ item, recordId, reason: reason.trim() });

      if (mounted.current) {
        setSent(true);
        setOpen(false);
      }
    } catch {
      if (mounted.current) setFailed(true);
    } finally {
      submitting.current = false;

      if (mounted.current) setPending(false);
    }
  }, [item, recordId, reason, onRequestAccess]);

  const send = useCallback(() => {
    void submit();
  }, [submit]);

  const actions = useMemo(
    () => [
      {
        label: COPY.cancel,
        variant: "ghost" as const,
        disabled: pending,
        closes: false,
        onClick: cancel,
      },
      {
        label: COPY.requestAccess,
        disabled: pending || !reason.trim(),
        loading: pending,
        closes: false,
        onClick: send,
      },
    ],
    [pending, reason, cancel, send],
  );

  return (
    <>
      <EmptyState
        icon={<LockKeyIcon aria-hidden />}
        title={COPY.denied}
        description={sent ? COPY.accessSent : undefined}
        action={
          onRequestAccess && !sent ? (
            <Button onClick={show}>{COPY.requestAccess}</Button>
          ) : undefined
        }
      />
      <Modal
        open={open}
        onOpenChange={changeOpen}
        title={COPY.requestAccess}
        description={item.name}
        showCloseButton={!pending}
        actions={actions}
      >
        <label htmlFor={id}>{COPY.reason}</label>
        <Textarea
          id={id}
          value={reason}
          maxLength={2000}
          showCount
          disabled={pending}
          onChange={(event) => setReason(event.target.value)}
        />
        {failed ? <p role="alert">{COPY.accessFailed}</p> : null}
      </Modal>
    </>
  );
}
