import type {
  RecordPreviewItem,
  RecordPreviewKind,
  RecordTranscriptLine,
} from "../../types/record-preview";

interface PreviewExtensions {
  [extension: string]: RecordPreviewKind | undefined;
}

const EXTENSIONS: PreviewExtensions = {
  pdf: "pdf",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  bmp: "image",
  // Browsers do not render TIFF, so it belongs on the download path.
  tif: "unsupported",
  tiff: "unsupported",
  mp4: "video",
  webm: "video",
  mov: "video",
  m4v: "video",
  ogv: "video",
  mp3: "audio",
  wav: "audio",
  m4a: "audio",
  ogg: "audio",
  flac: "audio",
  aac: "audio",
  opus: "audio",
  mpga: "audio",
  xlsx: "sheet",
  xls: "sheet",
  xlsm: "sheet",
  xlsb: "sheet",
  xltx: "sheet",
  xltm: "sheet",
  ods: "sheet",
  csv: "sheet",
  tsv: "sheet",
  docx: "word",
  txt: "text",
  log: "text",
  json: "text",
  xml: "text",
  md: "text",
  yaml: "text",
  yml: "text",
};

export function recordPreviewKind(item: RecordPreviewItem): RecordPreviewKind {
  if (item.kind && item.kind !== "auto") return item.kind;

  const mime = (item.mimeType ?? item.file?.type ?? "")
    .toLowerCase()
    .split(";")[0];

  if (mime === "application/pdf") return "pdf";

  if (mime === "image/tiff" || mime === "image/tif") return "unsupported";

  if (mime.startsWith("image/")) return "image";

  if (mime.startsWith("audio/")) return "audio";

  if (mime.startsWith("video/")) return "video";

  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime === "text/csv" ||
    mime === "text/tab-separated-values"
  )
    return "sheet";

  if (mime.includes("wordprocessingml")) return "word";
  const extension = item.name.split(".").pop()?.toLowerCase() ?? "";
  const kind = EXTENSIONS[extension];

  if (kind) return kind;

  if (mime.startsWith("text/") || mime === "application/json") return "text";

  return "unsupported";
}

export function formatRecordTime(seconds: number): string {
  const value = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor(value / 60) % 60;
  const rest = String(value % 60).padStart(2, "0");

  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
    : `${minutes}:${rest}`;
}

export function activeTranscriptLine(
  lines: readonly RecordTranscriptLine[],
  time: number,
): string | undefined {
  return lines.find(
    (line) =>
      Number.isFinite(line.start) &&
      Number.isFinite(line.end) &&
      line.start >= 0 &&
      line.end > line.start &&
      time >= line.start &&
      time < line.end,
  )?.id;
}
