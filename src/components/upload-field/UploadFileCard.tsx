import { ArrowClockwiseIcon, CheckCircleIcon, EyeIcon, PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useId, useMemo, type MouseEvent, type ReactNode } from "react";
import type { UploadFieldClassNames, UploadFieldFileStatus, UploadFieldLabels } from "../../types/upload-field";
import { cn } from "../../utils/cn";
import { Button } from "../button";
import { ProgressBar } from "../progress-bar";
import { Tooltip } from "../tooltip";

interface UploadFileCardProps {
  file: File;
  index: number;
  icon: ReactNode;
  status?: UploadFieldFileStatus;
  disabled: boolean;
  labels: UploadFieldLabels;
  classNames?: UploadFieldClassNames;
  onAdd?: () => void;
  inline?: boolean;
  onPreview: (file: File) => void;
  onReplace: (file: File, index: number) => void;
  onRemove: (index: number) => void;
  onCancel?: (file: File, index: number) => void;
  onRetry?: (file: File, index: number) => void;
}

export function UploadFileCard({ file, index, icon, status, disabled, labels, classNames, onAdd, inline = false, onPreview, onReplace, onRemove, onCancel, onRetry }: UploadFileCardProps) {
  const stateId = useId();

  const state = useMemo(() => ({
    uploading: status?.status === "uploading",
    completed: status?.status === "completed",
    failed: status?.status === "failed",
    retryable: status?.status === "failed" && status.retryable === true && onRetry !== undefined,
  }), [status?.status, status?.retryable, onRetry]);

  const replace = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onReplace(file, index);
  }, [file, index, onReplace]);

  const preview = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onPreview(file);
  }, [file, onPreview]);

  const remove = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onRemove(index);
  }, [index, onRemove]);

  const cancel = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onCancel?.(file, index);
  }, [file, index, onCancel]);

  const retry = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onRetry?.(file, index);
  }, [file, index, onRetry]);

  const identityContent = (<>
            <span className="nova-upload-field__file-card-icon">{icon}</span>
            <span className="nova-upload-field__file-card-info">
              <span className={cn("nova-upload-field__file-card-name", classNames?.fileName)}>{file.name}</span>
              {!state.uploading && !state.failed ? (
                <span className={cn("nova-upload-field__file-card-size", classNames?.fileSize)}>
                  {labels.formatFileSize(file.size)}
                  {state.completed ? <CheckCircleIcon className={cn("nova-upload-field__file-card-completed-icon", classNames?.completedIcon)} size={14} aria-label={labels.completed} /> : null}
                </span>
              ) : null}
            </span>
  </>);

  return (
    <div className={cn("nova-upload-field__file-card", state.failed && "nova-upload-field__file-card--failed", classNames?.fileCard)} onClick={(event) => {
      event.stopPropagation();

      if (inline && !disabled && !state.uploading && !(event.target instanceof Element && event.target.closest("button"))) onReplace(file, index);
    }}>
      <div className="nova-upload-field__file-main">
        <Tooltip content={labels.replaceFile} className="nova-upload-field__replace-tooltip">
          {inline ? <span className={cn("nova-upload-field__file-card-identity nova-upload-field__file-card-identity--static nova-upload-field__file-card-identity", classNames?.replaceButton)}>{identityContent}</span> : (
          <Button
            variant="ghost"
            className={cn("nova-upload-field__file-card-identity", classNames?.replaceButton)}
            onClick={replace}
            disabled={disabled || state.uploading}
            aria-label={labels.replaceNamedFile(file.name)}
            aria-describedby={state.uploading || state.failed ? stateId : undefined}
          >
            {identityContent}
          </Button>
          )}
        </Tooltip>
        {state.uploading ? (
          <div id={stateId} className="nova-upload-field__file-state">
            <ProgressBar value={status?.progress ?? 0} size="sm" className={cn("nova-upload-field__file-card-progress", classNames?.fileProgress)} aria-label={labels.uploadingFile(file.name)} />
          </div>
        ) : null}
        {state.failed ? (
          <span id={stateId} className={cn("nova-upload-field__file-card-status nova-upload-field__file-state", classNames?.fileStatusText)}>
            <span className="nova-upload-field__file-card-status-dot" aria-hidden />
            <span>{status?.error ?? labels.failed}</span>
            {state.retryable ? <Button variant="ghost" className={cn("nova-upload-field__file-card-retry", classNames?.retryButton)} onClick={retry} disabled={disabled}>{labels.tryAgain}</Button> : null}
          </span>
        ) : null}
      </div>
      <div className={cn("nova-upload-field__file-card-actions", classNames?.fileActions)}>
          {onAdd && <Button variant="ghost" onClick={(event) => { event.stopPropagation(); onAdd(); }} disabled={disabled} aria-label={labels.addAnotherFile} title={labels.addAnotherFile}><PlusIcon size={16} aria-hidden /></Button>}
          {inline && <Button variant="ghost" onClick={replace} disabled={disabled || state.uploading} aria-label={labels.replaceNamedFile(file.name)} title={labels.replaceFile}><ArrowClockwiseIcon size={16} aria-hidden /></Button>}

          <Button variant="ghost" className={cn("nova-upload-field__file-card-preview", classNames?.previewButton)} onClick={preview} aria-label={labels.previewFile(file.name)} aria-haspopup="dialog">
            <EyeIcon size={16} aria-hidden />
          </Button>
          {!disabled && (state.uploading ? (
            <Button variant="ghost" className={cn("nova-upload-field__file-card-cancel", classNames?.cancelButton)} onClick={cancel} aria-label={labels.cancelUpload(file.name)}>
              <XIcon size={16} aria-hidden />
            </Button>
          ) : (
            <Button variant="ghost" className={cn("nova-upload-field__file-card-remove", classNames?.removeButton)} onClick={remove} aria-label={labels.removeFile(file.name)}>
              <TrashIcon size={16} aria-hidden />
            </Button>
          ))}
      </div>
    </div>
  );
}
