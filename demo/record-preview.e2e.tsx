import { createRoot } from "react-dom/client";
import {
  RecordPreview,
  Toaster,
  ToastProvider,
  type RecordPreviewItem,
} from "@nova-create-hub/components";
import { items } from "./docs/previews/examples/record-preview.example";
import "../src/styles/theme.css";

const params = new URLSearchParams(window.location.search);

document.documentElement.dataset.novaTheme =
  params.get("theme") === "dark" ? "dark" : "light";

const state = params.get("state");

const attachments: RecordPreviewItem[] =
  state === "denied"
    ? [
        {
          id: "private",
          name: "Private.pdf",
          src: "/must-not-load.pdf",
          access: "denied",
        },
        { id: "public", name: "notes.txt", src: "/record-preview/notes.txt" },
      ]
    : state === "failed"
      ? [{ id: "failed", name: "Missing.txt", src: "/missing-file.txt" }]
      : items;

let attempts = 0;

const previewAttachments = params.has("longName")
  ? attachments.map((item, index) => index === 0 ? {
      ...item,
      name: "Preview recording with a very long descriptive attachment name for the release review.wav",
    } : item)
  : attachments;

const visibleAttachments = params.has("single")
  ? [previewAttachments[Number(params.get("index") ?? 0)]]
  : previewAttachments;

async function requestAccess(request: { reason: string }) {
  attempts++;

  if (attempts === 1) throw new Error("Demonstration failure");
  document.documentElement.dataset.requestReason = request.reason;
}

const root = document.getElementById("root");

if (!root) throw new Error("Missing preview fixture root");

createRoot(root).render(
  <ToastProvider>
    <RecordPreview
      defaultOpen
      size={params.has("compact") ? "default" : "max"}
      recordName="Preview fixtures"
      recordId="REC-001"
      items={visibleAttachments}
      defaultIndex={params.has("single") ? 0 : Number(params.get("index") ?? 0)}
      processing={state === "processing"}
      loading={state === "loading"}
      onRequestAccess={requestAccess}
    />
    <Toaster />
  </ToastProvider>,
);
