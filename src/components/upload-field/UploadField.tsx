import { CloudArrowUpIcon, PlusIcon, FileImageIcon, FileTextIcon, FileVideoIcon } from "@phosphor-icons/react/ssr";
import { catalogValue } from "../../utils/catalogValue";
import { UPLOAD_FIELD } from "./labels";
import { UploadFileCard } from "./UploadFileCard";
import { RecordPreview } from "../record-preview";
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "../modal/Modal";
import { Button } from "../button/Button";
import type { UploadFieldLabels, UploadFieldProps } from "../../types/upload-field";
import { markFieldControl } from "../field/field-control-target";
import { useFieldControlProps } from "../field/useFieldControlProps";
import { cn } from "../../utils/cn";
import { findUnsafeFileNameReason, sanitizeFileNameForDisplay } from "../../utils/fileName";
import "./styles/upload-field.css";

function FilePdfIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 15h6" stroke="var(--nova-error)" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 12v6" stroke="var(--nova-error)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function getFileKind(file: File): "pdf" | "image" | "video" | "text" {
  const type = file.type;
  const name = file.name.toLowerCase();

  if (type.startsWith("image/") || name.match(/\.(png|jpg|jpeg|gif|webp|svg|bmp)$/)) return "image";

  if (type.startsWith("video/") || name.match(/\.(mp4|webm|avi|mov|mkv)$/)) return "video";

  if (name.endsWith(".pdf")) return "pdf";

  return "text";
}

/** File-type badge icon (PDF/image/video/generic) for a given `File`. Also used internally by `UploadField`'s file cards. */
export function FileFormatIcon({ file, size = 20 }: { file: File; size?: number }) {
  const kind = getFileKind(file);

  if (kind === "pdf") return <FilePdfIcon size={size} />;

  if (kind === "image") return <FileImageIcon size={size} aria-hidden data-file-kind={kind} />;

  if (kind === "video") return <FileVideoIcon size={size} aria-hidden data-file-kind={kind} />;

  return <FileTextIcon size={size} aria-hidden data-file-kind={kind} />;
}

/**
 * The extensions each common MIME type is saved under. A browser reports an
 * empty `file.type` for a file whose type the operating system does not know,
 * so a MIME entry in `accept` also matches a file by these extensions.
 */
const MIME_EXTENSIONS = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/gif": [".gif"],
  "image/webp": [".webp"],
  "image/svg+xml": [".svg"],
  "image/bmp": [".bmp"],
  "image/tiff": [".tif", ".tiff"],
  "image/heic": [".heic"],
  "text/csv": [".csv"],
  "text/plain": [".txt"],
  "application/json": [".json"],
  "application/xml": [".xml"],
  "text/xml": [".xml"],
  "application/zip": [".zip"],
  "application/msword": [".doc"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
};

/** Whether a file name's extension is one a MIME type, or any type in a `type/*` group, is saved under. */
function extensionMatchesMime(extension: string, token: string): boolean {
  if (!extension) return false;

  if (token.endsWith("/*")) {
    const group = token.slice(0, -1);

    return Object.entries(MIME_EXTENSIONS).some(
      ([mime, extensions]) => mime.startsWith(group) && extensions.includes(extension),
    );
  }

  return catalogValue(MIME_EXTENSIONS, token)?.includes(extension) ?? false;
}

/**
 * Whether a file matches one entry of `accept`: an extension (the file name's
 * last extension, case-insensitive), a full MIME type, or a `type/*` wildcard.
 * A MIME entry also matches by the extensions that type is known to use.
 * With no entries, every file matches.
 */
function fileMatchesAccept(file: File, accept: string | undefined): boolean {
  const tokens = (accept ?? "")
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const name = file.name.toLowerCase();
  const dot = name.lastIndexOf(".");
  const extension = dot >= 0 ? name.slice(dot) : "";
  const mime = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith(".")) return extension === token;

    if (token.endsWith("/*") && mime.startsWith(token.slice(0, -1))) return true;

    return mime === token || extensionMatchesMime(extension, token);
  });
}

interface RefusalGroup {
  names: string[];
  reason: string;
}

export const UploadField = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLDivElement, UploadFieldProps>(
  function UploadField(
    {
      invalid,
      disabled = false,
      classNames,
      className,
      variant = "default",
      accept,
      multiple = false,
      maxSize,
      subtitle,
      labels,
      value: controlledValue,
      onChange,
      name,
      fileStatuses,
      onCancel,
      onRetry,
      id,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedby,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledby,
      ...props
    },
    ref,
  ) {
    const field = useFieldControlProps({ id, invalid, ariaInvalid, ariaDescribedBy: ariaDescribedby });

    const copy = useMemo<UploadFieldLabels>(() => ({
      ...UPLOAD_FIELD,
      ...Object.fromEntries(Object.entries(labels ?? {}).filter(([, label]) => label != null)),
    }), [labels]);

    const [internalValue, setInternalValue] = useState<File | File[] | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [previewFile, setPreviewFile] = useState<File | null>(null);
    // One entry per reason, naming every file refused for it.
    const [fileErrorDialog, setFileErrorDialog] = useState<RefusalGroup[] | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const replaceInputRef = useRef<HTMLInputElement>(null);
    const replaceTargetRef = useRef<{ file: File; index: number } | null>(null);

    const value = controlledValue !== undefined ? controlledValue : internalValue;
    const isControlled = controlledValue !== undefined;
    const attachedFiles = useMemo(() => value ? (Array.isArray(value) ? value : [value]) : [], [value]);
    const previewItems = useMemo(() => previewFile ? [{ id: "upload-preview", name: previewFile.name, file: previewFile, mimeType: previewFile.type }] : [], [previewFile]);

    useEffect(() => {
      if (previewFile && !attachedFiles.includes(previewFile)) setPreviewFile(null);

      if (replaceTargetRef.current && !attachedFiles.includes(replaceTargetRef.current.file)) replaceTargetRef.current = null;
    }, [attachedFiles, previewFile]);

    const setValue = useCallback(
      (next: File | File[] | null) => {
        if (!isControlled) setInternalValue(next);
        onChange?.(next);
      },
      [isControlled, onChange],
    );

    const handleFiles = useCallback(
      (files: FileList | null, replacement?: { file: File; index: number } | null) => {
        if (!files || files.length === 0) return;

        if (!replacement) replaceTargetRef.current = null;

        // An unsafe name rejects the whole pick before any file is accepted.
        for (const file of Array.from(files)) {
          const reason = findUnsafeFileNameReason(file.name);

          if (reason) {
            setFileErrorDialog([
              { names: [sanitizeFileNameForDisplay(file.name)], reason: copy.unsafeFileName(reason) },
            ]);

            return;
          }
        }

        const typeMatched = Array.from(files).filter((f) => fileMatchesAccept(f, accept));
        const typeRefused = Array.from(files).filter((f) => !typeMatched.includes(f));
        // A `maxSize` of 0 (or none) means no limit.
        const oversized = maxSize ? typeMatched.filter((f) => f.size > maxSize) : [];
        const filtered = typeMatched.filter((f) => !oversized.includes(f));

        // A mixed pick accepts valid files and names each refusal under its reason.
        const refusals: RefusalGroup[] = [];

        if (typeRefused.length > 0) {
          refusals.push({
            names: typeRefused.map((f) => f.name),
            reason: copy.typeRefusal(typeRefused.length, copy.formatAcceptedTypes(accept)),
          });
        }

        if (oversized.length > 0) {
          refusals.push({
            names: oversized.map((f) => f.name),
            reason: copy.sizeRefusal(oversized.length, copy.formatSizeLimit(maxSize)),
          });
        }

        if (refusals.length > 0) setFileErrorDialog(refusals);

        if (filtered.length === 0) return;

        if (replacement && multiple) {
          const index = attachedFiles[replacement.index] === replacement.file
            ? replacement.index
            : attachedFiles.indexOf(replacement.file);

          if (index < 0) return;

          setValue(attachedFiles.map((file, position) => position === index ? filtered[0] : file));
        } else if (multiple) {
          setValue([...attachedFiles, ...filtered]);
        } else {
          setValue(filtered[0]);
        }

        replaceTargetRef.current = null;
      },
      [accept, maxSize, multiple, setValue, attachedFiles, copy],
    );

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFiles(e.target.files);
        e.target.value = "";
      },
      [handleFiles],
    );

    const handleReplaceChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
      const replacement = replaceTargetRef.current;

      if (replacement) handleFiles(event.target.files, replacement);

      event.target.value = "";
    }, [handleFiles]);

    const handleReplaceFile = useCallback((file: File, index: number) => {
      if (disabled) return;

      replaceTargetRef.current = { file, index };
      replaceInputRef.current?.click();
    }, [disabled]);

    const handlePreviewFile = useCallback((file: File) => setPreviewFile(file), []);

    const handlePreviewOpenChange = useCallback((open: boolean) => {
      if (!open) setPreviewFile(null);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
    }, []);

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);

        if (disabled) return;
        handleFiles(e.dataTransfer.files);
      },
      [disabled, handleFiles],
    );

    const handleClick = useCallback(() => {
      if (disabled) return;
      replaceTargetRef.current = null;
      inputRef.current?.click();
    }, [disabled]);

    // A synthetic input click must not reopen the picker through the dropzone.
    const handleContainerClick = useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        if (event.target === inputRef.current || event.target === replaceInputRef.current) return;

        if (variant === "inline" && !multiple && attachedFiles.length > 0) {
          if (!disabled && fileStatuses?.[0]?.status !== "uploading") handleReplaceFile(attachedFiles[0], 0);

          return;
        }

        handleClick();
      },
      [handleClick, variant, multiple, attachedFiles, disabled, fileStatuses, handleReplaceFile],
    );

    // A refused file needs a replacement rather than another upload attempt.
    const handleChooseAnotherFile = useCallback(() => {
      setFileErrorDialog(null);

      if (disabled) return;

      if (replaceTargetRef.current) replaceInputRef.current?.click();
      else inputRef.current?.click();
    }, [disabled]);

    const handleRemoveFile = useCallback(
      (index: number) => {
        if (!Array.isArray(value)) {
          setValue(null);

          return;
        }

        const next = value.filter((_, i) => i !== index);
        setValue(next.length > 0 ? next : null);
      },
      [value, setValue],
    );

    const invalidBool = field.isInvalid;
    const hasFiles = attachedFiles.length > 0;

    const actionLabel = useMemo(() => {
      if (!hasFiles) return copy.uploadFile;

      return multiple ? copy.addAnotherFile : copy.replaceFile;
    }, [hasFiles, multiple, copy]);

    const derivedSubtitle = useMemo(() => {
      return copy.hint(copy.formatAcceptedTypes(accept), copy.formatSizeLimit(maxSize));
    }, [accept, maxSize, copy]);

    // Explicit empty or null subtitles suppress the derived hint.
    const resolvedSubtitle = subtitle !== undefined ? subtitle : derivedSubtitle;

    return (
      <>
        <div
          ref={ref}
          className={cn(
            "nova-upload-field",
            variant === "inline" && "nova-upload-field--inline",
            dragOver && "nova-upload-field--drag-over",
            hasFiles && "nova-upload-field--has-files",
            invalidBool && "nova-upload-field--invalid",
            disabled && "nova-upload-field--disabled",
            classNames?.root,
            className,
          )}
          onClick={handleContainerClick}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          {...props}
        >
          {/*
            DS-07: this container used to be role="button" + tabIndex wrapping a
            display:none file input, which puts a fake button and a real control
            in the same subtree and announces neither properly. The input is the
            control now - visually hidden but focusable, so Tab reaches it and
            Enter opens the picker natively, with no key handling of our own.
          */}
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            name={name}
            onChange={handleChange}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-invalid={invalidBool || undefined}
            aria-describedby={field.describedBy}
            className="nova-upload-field__input"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept={accept}
            disabled={disabled}
            onChange={handleReplaceChange}
            aria-label={copy.replaceFile}
            aria-hidden="true"
            tabIndex={-1}
            className="nova-upload-field__input"
          />

          {!(variant === "inline" && hasFiles) && (
          <div
            className={cn(
              "nova-upload-field__icon",
              classNames?.icon,
            )}
          >
            <CloudArrowUpIcon size={20} aria-hidden />
          </div>
          )}
          {variant === "inline" ? (
            <div className={cn("nova-upload-field__text", classNames?.text)}>
              <p className={cn("nova-upload-field__title", classNames?.title)}>
                {copy.uploadPrompt}
              </p>
              {resolvedSubtitle ? (
                <p className={cn("nova-upload-field__subtitle", classNames?.subtitle)}>
                  {resolvedSubtitle}
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <p className={cn("nova-upload-field__title", classNames?.title)}>
                {copy.uploadPrompt}
              </p>
              {resolvedSubtitle ? (
                <p className={cn("nova-upload-field__subtitle", classNames?.subtitle)}>
                  {resolvedSubtitle}
                </p>
              ) : null}
            </>
          )}
          {hasFiles && (
            <div className={cn("nova-upload-field__files", classNames?.files)}>
              {attachedFiles.map((file, index) => (
                <UploadFileCard
                  key={index}
                  file={file}
                  index={index}
                  icon={<FileFormatIcon file={file} size={20} />}
                  status={fileStatuses?.[index]}
                  disabled={disabled}
                  labels={copy}
                  classNames={classNames}
                  inline={variant === "inline"}
                  onAdd={variant === "inline" && multiple && index === 0 ? handleClick : undefined}
                  onPreview={handlePreviewFile}
                  onReplace={handleReplaceFile}
                  onRemove={handleRemoveFile}
                  onCancel={onCancel}
                  onRetry={onRetry}
                />
              ))}
            </div>
          )}

          {!(variant === "inline" && hasFiles) && <Button
              variant={variant === "inline" ? "ghost" : "primary"}
              size="md"
              className={cn(
                "nova-upload-field__action",
                classNames?.actionButton,
              )}
              onClick={(e) => {
                e.stopPropagation();
                handleClick();
              }}
              disabled={disabled}
              aria-label={actionLabel}
              title={variant === "inline" ? actionLabel : undefined}
            >
              {variant === "inline" ? <PlusIcon size={20} aria-hidden /> : actionLabel}
          </Button>}
        </div>

        <Modal
          open={fileErrorDialog !== null}
          closeLabel={copy.close}
          onOpenChange={(open) => { if (!open) setFileErrorDialog(null); }}
          title={copy.refusalTitle(fileErrorDialog?.reduce((count, group) => count + group.names.length, 0) ?? 0)}
          description={fileErrorDialog?.map(({ names, reason }) => (
            // One group per reason, so the reason is a unique key.
            <span key={reason} className="nova-upload-field__dialog-refusal">
              <span className="nova-upload-field__dialog-filename">
                {copy.refusalNames(names)}
              </span>
              {reason}
            </span>
          ))}
          classNames={{ footer: "nova-upload-field__dialog-footer" }}
          actions={[
            { label: copy.cancel, variant: "outline" },
            { label: copy.chooseAnotherFile, onClick: handleChooseAnotherFile },
          ]}
        />
        <RecordPreview recordName={previewFile?.name ?? ""} recordId="" items={previewItems} open={previewFile !== null && attachedFiles.includes(previewFile)} onOpenChange={handlePreviewOpenChange} />
      </>
    );
  },
));
