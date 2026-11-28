import type { FileDescriptor, FileKind } from "../../types/item-browser";
import { catalogValue } from "../../utils/catalogValue";

const MUTED = "var(--nova-text-muted)";

const KINDS = {
  pdf: { id: "pdf", label: "PDF", short: "PDF", tint: "var(--nova-error)" },
  doc: { id: "doc", label: "Word document", short: "DOC", tint: "var(--nova-info, var(--nova-primary))" },
  sheet: { id: "sheet", label: "Spreadsheet", short: "XLS", tint: "var(--nova-success)" },
  slides: { id: "slides", label: "Presentation", short: "PPT", tint: "var(--nova-warning)" },
  image: { id: "image", label: "Image", short: "IMG", tint: "var(--nova-primary)" },
  audio: { id: "audio", label: "Audio", short: "AUD", tint: "var(--nova-primary)" },
  video: { id: "video", label: "Video", short: "VID", tint: "var(--nova-primary)" },
  archive: { id: "archive", label: "Archive", short: "ZIP", tint: MUTED },
  data: { id: "data", label: "Data file", short: "DATA", tint: MUTED },
  text: { id: "text", label: "Text file", short: "TXT", tint: MUTED },
  other: { id: "other", label: "File", short: "FILE", tint: MUTED },
} satisfies Record<string, FileKind>;

const BY_EXTENSION = {
  pdf: KINDS.pdf,
  doc: KINDS.doc,
  docx: KINDS.doc,
  odt: KINDS.doc,
  rtf: KINDS.doc,
  xls: KINDS.sheet,
  xlsx: KINDS.sheet,
  xlsm: KINDS.sheet,
  ods: KINDS.sheet,
  csv: KINDS.sheet,
  ppt: KINDS.slides,
  pptx: KINDS.slides,
  odp: KINDS.slides,
  png: KINDS.image,
  jpg: KINDS.image,
  jpeg: KINDS.image,
  gif: KINDS.image,
  webp: KINDS.image,
  tif: KINDS.image,
  tiff: KINDS.image,
  svg: KINDS.image,
  mp3: KINDS.audio,
  wav: KINDS.audio,
  m4a: KINDS.audio,
  ogg: KINDS.audio,
  mp4: KINDS.video,
  mov: KINDS.video,
  webm: KINDS.video,
  zip: KINDS.archive,
  gz: KINDS.archive,
  tar: KINDS.archive,
  json: KINDS.data,
  xml: KINDS.data,
  txt: KINDS.text,
  md: KINDS.text,
} satisfies Record<string, FileKind>;

function fromMimeType(mimeType: string): FileKind | undefined {
  if (mimeType.startsWith("image/")) return KINDS.image;

  if (mimeType.startsWith("audio/")) return KINDS.audio;

  if (mimeType.startsWith("video/")) return KINDS.video;

  if (mimeType === "application/pdf") return KINDS.pdf;

  if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType === "text/csv") {
    return KINDS.sheet;
  }

  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return KINDS.slides;

  if (mimeType.includes("word") || mimeType.includes("opendocument.text")) return KINDS.doc;

  if (mimeType.includes("zip") || mimeType.includes("tar")) return KINDS.archive;

  if (mimeType.startsWith("text/")) return KINDS.text;

  return undefined;
}

/** What kind of file this is, from its name first and its declared type second. */
export function fileKindOf(file: FileDescriptor): FileKind {
  const mimeType = file.mimeType?.toLowerCase() ?? "";

  // A recording's container says nothing about its contents: `audio/webm` plays as audio.
  if (mimeType.startsWith("audio/")) return KINDS.audio;

  const extension = file.filename?.split(".").pop()?.toLowerCase() ?? "";

  return catalogValue(BY_EXTENSION, extension) ?? fromMimeType(mimeType) ?? KINDS.other;
}
