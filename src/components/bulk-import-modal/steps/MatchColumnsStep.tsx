import { useCallback, useMemo } from "react";
import type {
  BulkImportField,
  SourceColumn,
  SourceColumnMapping,
} from "../../../types/bulk-import-modal";
import { Button } from "../../button/Button";
import { FieldMappingSelect } from "../internal/FieldMappingSelect";

interface MatchColumnsStepProps {
  fields: BulkImportField[];
  allSourceColumns: SourceColumn[];
  previewRows: string[][];
  sourceColumnMapping: SourceColumnMapping;
  excludedColumns: number[];
  onSourceMappingChange: (sourceIndex: number, fieldKey: string | null) => void;
  /** @deprecated Columns no field uses are left out on their own. Kept so callers still typecheck. */
  onToggleExcludedColumn?: (sourceIndex: number) => void;
  onResetMapping: () => void;
}

function MappingStatus({ mapped }: { mapped: boolean }) {
  return (
    <span
      key={mapped ? "complete" : "pending"}
      className={[
        "nova-bulk-import__mapping-status",
        mapped
          ? "nova-bulk-import__mapping-status--complete"
          : "nova-bulk-import__mapping-status--pending",
      ].join(" ")}
      aria-hidden="true"
    >
      {mapped ? (
        <svg
          className="nova-bulk-import__mapping-status-check"
          width="12"
          height="12"
          viewBox="0 0 14 14"
          aria-hidden="true"
        >
          <path
            d="M2 7.5L5.5 11L12 3"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </span>
  );
}

function formatPreviewValue(value: string | undefined): string {
  return value?.trim() ? value.trim() : "Empty";
}

function openLinkedDropdown(fieldKey: string) {
  const control = document.querySelector<HTMLElement>(
    `.nova-bulk-import__target-column-control[data-field-key="${CSS.escape(fieldKey)}"]`,
  );

  control?.querySelector<HTMLButtonElement>(".nova-dropdown__trigger")?.click();
}

/** The column a field takes its values from, or null when it has none yet. */
function columnForField(
  mapping: SourceColumnMapping,
  fieldKey: string,
  excluded: number[],
): number | null {
  for (const [index, mappedKey] of Object.entries(mapping)) {
    if (mappedKey === fieldKey && !excluded.includes(Number(index))) return Number(index);
  }

  return null;
}

/**
 * The fields the import expects across the top, and under each one the
 * column of the uploaded file that fills it. A chosen column shows its first
 * values under the picker, so the match can be checked before going on.
 */
export function MatchColumnsStep({
  fields,
  allSourceColumns,
  previewRows,
  sourceColumnMapping,
  excludedColumns,
  onSourceMappingChange,
  onResetMapping,
}: MatchColumnsStepProps) {
  // File fields are filled per row in the Validate step, never from a column.
  const mappableFields = useMemo(() => fields.filter((field) => field.type !== "file"), [fields]);

  const previewLimit = previewRows.slice(0, 2);

  const columnOptions = useMemo(
    () => allSourceColumns.map((column) => ({ value: String(column.index), label: column.label })),
    [allSourceColumns],
  );

  const usedColumns = new Set(
    mappableFields.flatMap((field) => {
      const index = columnForField(sourceColumnMapping, field.key, excludedColumns);

      return index === null ? [] : [index];
    }),
  );

  const unusedColumns = allSourceColumns.filter((column) => !usedColumns.has(column.index));

  const formatOption = useCallback(
    (
      option: { value: string; label: string } | null,
      state: "selected" | "idle" | "empty",
    ) => (
      <span className="nova-bulk-import__match-colum-dropdown-label">
        {state !== "idle" && <MappingStatus mapped={state === "selected"} />}
        <span>{state === "empty" ? "Select column..." : option?.label}</span>
      </span>
    ),
    [],
  );

  const chooseColumn = (fieldKey: string, current: number | null, next: string | null) => {
    if (next === null) {
      if (current !== null) onSourceMappingChange(current, null);

      return;
    }

    // The modal's handler moves the field off any column that held it before.
    onSourceMappingChange(Number(next), fieldKey);
  };

  return (
    <div className="nova-bulk-import__step nova-bulk-import__step--match">
      <div className="nova-bulk-import__step-header">
        <h3 className="nova-bulk-import__step-title">Match Columns</h3>
        <Button variant="outline" size="sm" onClick={onResetMapping}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
          </svg>
          Reset mapping
        </Button>
      </div>
      <p className="nova-bulk-import__match-toolbar-hint">
        Choose the file column that holds each expected field. Every required field must have a
        column before the import continues.
      </p>

      <div className="nova-bulk-import__match-layout">
        <div className="nova-bulk-import__match-board">
          <p className="nova-bulk-import__match-heading">Expected fields</p>
          <div className="nova-bulk-import__match-track nova-bulk-import__match-track--source">
            {mappableFields.map((field) => (
              <div
                key={field.key}
                className="nova-bulk-import__match-column nova-bulk-import__source-column"
                data-field-key={field.key}
                onClick={() => openLinkedDropdown(field.key)}
              >
                <div className="nova-bulk-import__source-column-header">
                  <button
                    type="button"
                    className="nova-bulk-import__source-column-label"
                    aria-label={`Choose the column for ${field.label}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      openLinkedDropdown(field.key);
                    }}
                  >
                    {field.label}
                  </button>
                  <span
                    className={
                      field.required
                        ? "nova-bulk-import__field-tag nova-bulk-import__field-tag--required"
                        : "nova-bulk-import__field-tag"
                    }
                  >
                    {field.required ? "Required" : "Optional"}
                  </span>
                </div>
                <div className="nova-bulk-import__source-column-preview">
                  {field.description ? (
                    <span className="nova-bulk-import__source-column-preview-row">
                      {field.description}
                    </span>
                  ) : null}
                  {field.example ? (
                    <span className="nova-bulk-import__source-column-preview-row">
                      {`e.g. ${field.example}`}
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <p className="nova-bulk-import__match-heading nova-bulk-import__match-heading--target">
            File columns
          </p>
          <div className="nova-bulk-import__match-track nova-bulk-import__match-track--target">
            {mappableFields.map((field) => {
              const column = columnForField(sourceColumnMapping, field.key, excludedColumns);

              return (
                <div
                  key={field.key}
                  className="nova-bulk-import__match-column nova-bulk-import__target-column"
                >
                  <div
                    className="nova-bulk-import__target-column-control"
                    data-field-key={field.key}
                  >
                    <FieldMappingSelect
                      ariaLabel={`Column for ${field.label}`}
                      value={column === null ? null : String(column)}
                      options={columnOptions}
                      clearable
                      placeholder="Select column..."
                      formatOption={formatOption}
                      invalid={column === null && field.required === true}
                      onChange={(next) => chooseColumn(field.key, column, next)}
                    />
                  </div>
                  {column === null ? null : (
                    <ul
                      className="nova-bulk-import__source-column-preview nova-bulk-import__target-column-samples"
                      aria-label={`Sample values for ${field.label}`}
                    >
                      {previewLimit.map((row, rowIndex) => (
                        <li
                          // Sample rows have no identity beyond their order in the file.
                          key={rowIndex}
                          className="nova-bulk-import__source-column-preview-row"
                        >
                          {formatPreviewValue(row[column])}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {unusedColumns.length > 0 ? (
            <p className="nova-bulk-import__match-unused">
              {`Not imported: ${unusedColumns.map((column) => column.label).join(", ")}`}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
