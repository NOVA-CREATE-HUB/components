import {
  Button,
  RecordPreview,
  ToastProvider,
  Toaster,
  type RecordPreviewItem,
} from "@nova-create-hub/components";

export const items: RecordPreviewItem[] = [
  {
    id: "tone-recording",
    name: "Waveform test recording.wav",
    src: "/record-preview/tones.wav",
    transcript: [
      {
        id: "first",
        start: 0,
        end: 4,
        text: "The first tone starts here.",
        speaker: "Test annotations",
      },
      {
        id: "second",
        start: 4,
        end: 8,
        text: "The second tone starts here.",
        speaker: "Test annotations",
      },
      {
        id: "third",
        start: 8,
        end: 12,
        text: "The third tone starts here.",
        speaker: "Test annotations",
      },
      {
        id: "fourth",
        start: 12,
        end: 16,
        text: "The fourth tone starts here.",
        speaker: "Test annotations",
      },
      {
        id: "fifth",
        start: 16,
        end: 20,
        text: "The final tone starts here.",
        speaker: "Test annotations",
      },
    ],
  },
  { id: "text", name: "Preview notes.txt", src: "/record-preview/notes.txt" },
  { id: "word", name: "Preview notes.docx", src: "/record-preview/notes.docx" },
  {
    id: "sheet",
    name: "Tone schedule.xlsx",
    src: "/record-preview/notes.xlsx",
  },
  { id: "csv", name: "Quoted values.csv", src: "/record-preview/notes.csv" },
  { id: "image", name: "Preview image.svg", src: "/record-preview/image.svg" },
  { id: "pdf", name: "Preview notes.pdf", src: "/record-preview/notes.pdf" },
  {
    id: "video",
    name: "Waveform test video.webm",
    src: "/record-preview/tones.webm",
    transcript: [
      {
        id: "video-first",
        start: 0,
        end: 4,
        text: "The test video begins here.",
      },
      {
        id: "video-second",
        start: 4,
        end: 8,
        text: "Click this line to seek to four seconds.",
      },
    ],
  },
  {
    id: "unsupported",
    name: "Archive.zip",
    src: "/record-preview/tones.wav",
    kind: "unsupported",
  },
];

export function RecordPreviewExample() {
  return (
    <ToastProvider>
      <RecordPreview
        recordName="Preview test fixtures"
        recordId="DEMO-001"
        items={items}
        trigger={<Button>Open record preview</Button>}
      />
      <Toaster />
    </ToastProvider>
  );
}
