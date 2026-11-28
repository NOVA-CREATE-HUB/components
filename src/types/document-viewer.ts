import type { HTMLAttributes, ReactNode } from "react";
import type { Workbook, WorksheetLabels } from "./worksheet";

/**
 * What the viewer shows. `sheet` renders a `workbook` as a read-only `Worksheet`;
 * it is chosen whenever a workbook is given and is never inferred from a file.
 */
export type DocumentViewerKind = "pdf" | "image" | "sheet" | "unsupported";

export interface DocumentViewerItem {
  /**
   * Remote or blob URL. For a `sheet`, the file the download control saves, such as
   * the backend's .xlsx export; without it a sheet has no download.
   */
  src?: string;
  /** Local file/blob. For a `sheet`, the file the download control saves. */
  file?: File | Blob;
  /** Toolbar title. For a `sheet`, defaults to `workbook.fileName`. */
  name?: string;
  type?: DocumentViewerKind | "auto";
  /** A workbook to show as a read-only worksheet. Opens this item as a `sheet`. */
  workbook?: Workbook;
}

export interface DocumentViewerClassNames {
  root?: string;
  toolbar?: string;
  title?: string;
  canvas?: string;
  frame?: string;
  /** Stack that holds one or more `DocumentViewerPage` sheets in A4 mode. */
  pages?: string;
  /** Applied when a consumer still targets the page part via the root `classNames`. Prefer `DocumentViewerPage`. */
  page?: string;
  fallback?: string;
  controls?: string;
  nav?: string;
  navButton?: string;
  navStatus?: string;
}

export interface DocumentViewerPageClassNames {
  root?: string;
}

export interface DocumentViewerPageProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "className"> {
  classNames?: DocumentViewerPageClassNames;
  className?: string;
}

export interface DocumentViewerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Remote or blob URL. Mutually exclusive with `file`, `documents`, and A4 `children` mode. */
  src?: string;
  /** Local file/blob. Creates/revokes an object URL internally. */
  file?: File | Blob;
  /**
   * Multiple documents with prev/next navigation. When non-empty, wins over
   * `src` / `file` / A4 `children`.
   */
  documents?: DocumentViewerItem[];
  /** Controlled index into `documents`. */
  index?: number;
  /** Uncontrolled initial index into `documents`. Default 0. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Override MIME inference (`file.type` / URL extension). */
  type?: DocumentViewerKind | "auto";
  /**
   * A workbook to show as a read-only `Worksheet` (single-document form of a `sheet`).
   * Wins over A4 `children`. `src` / `file`, when also given, are only the file the
   * download control saves; without them a sheet shows no download.
   */
  workbook?: Workbook;
  /** Copy for the worksheet of a `sheet` document. */
  worksheetLabels?: Partial<WorksheetLabels>;
  /** Shown in the toolbar; also used in the viewer's accessible name and as image alt. */
  name?: string;
  /**
   * When set without `src`/`file`/`documents`, renders children in an A4 page stack.
   * Wrap each sheet in `DocumentViewerPage`.
   */
  children?: ReactNode;
  /**
   * Show chrome with name (and optional download). Hidden by default so the
   * viewer renders only the document; a gallery of several documents keeps it
   * for previous/next unless this is `false`.
   */
  showToolbar?: boolean;
  /**
   * Floating zoom and full screen controls over a PDF or image. On by default;
   * pass `false` to render only the document. Full screen is offered only where
   * the browser supports it. While the viewer has focus, `+`, `-` and `0` zoom in,
   * zoom out and reset.
   */
  controls?: boolean;
  /**
   * Show a download control when a resolvable URL/`file` exists, or when
   * rendering an A4 React document (rasterizes sheets into a multi-page `.pdf`).
   * Defaults to `true`; pass `false` to hide download.
   */
  download?: boolean;
  loading?: boolean;
  /** The first PDF page has rendered, or the current image has loaded. */
  onDocumentLoad?: () => void;
  /** Loading or rendering the current PDF or image failed. */
  onDocumentError?: () => void;
  classNames?: DocumentViewerClassNames;
}
