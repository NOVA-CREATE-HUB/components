import type { UnsafeFileNameReason, UploadFieldLabels } from "../../types/upload-field";
import { catalogValue } from "../../utils/catalogValue";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const EXTENSION_LABELS = {
  pdf: "PDF",
  jpg: "JPG",
  jpeg: "JPG",
  png: "PNG",
  gif: "GIF",
  webp: "WebP",
  svg: "SVG",
  bmp: "BMP",
  heic: "HEIC",
  csv: "CSV",
  xls: "Excel",
  xlsx: "Excel",
  doc: "Word",
  docx: "Word",
  ppt: "PowerPoint",
  pptx: "PowerPoint",
  txt: "text",
  json: "JSON",
  xml: "XML",
  zip: "archive",
  tar: "archive",
  gz: "archive",
  mp4: "MP4",
  webm: "WebM",
  mov: "MOV",
  mp3: "MP3",
  wav: "WAV",
};

const MIME_LABELS = {
  "application/pdf": "PDF",
  "text/csv": "CSV",
  "text/plain": "text",
  "application/json": "JSON",
  "application/xml": "XML",
  "application/zip": "archive",
  "application/msword": "Word",
  "application/vnd.ms-excel": "Excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel",
};

const MIME_GROUP_LABELS = {
  image: "image",
  video: "video",
  audio: "audio",
  text: "text",
};

/** Human label for one `accept` entry: ".jpg", "image/*" or a full MIME type. */
function labelForAcceptToken(token: string): string | null {
  const value = token.trim().toLowerCase();

  if (!value) return null;

  if (value.startsWith(".")) {
    const extension = value.slice(1);

    return catalogValue(EXTENSION_LABELS, extension) ?? extension.toUpperCase();
  }

  const mimeLabel = catalogValue(MIME_LABELS, value);

  if (mimeLabel) return mimeLabel;

  const [group, subtype] = value.split("/");

  if (!subtype) return null;

  if (subtype === "*") return catalogValue(MIME_GROUP_LABELS, group) ?? null;

  return catalogValue(EXTENSION_LABELS, subtype) ?? subtype.toUpperCase();
}

function joinLabels(labels: string[]): string {
  if (labels.length === 1) return labels[0];

  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;

  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/** Describes every accepted type, or returns an empty string when no types are specified. */
function acceptToLabel(accept?: string): string {
  if (!accept || !accept.trim()) return "";

  const labels: string[] = [];

  for (const token of accept.split(",")) {
    const label = labelForAcceptToken(token);

    if (label && !labels.includes(label)) labels.push(label);
  }

  if (labels.length === 0) return "";

  return `${joinLabels(labels)} files`;
}

const UNSAFE_FILE_NAME_MESSAGES: Record<UnsafeFileNameReason, string> = {
  empty: "This file has no name. Rename it and try again.",
  "control-character":
    "This file name contains hidden control characters. Rename the file and try again.",
  "path-separator":
    "This file name contains a path separator. Rename the file and try again.",
  "bidi-override":
    "This file name contains hidden characters that disguise its real type. Rename the file and try again.",
};

// Remove floating-point noise before rounding down so the stated limit never exceeds the real one.
function limitAmount(value: number): string {
  return String(Math.floor(Math.round(value * 1e6) / 1e4) / 100);
}

function maxSizeLabel(bytes?: number): string {
  if (!bytes) return "";

  if (bytes < 1024) return `${bytes}B`;

  if (bytes < 1024 * 1024) return `${limitAmount(bytes / 1024)}KB`;

  return `${limitAmount(bytes / (1024 * 1024))}MB`;
}

// Count remaining filenames after five to keep a large refusal readable.
const NAMES_SHOWN = 5;

function refusalNames(names: string[]): string {
  if (names.length <= NAMES_SHOWN) return joinLabels(names);

  const rest = names.length - NAMES_SHOWN;

  return joinLabels([...names.slice(0, NAMES_SHOWN), `${rest} more ${rest === 1 ? "file" : "files"}`]);
}

function typeRefusal(count: number, supported: string): string {
  const subject = count === 1 ? "This file type is" : "These file types are";

  return supported
    ? `${subject} not accepted. Only ${supported} are supported.`
    : `${subject} not accepted.`;
}

function sizeRefusal(count: number, limit: string): string {
  return count === 1
    ? `This file is larger than the maximum size of ${limit}.`
    : `These files are larger than the maximum size of ${limit}.`;
}

export const UPLOAD_FIELD: UploadFieldLabels = {
  uploadPrompt: "Click to upload or drag and drop",
  uploadFile: "Upload file",
  replaceFile: "Replace file",
  addAnotherFile: "Add another file",
  previewFile: (name) => `Preview ${name}`,
  replaceNamedFile: (name) => `Replace ${name}`,
  removeFile: (name) => `Remove ${name}`,
  cancelUpload: (name) => `Cancel upload of ${name}`,
  uploadingFile: (name) => `Uploading ${name}`,
  completed: "Completed",
  failed: "Failed",
  tryAgain: "Try again",
  cancel: "Cancel",
  close: "Close",
  chooseAnotherFile: "Choose another file",
  refusalTitle: (count) => count > 1 ? "Files not accepted" : "File not accepted",
  unsafeFileName: (reason) => UNSAFE_FILE_NAME_MESSAGES[reason],
  typeRefusal,
  sizeRefusal,
  refusalNames,
  formatAcceptedTypes: acceptToLabel,
  formatSizeLimit: maxSizeLabel,
  formatFileSize: formatSize,
  hint: (supported, limit) => [
    supported ? `Only ${supported} are supported.` : "",
    limit ? `Maximum filesize ${limit}.` : "",
  ].filter(Boolean).join(" "),
};
