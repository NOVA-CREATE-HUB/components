import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask, TextLayer } from "pdfjs-dist";

interface PdfPageProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  onLoad?: () => void;
  onError: () => void;
}

const MAX_CANVAS_PIXELS = 8_000_000;

export function PdfPage({ pdf, pageNumber, onLoad, onError }: PdfPageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const pendingRender = useRef<Promise<void> | undefined>(undefined);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(pageNumber === 1);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) return;

    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));

    observer.observe(root);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current;

    if (!root || visible) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true);
    }, { rootMargin: "300px" });

    observer.observe(root);

    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible || !width) return;
    let disposed = false;
    let renderTask: RenderTask | undefined;
    let textLayer: TextLayer | undefined;

    async function render() {
      try {
        await pendingRender.current?.catch(() => undefined);

        const page = await pdf.getPage(pageNumber);
        const canvas = canvasRef.current;
        const text = textRef.current;
        const root = rootRef.current;

        if (disposed || !canvas || !text || !root) return;

        const original = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: width / original.width });
        const resolution = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)));

        root.style.aspectRatio = `${viewport.width} / ${viewport.height}`;
        text.style.setProperty("--total-scale-factor", String(viewport.scale));
        canvas.width = Math.floor(viewport.width * resolution);
        canvas.height = Math.floor(viewport.height * resolution);
        renderTask = page.render({ canvas, viewport, transform: [resolution, 0, 0, resolution, 0, 0] });
        pendingRender.current = renderTask.promise;
        await renderTask.promise;

        const content = await page.getTextContent();
        const engine = await import("pdfjs-dist");

        if (disposed) return;
        text.replaceChildren();
        textLayer = new engine.TextLayer({ container: text, viewport, textContentSource: content });
        await textLayer.render();

        if (!disposed) onLoad?.();
      } catch {
        if (!disposed) onError();
      }
    }

    void render();

    return () => {
      disposed = true;
      renderTask?.cancel();
      textLayer?.cancel();
    };
  }, [pdf, pageNumber, width, visible, onLoad, onError]);

  return (
    <div ref={rootRef} className="nova-document-viewer__pdf-page" role="region" aria-label={`Page ${pageNumber}`}>
      <canvas ref={canvasRef} className="nova-document-viewer__pdf-canvas" aria-hidden="true" />
      <div ref={textRef} className="nova-document-viewer__pdf-text" />
    </div>
  );
}
