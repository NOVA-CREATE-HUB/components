import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url&no-inline";
import { PdfPage } from "./PdfPage";

export interface PdfDocumentProps {
  src: string;
  onLoad?: () => void;
  onError?: () => void;
}

export function PdfDocument({ src, onLoad, onError }: PdfDocumentProps) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const callbacks = useRef({ onLoad, onError });

  useEffect(() => {
    callbacks.current = { onLoad, onError };
  }, [onLoad, onError]);

  const handleError = useCallback(() => {
    setFailed(true);
    callbacks.current.onError?.();
  }, []);

  const handleLoad = useCallback(() => {
    setReady(true);
    callbacks.current.onLoad?.();
  }, []);

  useEffect(() => {
    let disposed = false;
    let task: PDFDocumentLoadingTask | undefined;

    async function load() {
      try {
        const engine = await import("pdfjs-dist");

        if (disposed) return;
        engine.GlobalWorkerOptions.workerSrc = workerUrl;
        task = engine.getDocument({ url: src });

        const document = await task.promise;

        if (!disposed) setPdf(document);
      } catch {
        if (!disposed) handleError();
      }
    }

    void load();

    return () => {
      disposed = true;
      void task?.destroy().catch(() => undefined);
    };
  }, [src, handleError]);

  const pages = useMemo(
    () => Array.from({ length: pdf?.numPages ?? 0 }, (_, index) => index + 1),
    [pdf],
  );

  return (
    <div className="nova-document-viewer__pdf" aria-busy={!ready && !failed}>
      {failed ? (
        <p role="alert" className="nova-document-viewer__fallback">This PDF could not be opened. Check that the file is available and does not require a password.</p>
      ) : (
        <>
          {!ready ? <span className="nova-document-viewer__pdf-status" role="status">Loading PDF…</span> : null}
          {pdf ? pages.map((pageNumber) => (
            <PdfPage key={pageNumber} pdf={pdf} pageNumber={pageNumber} onLoad={pageNumber === 1 ? handleLoad : undefined} onError={handleError} />
          )) : null}
        </>
      )}
    </div>
  );
}
