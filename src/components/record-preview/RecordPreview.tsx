import { CaretLeftIcon, CaretRightIcon, ClockCounterClockwiseIcon } from "@phosphor-icons/react/ssr";
import { Primitive } from "@radix-ui/react-primitive";
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import type {
  RecordPreviewItem,
  RecordPreviewProps,
} from "../../types/record-preview";
import type { ComboboxOption } from "../../types/combobox";
import { cn } from "../../utils/cn";
import { Button } from "../button";
import { Combobox } from "../combobox";
import { Modal } from "../modal";
import { FilePreview } from "./FilePreview";
import { AccessRequest } from "./AccessRequest";
import { DownloadAction } from "./DownloadAction";
import { PreviewLoading } from "./PreviewLoading";
import { RECORD_PREVIEW as COPY } from "./labels";
import { MediaPreview } from "./MediaPreview";
import { recordPreviewKind } from "./utils";
import "./styles/record-preview.css";

function formatAttachmentName(selected: ComboboxOption[]) {
  const name = selected[0]?.label ?? "";
  const extensionAt = name.lastIndexOf(".");
  const hasExtension = extensionAt > 0 && extensionAt < name.length - 1;

  return (
    <span className="nova-record-preview__filename">
      <span className="nova-record-preview__filename-stem">
        {hasExtension ? name.slice(0, extensionAt) : name}
      </span>
      {hasExtension ? <span>{name.slice(extensionAt)}</span> : null}
    </span>
  );
}

interface PreviewBodyProps {
  item: RecordPreviewItem;
  src?: string;
  loading?: boolean;
  error?: boolean;
  decode?: RecordPreviewProps["decode"];
  onTimeChange?: RecordPreviewProps["onTimeChange"];
  renderTranscriptHeader?: RecordPreviewProps["renderTranscriptHeader"];
  classNames?: RecordPreviewProps["classNames"];
}

function PreviewBody({
  item,
  src,
  loading,
  error,
  decode,
  onTimeChange,
  renderTranscriptHeader,
  classNames,
}: PreviewBodyProps) {
  const kind = recordPreviewKind(item);

  const waiting = loading || Boolean(item.file && !src);
  const media = kind === "audio" || kind === "video";

  return (
    <>
      {media ? (
        <MediaPreview
          key={src}
          item={item}
          src={src}
          video={kind === "video"}
          loading={waiting}
          error={error || (!waiting && !src)}
          onTimeChange={onTimeChange}
          transcriptHeader={renderTranscriptHeader?.(item)}
          classNames={classNames}
        />
      ) : (
        <div className="nova-record-preview__file">
          {waiting ? (
            <PreviewLoading kind={kind} />
          ) : error ? (
            <p role="alert">{COPY.failed}</p>
          ) : (
            <FilePreview item={item} src={src} decode={decode} />
          )}
        </div>
      )}
    </>
  );
}

export function RecordPreview({
  recordName,
  size = "max",
  recordId,
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  index,
  defaultIndex = 0,
  onIndexChange,
  loading,
  processing,
  processingLabel = COPY.processing,
  error,
  onRetry,
  download = true,
  downloadAction,
  renderPreview,
  onRequestAccess,
  decode,
  onTimeChange,
  renderTranscriptHeader,
  className,
  classNames,
}: RecordPreviewProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  const setOpen = useCallback((next: boolean) => {
    if (openProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }, [openProp, onOpenChange]);

  const show = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    if (!event.defaultPrevented) setOpen(true);
  }, [setOpen]);

  const focusClose = useCallback((event: Event) => {
    if (!(event.target instanceof HTMLElement)) return;

    const close = event.target.querySelector<HTMLButtonElement>(".nova-modal__close");

    if (!close) return;

    event.preventDefault();
    close.focus();
  }, []);

  const [selected, setSelected] = useState(defaultIndex);

  const activeIndex = Math.max(
    0,
    Math.min(
      Number.isFinite(index ?? selected) ? (index ?? selected) : 0,
      Math.max(0, items.length - 1),
    ),
  );

  const item = items[activeIndex];
  const denied = item?.access === "denied";
  const file = !open || processing || denied ? undefined : item?.file;
  const [objectUrl, setObjectUrl] = useState<{ file: Blob; url: string }>();

  useEffect(() => {
    if (!file) {
      setObjectUrl(undefined);

      return;
    }

    const url = URL.createObjectURL(file);
    setObjectUrl({ file, url });

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const src = file
    ? objectUrl?.file === file
      ? objectUrl.url
      : undefined
    : denied
      ? undefined
      : item?.src;

  const options = useMemo(
    () =>
      items.map((attachment, position) => ({
        value: String(position),
        label: attachment.name,
      })),
    [items],
  );

  const select = useCallback(
    (next: number) => {
      if (next < 0 || next >= items.length) return;

      if (index === undefined) setSelected(next);
      onIndexChange?.(next);
    },
    [index, items.length, onIndexChange],
  );

  const previous = useCallback(
    () => select(activeIndex - 1),
    [activeIndex, select],
  );

  const next = useCallback(
    () => select(activeIndex + 1),
    [activeIndex, select],
  );

  const pick = useCallback(
    (value: string | null) => {
      if (value !== null) select(Number(value));
    },
    [select],
  );

  const customPreview = open && !processing && !denied && item
    ? renderPreview?.({ item, src, loading, error })
    : undefined;

  return (
    <>
      {trigger ? (
        <Primitive.button asChild type="button" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
          {trigger}
        </Primitive.button>
      ) : null}
      <Modal
        size={size}
        open={open}
        onOpenChange={setOpen}
        title={COPY.title}
        description={COPY.identity(recordName, recordId)}
        headerActions={
          !processing && item ? (
            <>
              {items.length > 1 ? (
                <div className="nova-record-preview__attachments">
                  <Button
                    variant="ghost"
                    aria-label={COPY.previous}
                    disabled={activeIndex <= 0}
                    onClick={previous}
                  >
                    <CaretLeftIcon size={16} aria-hidden />
                  </Button>
                  <Combobox
                    aria-label={COPY.attachment}
                    options={options}
                    selectedLabel={formatAttachmentName}
                    value={String(activeIndex)}
                    onValueChange={pick}
                  />
                  <Button
                    variant="ghost"
                    aria-label={COPY.next}
                    disabled={activeIndex >= items.length - 1}
                    onClick={next}
                  >
                    <CaretRightIcon size={16} aria-hidden />
                  </Button>
                </div>
              ) : null}
              {download && !denied ? downloadAction ?? (
                <DownloadAction
                  key={item.id}
                  src={src}
                  item={item}
                  items={items}
                  recordName={recordName}
                />
              ) : null}
            </>
          ) : undefined
        }
        onOpenAutoFocus={focusClose}
        className={cn("nova-record-preview", classNames?.root, className)}
        classNames={{
          header: cn("nova-record-preview__header", classNames?.header),
          body: cn("nova-record-preview__body", classNames?.body),
        }}
      >
        {processing ? (
          <div className="nova-record-preview__processing" role="status">
            <ClockCounterClockwiseIcon size={48} aria-hidden />
            <p>{processingLabel}</p>
          </div>
        ) : item ? (
          <div className="nova-record-preview__attachment">
            {denied ? (
              <AccessRequest
                key={`${recordId}:${item.id}`}
                item={item}
                recordId={recordId}
                onRequestAccess={onRequestAccess}
              />
            ) : (
              customPreview !== undefined ? customPreview : <PreviewBody
                key={`${item.id}:${item.src ?? ""}`}
                item={item}
                src={src}
                loading={loading}
                error={error}
                decode={decode}
                onTimeChange={onTimeChange}
                renderTranscriptHeader={renderTranscriptHeader}
                classNames={classNames}
              />
            )}
          </div>
        ) : loading ? (
          <PreviewLoading />
        ) : (
          <p role={error ? "alert" : "status"}>
            {loading ? COPY.loading : error ? COPY.failed : COPY.empty}
          </p>
        )}
        {!processing && error && onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            {COPY.retry}
          </Button>
        ) : null}
      </Modal>
    </>
  );
}
