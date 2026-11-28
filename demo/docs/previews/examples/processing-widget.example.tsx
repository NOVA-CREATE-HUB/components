import { useEffect, useRef, useState } from "react";
import { Button, ProcessingWidget, RecordPreview } from "@nova-create-hub/components";
import type { ProcessingItem, RecordPreviewItem } from "@nova-create-hub/components";

const COPY = {
  start: "Start processing demo",
  description: "Demonstration files: two complete and one fails, with an option to try again.",
  checking: "Checking file...",
  reading: "Reading contents...",
  reason: "The demonstration file exceeds the size limit.",
  detail: "Choose a smaller file, then try again.",
};

const sources = [
  { id: "pdf", name: "Preview notes.pdf", src: "/record-preview/notes.pdf" },
  { id: "word", name: "Preview notes.docx", src: "/record-preview/notes.docx" },
  { id: "csv", name: "Tone schedule.csv", src: "/record-preview/notes.csv" },
] satisfies RecordPreviewItem[];

export function ProcessingWidgetExample() {
  const [items, setItems] = useState<ProcessingItem[]>([]);
  const [selected, setSelected] = useState<ProcessingItem>();
  const [previewOpen, setPreviewOpen] = useState(false);
  const attempt = useRef(0);
  const retried = useRef(new Set<string>());
  const active = items.some((item) => item.status === "pending" || item.status === "processing");

  useEffect(() => {
    const latest = items.find((item) => item.id === selected?.id);

    if (latest) setSelected(latest);
  }, [items, selected?.id]);

  useEffect(() => {
    if (!active) return;

    const timer = window.setInterval(() => setItems((current) => current.map((item) => {
      if (item.status === "pending") return { ...item, status: "processing", progress: 10, stage: COPY.checking };

      if (item.status !== "processing") return item;

      const progress = Math.min(100, (item.progress ?? 0) + 20);

      if (item.name.endsWith(".docx") && progress >= 60 && !retried.current.has(item.id)) {
        return { ...item, status: "failed", progress, stage: undefined, failureReason: COPY.reason, failureDetails: [{ file: item.name, message: COPY.detail }], retryable: true };
      }

      return { ...item, progress, status: progress === 100 ? "succeeded" : "processing", stage: progress === 100 ? undefined : COPY.reading };
    })), 1400);

    return () => window.clearInterval(timer);
  }, [active]);

  const current = selected ? items.find((item) => item.id === selected.id) ?? selected : undefined;
  const attachment = sources.find((item) => item.name === current?.name);

  return (
    <>
      <p>{COPY.description}</p>
      <Button variant="outline" onClick={() => {
        attempt.current += 1;
        retried.current.clear();
        setItems(sources.map(({ name }, index) => ({ id: `demo-${attempt.current}-${index}`, reference: `DEMO-${index + 1}`, name, status: index === 1 ? "pending" : "processing", progress: index === 1 ? undefined : index * 20, stage: index === 1 ? undefined : COPY.checking })));
      }}>{COPY.start}</Button>
      <ProcessingWidget items={items} onItemClick={(item) => { setSelected(item); setPreviewOpen(true); }}
        onDismiss={(item) => setItems((currentItems) => currentItems.filter((entry) => entry.id !== item.id))}
        onRetry={(item) => {
          retried.current.add(item.id);
          setItems((currentItems) => currentItems.map((entry) => entry.id === item.id ? { ...entry, status: "processing", progress: 0, failureReason: undefined, failureDetails: undefined, retryable: false, stage: COPY.checking } : entry));
        }} />
      {current ? <RecordPreview recordName={current.name} recordId={current.reference ?? current.id}
        items={current.status === "succeeded" && attachment ? [attachment] : []}
        processing={current.status === "pending" || current.status === "processing"}
        error={current.status === "failed"} open={previewOpen} onOpenChange={setPreviewOpen} /> : null}
    </>
  );
}
