import type { BulkImportField } from "../../../types/bulk-import-modal";
import { UploadField } from "../../upload-field/UploadField";
import { getFieldExampleValue } from "../utils/validateFieldValue";

/** Matches UploadField's own size wording, so the two lines read as one sentence. */
function formatMaxSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;

  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;

  return `${(bytes / (1024 * 1024)).toFixed(0)}MB`;
}

interface UploadStepProps {
  fields: BulkImportField[];
  parseError: string | null;
  isParsing: boolean;
  maxFileSizeBytes: number;
  onFileSelected: (file: File) => void;
  uploadedFile?: File | null;
  onRemoveFile?: () => void;
}

export function UploadStep({
  fields,
  parseError,
  isParsing,
  maxFileSizeBytes,
  onFileSelected,
  uploadedFile,
  onRemoveFile,
}: UploadStepProps) {
  return (
    <div className="nova-bulk-import__step nova-bulk-import__step--upload">
      <h3 className="nova-bulk-import__step-title">Upload Document</h3>

      <div className="nova-bulk-import__expected">
        <p className="nova-bulk-import__expected-title">Expected columns</p>
        <p className="nova-bulk-import__expected-note">
          Columns can be matched or left out in the next steps.
        </p>

        <div className="nova-bulk-import__expected-table-wrap">
          <table className="nova-bulk-import__expected-table">
            <thead>
              <tr>
                {fields.map((field) => (
                  <th key={field.key}>{field.label.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {fields.map((field) => (
                  <td key={field.key}>{getFieldExampleValue(field)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="nova-bulk-import__upload-area">
        <UploadField
          aria-label="Upload a spreadsheet to import"
          value={uploadedFile ?? undefined}
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          /* "Spreadsheet files" reads better here than naming each format, and
             saying it locally keeps the special case out of UploadField. */
          subtitle={
            maxFileSizeBytes
              ? `Only Spreadsheet files are supported. Maximum filesize ${formatMaxSize(maxFileSizeBytes)}.`
              : "Only Spreadsheet files are supported."
          }
          maxSize={maxFileSizeBytes}
          disabled={isParsing}
          invalid={!!parseError}
          onChange={(file) => {
            if (file && !Array.isArray(file)) {
              onFileSelected(file);
            } else if (!file) {
              onRemoveFile?.();
            }
          }}
        />
      </div>

      {parseError && (
        <p className="nova-bulk-import__error" role="alert">
          {parseError}
        </p>
      )}
    </div>
  );
}
