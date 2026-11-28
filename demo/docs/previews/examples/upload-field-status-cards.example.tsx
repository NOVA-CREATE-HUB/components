import { useCallback, useState } from "react";
import { UploadField } from "@nova-create-hub/components";
import type { UploadFieldRetryableFileStatus } from "@nova-create-hub/components";

interface Attachment {
  file: File;
  status: UploadFieldRetryableFileStatus;
}

const sampleAttachments: Attachment[] = [
  { file: new File(["Month,Requests\nOctober,12\n"], "Monthly-requests.csv", { type: "text/csv" }), status: { status: "uploading", progress: 45 } },
  { file: new File(["Sample supporting notes.\n"], "Supporting-notes.txt", { type: "text/plain" }), status: { status: "completed" } },
  { file: new File(["Sample handover notes.\n"], "Handover-notes.txt", { type: "text/plain" }), status: { status: "failed", error: "The connection was lost.", retryable: true } },
];

export function UploadFieldStatusCardsExample() {
  const [attachments, setAttachments] = useState(sampleAttachments);

  const change = useCallback((value: File | File[] | null) => {
    const files = value ? (Array.isArray(value) ? value : [value]) : [];
    setAttachments((current) => files.map((file) => current.find((entry) => entry.file === file) ?? { file, status: { status: "completed" } }));
  }, []);

  const cancel = useCallback((_file: File, index: number) => {
    setAttachments((current) => current.filter((_entry, position) => position !== index));
  }, []);

  const retry = useCallback((_file: File, index: number) => {
    setAttachments((current) => current.map((entry, position) => position === index ? { ...entry, status: { status: "uploading", progress: 0 } } : entry));
  }, []);

  return (
    <UploadField
      aria-label="Attach supporting documents"
      multiple
      value={attachments.map((entry) => entry.file)}
      fileStatuses={attachments.map((entry) => entry.status)}
      onChange={change}
      onCancel={cancel}
      onRetry={retry}
    />
  );
}
