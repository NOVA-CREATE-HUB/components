import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  RecordPreviewContent,
  RecordPreviewItem,
  RecordPreviewProps,
} from "../../types/record-preview";
import { decodeRecordFile, MAX_PREVIEW_ROWS } from "./decode";
import { RECORD_PREVIEW as COPY } from "./labels";
import { recordPreviewKind } from "./utils";
import { PreviewLoading } from "./PreviewLoading";
import { DocumentViewer } from "../document-viewer";
import { cn } from "../../utils/cn";
import { previewWorkbook } from "./worksheet";
import { Worksheet } from "../worksheet";

interface FilePreviewProps {
  item: RecordPreviewItem;
  src?: string;
  decode?: RecordPreviewProps["decode"];
}

export function FilePreview({ item, src, decode }: FilePreviewProps) {
  const kind = recordPreviewKind(item);

  const svg = kind === "image" && (
    (item.mimeType ?? item.file?.type ?? "").split(";")[0].toLowerCase() === "image/svg+xml" ||
    item.name.toLowerCase().endsWith(".svg")
  );

  const [content, setContent] = useState<RecordPreviewContent | undefined>(
    item.content,
  );

  const [status, setStatus] = useState(item.content ? "ready" : "loading");
  const [activeSheet, setActiveSheet] = useState(0);

  const workbook = useMemo(() => {
    if (kind !== "sheet") return undefined;

    if (content?.workbook) return {
      ...content.workbook,
      sheets: content.workbook.sheets.map((sheet) => ({ ...sheet, rows: sheet.rows.slice(0, MAX_PREVIEW_ROWS) })),
    };

    return previewWorkbook(item.name, content?.sheets ?? []);
  }, [kind, item.name, content?.workbook, content?.sheets]);

  const changeSheet = useCallback((index: number) => setActiveSheet(index), []);

  const paragraphs = useMemo(
    () =>
      content?.text
        ?.split(/\n+/)
        .flatMap((line) => (line.trim() ? [line.trim()] : [])) ?? [],
    [content?.text],
  );

  useEffect(() => {
    if (!["sheet", "word", "text"].includes(kind)) return;
    const controller = new AbortController();

    if (item.content) {
      setContent(item.content);
      setStatus("ready");

      return () => controller.abort();
    }

    setStatus("loading");

    async function load() {
      try {
        let file = item.file;

        if (!file && src) {
          const response = await fetch(src, { signal: controller.signal });

          if (!response.ok) throw new Error("Document download failed");
          file = await response.blob();
        }

        if (!file) throw new Error("Document source missing");

        const result = await (decode ?? decodeRecordFile)(
          file,
          item,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setContent(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("failed");
      }
    }

    void load();

    return () => controller.abort();
  }, [item, src, kind, decode]);

  const fail = useCallback(() => setStatus("failed"), []);
  const loaded = useCallback(() => setStatus("ready"), []);

  if (status === "failed") return <p role="alert">{COPY.failed}</p>;

  if ((kind === "pdf" || kind === "image") && src)
    return (
      <div
        className="nova-record-preview__loading-stage"
        aria-busy={status === "loading"}
      >
        {status === "loading" ? <PreviewLoading kind={kind} /> : null}
        <DocumentViewer
          name={item.name}
          type={kind}
          src={src}
          showToolbar={false}
          download={false}
          className={cn(
            "nova-record-preview__document-viewer",
            svg && "nova-record-preview__document-viewer--svg",
          )}
          onDocumentLoad={loaded}
          onDocumentError={fail}
          data-loading={status === "loading" ? "" : undefined}
          aria-hidden={status === "loading"}
        />
      </div>
    );

  if (kind === "unsupported") return <p>{COPY.unsupported}</p>;

  if (status === "loading") return <PreviewLoading kind={kind} />;

  if (kind === "text")
    return (
      <pre className="nova-record-preview__text">
        {content?.text || COPY.emptyText}
      </pre>
    );

  if (kind === "word")
    return (
      <article className="nova-record-preview__document">
        {paragraphs.length ? (
          paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
        ) : (
          <p>{COPY.emptyText}</p>
        )}
      </article>
    );

  const sheetIndex = Math.min(activeSheet, Math.max(0, (workbook?.sheets.length ?? 0) - 1));
  const totalRows = content?.sheets?.[sheetIndex]?.totalRows ?? content?.workbook?.sheets[sheetIndex]?.rows.length ?? 0;

  if (!workbook?.sheets.length) return <p>{COPY.emptyWorkbook}</p>;

  return (
    <div className="nova-record-preview__worksheet">
      {workbook.sheets[sheetIndex]?.rows.length === 0 ? <p role="status">{COPY.emptySheet}</p> : null}
      {totalRows > MAX_PREVIEW_ROWS ? <p role="status">{COPY.rows(workbook.sheets[sheetIndex]?.rows.length ?? 0, totalRows)}</p> : null}
      <Worksheet workbook={workbook} showTitleBar={false} className="nova-record-preview__worksheet-viewer" onSheetChange={changeSheet} />
    </div>
  );
}
