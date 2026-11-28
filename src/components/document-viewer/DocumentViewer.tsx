import { CaretLeftIcon, CaretRightIcon, DownloadSimpleIcon, FileTextIcon } from "@phosphor-icons/react/ssr";
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import type {
  DocumentViewerItem,
  DocumentViewerPageProps,
  DocumentViewerProps,
} from "../../types/document-viewer";
import { useComposedRefs } from "../../hooks/useComposedRefs";
import { cn } from "../../utils/cn";
import { downloadA4Pages } from "./utils/downloadA4Pages";
import { inferDocumentKind } from "./utils/inferDocumentKind";
import { PdfDocument } from "./PdfDocument";
import { Worksheet } from "../worksheet/Worksheet";
import { ViewerControls, stepZoom } from "./ViewerControls";
import "./styles/document-viewer.css";

function fileDisplayName(
  file: File | Blob | undefined,
  name?: string,
): string | undefined {
  if (name) return name;

  if (file instanceof File) return file.name;

  return undefined;
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;

  return Math.min(Math.max(0, index), length - 1);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;

  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * One A4 sheet inside `DocumentViewer` A4 mode. Stack multiple pages as siblings.
 */
export const DocumentViewerPage = /* @__PURE__ */ forwardRef<HTMLDivElement, DocumentViewerPageProps>(
  function DocumentViewerPage(
    { classNames, className, children, ...props },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          "nova-document-viewer__page",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

/**
 * Read-only preview: PDF pages, images, workbooks as a `Worksheet` (`sheet`),
 * galleries with prev/next, or an A4 `DocumentViewerPage` stack.
 */
export const DocumentViewer = /* @__PURE__ */ forwardRef<HTMLDivElement, DocumentViewerProps>(
  function DocumentViewer(
    {
      src,
      file,
      documents,
      index: indexProp,
      defaultIndex = 0,
      onIndexChange,
      type = "auto",
      name,
      workbook,
      worksheetLabels,
      children,
      showToolbar,
      controls = true,
      download = true,
      loading = false,
      onDocumentLoad,
      onDocumentError,
      classNames,
      className,
      "aria-label": ariaLabel,
      onKeyDown,
      ...props
    },
    ref,
  ) {
    const isGallery = Boolean(documents && documents.length > 0);
    const docCount = documents?.length ?? 0;

    const isIndexControlled = indexProp !== undefined;

    const [uncontrolledIndex, setUncontrolledIndex] = useState(() =>
      clampIndex(defaultIndex, docCount || 1),
    );

    const activeIndex = isGallery
      ? clampIndex(
          indexProp ?? uncontrolledIndex,
          docCount,
        )
      : 0;

    useEffect(() => {
      if (!isGallery || isIndexControlled) return;
      setUncontrolledIndex((prev) => clampIndex(prev, docCount));
    }, [docCount, isGallery, isIndexControlled]);

    function setActiveIndex(next: number) {
      if (!isGallery) return;
      const clamped = clampIndex(next, docCount);

      if (clamped === activeIndex) return;

      if (!isIndexControlled) setUncontrolledIndex(clamped);
      onIndexChange?.(clamped);
    }

    const activeItem: DocumentViewerItem | undefined = isGallery
      ? documents![activeIndex]
      : undefined;

    const activeSrc = isGallery ? activeItem?.src : src;
    const activeFile = isGallery ? activeItem?.file : file;
    const activeType = isGallery ? (activeItem?.type ?? "auto") : type;
    const activeName = isGallery ? activeItem?.name : name;
    const activeWorkbook = isGallery ? activeItem?.workbook : workbook;
    // A workbook opens as a sheet; src / file beside it are only what Download saves.
    const isSheet = Boolean(activeWorkbook);

    const hasFileSource = Boolean(activeSrc || activeFile);
    const isA4Mode = !isGallery && !hasFileSource && !isSheet && children != null;
    const displayName = fileDisplayName(activeFile, activeName) ?? activeWorkbook?.fileName;
    const pagesRef = useRef<HTMLDivElement>(null);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [zoom, setZoom] = useState(1);
    const [fullscreen, setFullscreen] = useState(false);
    const [fullscreenAvailable, setFullscreenAvailable] = useState(false);

    const setRoot = useComposedRefs(ref, rootRef);

    const [objectUrl, setObjectUrl] = useState<string | null>(null);

    useEffect(() => {
      if (!activeFile) {
        setObjectUrl(null);

        return;
      }

      const url = URL.createObjectURL(activeFile);
      setObjectUrl(url);

      return () => {
        URL.revokeObjectURL(url);
      };
    }, [activeFile]);

    const activeUrl = activeFile ? objectUrl : activeSrc ?? null;

    const kind = useMemo(() => {
      if (isSheet) return "sheet";

      if (!hasFileSource) return null;
      const mimeType = activeFile?.type;

      const fileName =
        displayName ??
        activeSrc;

      return inferDocumentKind({
        mimeType,
        fileName,
        src: activeSrc,
        override: activeType,
      });
    }, [isSheet, hasFileSource, activeFile, displayName, activeSrc, activeType]);

    const showNav = isGallery && docCount > 1;

    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    const handleDocumentError = useCallback(() => {
      setFailedUrl(activeUrl);
      setZoom(1);
      onDocumentError?.();
    }, [activeUrl, onDocumentError]);

    const showsFile = !loading && (kind === "pdf" || kind === "image") && Boolean(activeUrl);

    const controlsVisible = controls && showsFile && failedUrl !== activeUrl;

    useEffect(() => {
      setZoom(1);
    }, [activeUrl]);

    useEffect(() => {
      setFailedUrl(null);
    }, [activeUrl, loading]);

    useEffect(() => {
      setFullscreenAvailable(document.fullscreenEnabled === true);

      const sync = () => setFullscreen(document.fullscreenElement === rootRef.current);

      document.addEventListener("fullscreenchange", sync);

      return () => document.removeEventListener("fullscreenchange", sync);
    }, []);

    const handleZoom = useCallback((direction: 1 | -1) => {
      setZoom((current) => stepZoom(current, direction));
    }, []);

    const resetZoom = useCallback(() => setZoom(1), []);

    const toggleFullscreen = useCallback(() => {
      const root = rootRef.current;

      if (!root) return;

      if (document.fullscreenElement === root) void document.exitFullscreen();
      else void root.requestFullscreen().catch(() => undefined);
    }, []);

    const frameStyle = useMemo<CSSProperties & Record<`--${string}`, number>>(
      () => ({ "--nova-document-viewer-zoom": zoom }),
      [zoom],
    );

    const toolbarVisible = showToolbar ?? showNav;

    const canDownload = download && Boolean(activeUrl || isA4Mode);

    const rootLabel =
      ariaLabel ??
      (displayName
        ? `Document preview: ${displayName}`
        : isGallery
          ? `Document preview, ${activeIndex + 1} of ${docCount}`
          : "Document preview");

    const downloadLabel = displayName
      ? `Download ${displayName}`
      : "Download";

    function handleDownloadA4() {
      if (!pagesRef.current) return;
      void downloadA4Pages(pagesRef.current, displayName ?? "document").catch(
        (error: Error) => {
          console.error("DocumentViewer download failed", error);
        },
      );
    }

    function goPrev() {
      setActiveIndex(activeIndex - 1);
    }

    function goNext() {
      setActiveIndex(activeIndex + 1);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      onKeyDown?.(event);

      if (event.defaultPrevented || isEditableTarget(event.target)) return;

      if (controlsVisible && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          handleZoom(1);

          return;
        }

        if (event.key === "-") {
          event.preventDefault();
          handleZoom(-1);

          return;
        }

        if (event.key === "0") {
          event.preventDefault();
          resetZoom();

          return;
        }
      }

      if (!showNav) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    }

    return (
      <div
        ref={setRoot}
        role="region"
        aria-label={rootLabel}
        onKeyDown={handleKeyDown}
        className={cn(
          "nova-document-viewer",
          isA4Mode && "nova-document-viewer--a4",
          fullscreen && "nova-document-viewer--fullscreen",
          showsFile && "nova-document-viewer--file",
          isSheet && !loading && "nova-document-viewer--sheet",
          controlsVisible && "nova-document-viewer--controls",
          classNames?.root,
          className,
        )}
        {...props}
      >
        {toolbarVisible ? (
          <div
            className={cn(
              "nova-document-viewer__toolbar",
              classNames?.toolbar,
            )}
          >
            <span
              className={cn(
                "nova-document-viewer__title",
                classNames?.title,
              )}
            >
              {displayName ?? "Document"}
            </span>
            {showNav ? (
              <div
                className={cn(
                  "nova-document-viewer__nav",
                  classNames?.nav,
                )}
              >
                <button
                  type="button"
                  className={cn(
                    "nova-document-viewer__nav-button",
                    classNames?.navButton,
                  )}
                  aria-label="Previous document"
                  disabled={activeIndex <= 0}
                  onClick={goPrev}
                >
                  <CaretLeftIcon size={18} aria-hidden />
                </button>
                <span
                  className={cn(
                    "nova-document-viewer__nav-status",
                    classNames?.navStatus,
                  )}
                  aria-live="polite"
                >
                  {activeIndex + 1} of {docCount}
                </span>
                <button
                  type="button"
                  className={cn(
                    "nova-document-viewer__nav-button",
                    classNames?.navButton,
                  )}
                  aria-label="Next document"
                  disabled={activeIndex >= docCount - 1}
                  onClick={goNext}
                >
                  <CaretRightIcon size={18} aria-hidden />
                </button>
              </div>
            ) : null}
            {canDownload && activeUrl ? (
              <a
                className="nova-document-viewer__download"
                href={activeUrl}
                download={displayName || true}
                aria-label={downloadLabel}
              >
                <DownloadSimpleIcon size={16} aria-hidden />
                Download
              </a>
            ) : null}
            {canDownload && !activeUrl && isA4Mode ? (
              <button
                type="button"
                className="nova-document-viewer__download"
                aria-label={downloadLabel}
                onClick={handleDownloadA4}
              >
                <DownloadSimpleIcon size={16} aria-hidden />
                Download
              </button>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            "nova-document-viewer__canvas",
            classNames?.canvas,
          )}
        >
          {loading || (activeFile && !objectUrl && !isSheet) ? (
            <div
              className={cn(
                "nova-document-viewer__fallback",
                classNames?.fallback,
              )}
              aria-busy="true"
            >
              Loading document…
            </div>
          ) : isA4Mode ? (
            <div
              ref={pagesRef}
              className={cn(
                "nova-document-viewer__pages",
                classNames?.pages,
              )}
            >
              {children}
            </div>
          ) : activeWorkbook ? (
            <Worksheet
              key={isGallery ? `${activeIndex}-${activeWorkbook.fileName}` : activeWorkbook.fileName}
              workbook={activeWorkbook}
              showTitleBar={!toolbarVisible}
              labels={worksheetLabels}
              className="nova-document-viewer__worksheet"
            />
          ) : hasFileSource && kind === "pdf" && activeUrl ? (
            <div
              className={cn(
                "nova-document-viewer__frame",
                classNames?.frame,
              )}
              style={frameStyle}
            >
              <PdfDocument
                key={activeUrl}
                src={activeUrl}
                onLoad={onDocumentLoad}
                onError={handleDocumentError}
              />
            </div>
          ) : hasFileSource && kind === "image" && failedUrl === activeUrl ? (
            <p
              role="alert"
              className={cn(
                "nova-document-viewer__fallback",
                classNames?.fallback,
              )}
            >
              This image could not be opened. Check that the file is available.
            </p>
          ) : hasFileSource && kind === "image" && activeUrl ? (
            <div
              className={cn(
                "nova-document-viewer__frame",
                "nova-document-viewer__frame--image",
                classNames?.frame,
              )}
              style={frameStyle}
            >
              <img
                className="nova-document-viewer__image"
                src={activeUrl}
                alt={displayName ?? "Document image"}
                onLoad={onDocumentLoad}
                onError={handleDocumentError}
              />
            </div>
          ) : hasFileSource ? (
            <div
              className={cn(
                "nova-document-viewer__fallback",
                classNames?.fallback,
              )}
            >
              <FileTextIcon
                size={32}
                aria-hidden
                className="nova-document-viewer__fallback-icon"
              />
              <div className="nova-document-viewer__fallback-title">
                Preview not available
              </div>
              <div className="nova-document-viewer__fallback-body">
                This file type cannot be previewed in the browser.
                {download && activeUrl
                  ? " Use Download to open it locally."
                  : ""}
              </div>
            </div>
          ) : (
            <div
              className={cn(
                "nova-document-viewer__fallback",
                classNames?.fallback,
              )}
            >
              <div className="nova-document-viewer__fallback-title">
                No document to preview
              </div>
            </div>
          )}
        </div>

        {controlsVisible ? (
          <ViewerControls
            zoom={zoom}
            onZoom={handleZoom}
            onResetZoom={resetZoom}
            fullscreen={fullscreen}
            onToggleFullscreen={fullscreenAvailable ? toggleFullscreen : undefined}
            className={classNames?.controls}
          />
        ) : null}
      </div>
    );
  },
);
