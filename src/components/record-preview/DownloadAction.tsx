import { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import type { RecordPreviewItem } from "../../types/record-preview";
import { Button } from "../button";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { Tooltip } from "../tooltip";
import { attachmentArchive, saveAttachment } from "./archive";
import { RECORD_PREVIEW as COPY } from "./labels";

interface DownloadActionProps {
  src?: string;
  item: RecordPreviewItem;
  items: readonly RecordPreviewItem[];
  recordName: string;
}

export function DownloadAction({
  src,
  item,
  items,
  recordName,
}: DownloadActionProps) {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const current = useCallback(() => {
    if (!src || item.access === "denied") return;
    saveAttachment(src, item.name);
    setOpen(false);
    toast(COPY.downloadRequested(item.name), { id: "record-preview-download" });
  }, [src, item]);

  const all = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);

    try {
      const archive = await attachmentArchive(items, controller.signal);
      const url = URL.createObjectURL(archive);
      saveAttachment(url, `${recordName.replace(/[\\/]/g, "_")}.zip`);
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setOpen(false);
      toast(COPY.downloadRequested(recordName), {
        id: "record-preview-download",
      });
    } catch {
      if (!controller.signal.aborted) toast.error(COPY.downloadFailed);
    } finally {
      if (!controller.signal.aborted) setPending(false);
      request.current = null;
    }
  }, [items, recordName]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip
        content={COPY.download}
        side="bottom"
        className="nova-record-preview__download-tooltip"
      >
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className="nova-record-preview__download"
            aria-label={COPY.download}
            aria-expanded={open}
            aria-controls={menuId}
            data-animating={open || undefined}
          >
            <svg
              className="nova-record-preview__download-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <g className="nova-record-preview__download-arrow">
                <path d="M12 3v12m-5-5 5 5 5-5" />
              </g>
              <path d="M4 16v4h16v-4" />
            </svg>
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent
        id={menuId}
        align="end"
        className="nova-popover--menu"
        aria-label={COPY.download}
      >
        <div className="nova-popover__menu">
          <Button
            variant="ghost"
            className="nova-popover__menu-item"
            disabled={!src || item.access === "denied" || pending}
            onClick={current}
          >
            {COPY.downloadCurrent}
          </Button>
          <Button
            variant="ghost"
            className="nova-popover__menu-item"
            loading={pending}
            disabled={
              pending ||
              !items.some(
                (file) =>
                  file.access !== "denied" && Boolean(file.file || file.src),
              )
            }
            onClick={() => void all()}
          >
            {COPY.downloadAll}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
