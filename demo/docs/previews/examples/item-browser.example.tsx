import { DownloadSimpleIcon, EyeIcon } from "@phosphor-icons/react/ssr";
import {
  EmptyState,
  FacetFilter,
  FileTypeIcon,
  ItemCard,
  ItemGrid,
  TableDetailCell,
  Table,
  TableContent,
  ViewToggle,
  RecordPreview,
  TableBulkActions,
  useFacetState,
  useViewState,
  type TableColumn,
} from "@nova-create-hub/components";
import { useCallback, useMemo, useState } from "react";

interface RecordRow {
  ref: string;
  title: string;
  filename: string;
  directorate: string;
  type: string;
  source: string;
  filed: string;
  restricted?: boolean;
}

const RECORDS: RecordRow[] = [
  { ref: "CR-2026-0141", title: "Board minutes, September", filename: "minutes.pdf", directorate: "Governance", type: "Minutes", source: "Governance portal", filed: "24 Sept" },
  { ref: "CR-2026-0138", title: "Q3 budget variance", filename: "variance.xlsx", directorate: "Finance", type: "Report", source: "Finance system", filed: "21 Sept" },
  { ref: "CR-2026-0131", title: "Staff handbook amendment", filename: "handbook.docx", directorate: "Human resources", type: "Policy", source: "HR portal", filed: "18 Sept" },
  { ref: "CR-2026-0127", title: "Disciplinary hearing notes", filename: "hearing.pdf", directorate: "Human resources", type: "Case file", source: "HR portal", filed: "15 Sept", restricted: true },
  { ref: "CR-2026-0120", title: "Campus site photos", filename: "site.jpg", directorate: "Facilities", type: "Media", source: "Facilities app", filed: "9 Sept" },
  { ref: "CR-2026-0112", title: "Procurement plan 2027", filename: "plan.pptx", directorate: "Finance", type: "Plan", source: "Procurement", filed: "2 Sept" },
];

function facetOptions(key: "directorate" | "type") {
  const counts = new Map<string, number>();

  for (const record of RECORDS) counts.set(record[key], (counts.get(record[key]) ?? 0) + 1);

  return [...counts].map(([value, count]) => ({ value, label: value, count }));
}

const DIRECTORATES = facetOptions("directorate");

const TYPES = facetOptions("type");

const COLUMNS: TableColumn<RecordRow>[] = [
  {
    id: "title",
    header: "Record",
    accessorKey: "title",
    cell: ({ row }) => (
      <TableDetailCell
        title={row.restricted ? "Restricted" : row.title}
        reference={row.ref}
        icon={<FileTypeIcon file={{ filename: row.filename }} />}
      />
    ),
  },
  { id: "directorate", header: "Directorate", accessorKey: "directorate" },
  { id: "filed", header: "Filed", accessorKey: "filed" },
];

export function ItemBrowserExample() {
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(() => new Set());
  const [previewRecords, setPreviewRecords] = useState<RecordRow[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const openPreview = useCallback((records: RecordRow[]) => {
    setPreviewRecords(records);
    setPreviewOpen(true);
  }, []);

  const downloadRecord = useCallback((record: RecordRow) => {
    const source = recordSource(record);

    if (!source) return;
    const anchor = document.createElement("a");
    anchor.href = source;
    anchor.download = source.substring(source.lastIndexOf("/") + 1);
    anchor.click();
  }, []);

  const rowActions = useMemo(() => [
    { id: "preview", label: "Preview", icon: <EyeIcon aria-hidden="true" />, onClick: (record: RecordRow) => openPreview([record]) },
    { id: "download", label: "Download", icon: <DownloadSimpleIcon aria-hidden="true" />, onClick: downloadRecord, condition: (record: RecordRow) => !record.restricted && Boolean(recordSource(record)) },
  ], [openPreview, downloadRecord]);

  const bulkActions = useMemo(() => [{ id: "preview", label: "Preview selected", icon: <EyeIcon aria-hidden="true" />, onClick: (ids: Set<string | number>) => openPreview(RECORDS.filter((record) => ids.has(record.ref))) }], [openPreview]);

  const selectRecord = useCallback((reference: string, selected: boolean) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);

      if (selected) next.add(reference);
      else next.delete(reference);

      return next;
    });
  }, []);

  // All three live in the URL: reload, share or go back and the screen is the same.
  const [view, setView] = useViewState("records-view");
  const [directorates, setDirectorates] = useFacetState("directorate", { paramPrefix: "records-example" });
  const [types, setTypes] = useFacetState("record_type", { paramPrefix: "records-example" });

  const rows = RECORDS.filter(
    (record) =>
      (directorates.length === 0 || directorates.includes(record.directorate)) &&
      (types.length === 0 || types.includes(record.type)),
  );

  const heading = directorates.length === 1 ? `Records in ${directorates[0]}` : "All records";
  const selectedVisible = rows.filter((record) => selectedIds.has(record.ref)).length;
  const allSelected = rows.length > 0 && selectedVisible === rows.length;
  const bulkBar = <TableBulkActions selectedIds={selectedIds} onClear={() => setSelectedIds(new Set())} actions={bulkActions} />;

  return (
    <div style={{ display: "grid", gap: 16, width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <div style={{ width: 220 }}>
          <FacetFilter label="Directorate" allLabel="All directorates" value={directorates} onValueChange={setDirectorates} options={DIRECTORATES} />
        </div>
        <div style={{ width: 200 }}>
          <FacetFilter label="Record type" allLabel="All record types" value={types} onValueChange={setTypes} options={TYPES} />
        </div>
        <div style={{ marginLeft: "auto" }}>
          <ViewToggle label="Records layout" value={view} onValueChange={setView} />
        </div>
      </div>

      {view === "grid" ? (
        <ItemGrid
          heading={heading}
          countLabel={`${rows.length} ${rows.length === 1 ? "record" : "records"}`}
          listLabel="Records"
          empty={<EmptyState title="No records match these filters" />}
          selection={{ checked: allSelected || (selectedVisible > 0 ? "indeterminate" : false), onCheckedChange: (checked) => {
            setSelectedIds((previous) => {
              const next = new Set(previous);
              rows.forEach((record) => { if (checked) next.add(record.ref); else next.delete(record.ref); });

              return next;
            });
          } }}
          actions={bulkBar}
          bulkActions={selectedIds.size ? bulkActions.map((action) => ({ ...action, onClick: () => action.onClick(selectedIds) })) : undefined}
        >
          {rows.map((record) => (
            <ItemCard
              key={record.ref}
              title={record.title}
              to={`#${record.ref}`}
              file={{ filename: record.filename }}
              restricted={record.restricted}
              owner={record.source}
              meta={`Filed · ${record.filed}`}
              reference={record.ref}
              selected={selectedIds.has(record.ref)}
              onSelectedChange={(selected) => selectRecord(record.ref, selected)}
              menuActions={rowActions.filter((action) => !action.condition || action.condition(record)).map((action) => ({ ...action, onClick: () => action.onClick(record) }))}
            />
          ))}
        </ItemGrid>
      ) : (
        <Table paramPrefix="records-example">
          <TableContent columns={COLUMNS} data={rows} rowKey={(record) => record.ref} selectable selectedIds={selectedIds} onSelectionChange={setSelectedIds} rowActions={rowActions} bulkActions={bulkActions} />
          {bulkBar}
        </Table>
      )}
      <RecordPreview open={previewOpen} onOpenChange={setPreviewOpen} recordName="Sample records" recordId="EXAMPLE" items={previewRecords.map((record) => ({ id: record.ref, name: record.filename, src: recordSource(record), kind: record.filename.endsWith(".jpg") ? "image" : "auto", access: record.restricted ? "denied" : "allowed" }))} />
    </div>
  );
}

function recordSource(record: RecordRow) {
  const parts = record.filename.split(".");
  const extension = parts[parts.length - 1];

  if (extension === "jpg") return "/record-preview/image.svg";

  if (extension === "pptx") return undefined;

  return `/record-preview/notes.${extension}`;
}
