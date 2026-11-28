import { DocumentViewer } from "@nova-create-hub/components";
import { statementWorkbook } from "./worksheet-statement.example";

export function DocumentViewerSheetExample() {
  return (
    <div style={{ height: 640, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <DocumentViewer
        documents={[
          { src: "/samples/file-sample_150kB.pdf", name: "Audit letter.pdf", type: "pdf" },
          // A workbook opens as a sheet. Add `src` (the backend's .xlsx export) to offer a download.
          { workbook: statementWorkbook },
        ]}
        defaultIndex={1}
        style={{ flex: 1, minHeight: 0, height: "100%" }}
      />
    </div>
  );
}
