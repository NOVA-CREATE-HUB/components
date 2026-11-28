import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRef } from "react";
import { Toaster, ToastProvider } from "../toast";
import { Waveform } from "./Waveform";
import { FilePreview } from "./FilePreview";
import { PreviewLoading } from "./PreviewLoading";
import type { RecordPreviewItem } from "../../types/record-preview";
import { MediaPreview } from "./MediaPreview";
import { RecordPreview } from "./RecordPreview";
import { activeTranscriptLine, recordPreviewKind } from "./utils";

const lines = [
  { id: "one", start: 1, end: 3, text: "First sentence." },
  { id: "two", start: 5, end: 8, text: "Second sentence." },
];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("application preview adapters", () => {
  const item: RecordPreviewItem = { id: "secured", name: "Minutes.txt", kind: "text", content: { text: "Default preview" } };

  it("replaces the download menu with an application-owned secured action", async () => {
    const download = vi.fn();
    render(<RecordPreview open recordName="Minutes" recordId="REC-1" items={[item]}
      downloadAction={<button onClick={download}>Secured download</button>} />);
    await userEvent.click(screen.getByRole("button", { name: "Secured download" }));
    expect(download).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Download" })).not.toBeInTheDocument();
    expect(await screen.findByText("Default preview")).toBeInTheDocument();
  });

  it("allows application content while keeping library navigation", async () => {
    const select = vi.fn();
    const preview = vi.fn(() => <p>Versioned transcript</p>);
    render(<RecordPreview open recordName="Minutes" recordId="REC-1" items={[item, { ...item, id: "second" }]}
      renderPreview={preview} onIndexChange={select} />);
    expect(screen.getByText("Versioned transcript")).toBeInTheDocument();
    expect(preview).toHaveBeenCalledWith(expect.objectContaining({ item }));
    await userEvent.click(screen.getByRole("button", { name: /Next attachment/i }));
    expect(select).toHaveBeenCalledWith(1);
  });

  it.each(["denied", "processing", "closed"])("does not render custom content or download for %s items", (state) => {
    const preview = vi.fn(() => <p>Private transcript</p>);
    render(<RecordPreview open={state !== "closed"} processing={state === "processing"}
      recordName="Minutes" recordId="REC-1" items={[{ ...item, access: state === "denied" ? "denied" : "allowed" }]}
      renderPreview={preview} downloadAction={<button>Secured download</button>} />);
    expect(preview).not.toHaveBeenCalled();
    expect(screen.queryByText("Private transcript")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Secured download" })).not.toBeInTheDocument();
  });

  it("uses default rendering when an adapter returns undefined", async () => {
    render(<RecordPreview open recordName="Minutes" recordId="REC-1" items={[item]} renderPreview={() => undefined} />);
    expect(await screen.findByText("Default preview")).toBeInTheDocument();
  });
});

describe("worksheet preview", () => {
  it("switches legacy sheets through Worksheet and reports the existing row limit", async () => {
    const { rerender } = render(<RecordPreview open recordName="Figures" recordId="REC-1" items={[{
      id: "figures", name: "figures.xlsx", content: { sheets: [
        { name: "First", rows: Array.from({ length: 501 }, (_, index) => [String(index)]), totalRows: 501 },
        { name: "Second", rows: [["001", "12"]], totalRows: 1 },
      ] },
    }]} />);

    expect(await screen.findByRole("grid", { name: /^First worksheet\./ })).toBeVisible();
    expect(screen.getByText("First 500 of 501 rows")).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: "Second" }));
    expect(screen.getByRole("grid", { name: /^Second worksheet\./ })).toBeVisible();
    expect(screen.getByRole("gridcell", { name: "001" })).toBeVisible();
    expect(screen.queryByText("First 500 of 501 rows")).not.toBeInTheDocument();

    rerender(<RecordPreview open recordName="Figures" recordId="REC-1" items={[{
      id: "figures", name: "figures.xlsx", content: { sheets: [
        { name: "Replacement", rows: Array.from({ length: 601 }, (_, index) => [String(index)]), totalRows: 601 },
      ] },
    }]} />);
    expect(await screen.findByRole("grid", { name: /^Replacement worksheet\./ })).toBeVisible();
    expect(screen.getByText("First 500 of 601 rows")).toBeVisible();
  });
});

describe("preview loading", () => {
  it.each(["pdf", "word", "sheet", "image", "text", "video", "audio"] as const)(
    "shows a decorative SVG for %s without announcing its internal shapes",
    (kind) => {
      const { container } = render(<PreviewLoading kind={kind} />);
      expect(screen.getByRole("status")).toHaveAttribute("data-kind", kind);
      expect(container.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(container.querySelector("canvas")).toBeNull();
    },
  );

  it("keeps the image loader until the image loads and exposes failures", () => {
    const { container } = render(
      <FilePreview item={{ id: "image", name: "Scan.png" }} src="/scan.png" />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("data-kind", "image");
    expect(container.querySelector(".nova-document-viewer")).not.toBeNull();
    const image = container.querySelector("img")!;
    expect(image).not.toBeVisible();
    fireEvent.load(image);
    expect(screen.queryByRole("status")).toBeNull();
    expect(image).toBeVisible();
    fireEvent.error(image);
    expect(screen.getByRole("alert")).toBeVisible();
  });

  it("keeps the PDF loader until the internal renderer finishes", () => {
    const { container } = render(
      <FilePreview item={{ id: "pdf", name: "Scan.pdf" }} src="/scan.pdf" />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("data-kind", "pdf");
    expect(container.querySelector(".nova-document-viewer")).not.toBeNull();
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector(".nova-document-viewer")).not.toHaveAttribute("hidden");
    expect(container.querySelector(".nova-document-viewer")).toHaveAttribute("data-loading");
    expect(container.querySelector(".nova-document-viewer__pdf")).toHaveAttribute("aria-busy", "true");
  });
});

describe("record inference and timing", () => {
  it.each([
    ["notes.docx", "word"],
    ["data.csv", "sheet"],
    ["record.wav", "audio"],
    ["clip.webm", "video"],
    ["scan.pdf", "pdf"],
    ["image.png", "image"],
    ["notes.json", "text"],
    ["archive.zip", "unsupported"],
  ])("infers %s", (name, kind) => {
    expect(recordPreviewKind({ id: "file", name })).toBe(kind);
  });

  it("uses MIME types for extensionless protected sources and respects overrides", () => {
    expect(
      recordPreviewKind({ id: "x", name: "Recording", mimeType: "audio/mpeg" }),
    ).toBe("audio");
    expect(
      recordPreviewKind({
        id: "x",
        name: "Recording",
        mimeType: "audio/mpeg",
        kind: "unsupported",
      }),
    ).toBe("unsupported");
  });

  it("leaves gaps and exclusive ends unhighlighted", () => {
    expect(activeTranscriptLine(lines, 1)).toBe("one");
    expect(activeTranscriptLine(lines, 3)).toBeUndefined();
    expect(activeTranscriptLine(lines, 4)).toBeUndefined();
    expect(activeTranscriptLine(lines, 5)).toBe("two");
    expect(activeTranscriptLine(lines, 8)).toBeUndefined();
  });

  it("does not activate invalid timing", () => {
    expect(
      activeTranscriptLine(
        [{ id: "bad", start: -1, end: 5, text: "Invalid" }],
        1,
      ),
    ).toBeUndefined();
    expect(
      activeTranscriptLine(
        [{ id: "bad", start: 2, end: 2, text: "Invalid" }],
        2,
      ),
    ).toBeUndefined();
  });
});

describe("RecordPreview", () => {
  it("shows a static processing state without fetching attachments or offering downloads", () => {
    const { rerender } = render(
      <RecordPreview
        recordName="Evidence"
        recordId="REF-1"
        open
        processing
        items={[
          {
            id: "audio",
            name: "Recording.wav",
            src: "/record-preview/tones.wav",
          },
        ]}
      />,
    );

    expect(screen.getByText("This record is being processed.")).toBeVisible();
    expect(document.querySelector("audio, video, iframe")).toBeNull();
    expect(screen.queryByRole("link", { name: "Download" })).toBeNull();
    expect(
      document.querySelector(".nova-record-preview__processing svg"),
    ).toBeTruthy();
    expect(document.querySelector(".nova-record-preview__loading")).toBeNull();
    rerender(
      <RecordPreview
        recordName="Evidence"
        recordId="REF-1"
        open
        processing
        processingLabel="Checking this record."
        items={[]}
      />,
    );
    expect(screen.getByText("Checking this record.")).toBeVisible();
  });

  const items: RecordPreviewItem[] = [
    {
      id: "one",
      name: "Notes.txt",
      kind: "text",
      content: { text: "Original attachment text." },
    },
    {
      id: "two",
      name: "Second.txt",
      kind: "text",
      content: { text: "Second attachment text." },
    },
  ];

  it("keeps an animated download icon in the header and offers current or ZIP downloads", async () => {
    render(
      <ToastProvider>
        <RecordPreview
          defaultOpen
          recordName="Meeting"
          recordId="REC-42"
          items={[{ id: "image", name: "Scan.png", src: "/scan.png" }]}
        />
        <Toaster />
      </ToastProvider>,
    );

    const download = screen.getByRole("button", {
      name: "Download",
    });

    expect(download.closest(".nova-record-preview__header")).toHaveTextContent(
      "Record preview",
    );
    await userEvent.click(download);
    expect(download).toHaveAttribute("data-animating", "true");
    expect(
      screen.getByRole("button", { name: "Download all attachments" }),
    ).toBeVisible();

    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    await userEvent.click(
      screen.getByRole("button", { name: "Download current document" }),
    );
    expect(click).toHaveBeenCalledOnce();
    expect(
      await screen.findByText("Download requested for Scan.png."),
    ).toBeVisible();
  });

  it("never loads denied media and submits a trimmed access reason with retry on failure", async () => {
    const item: RecordPreviewItem = {
      id: "private",
      name: "Private.wav",
      src: "/private.wav",
      access: "denied",
    };

    const request = vi
      .fn()
      .mockRejectedValueOnce(new Error("failed"))
      .mockResolvedValueOnce(undefined);

    render(
      <RecordPreview
        defaultOpen
        recordName="Meeting"
        recordId="REC-42"
        items={[item]}
        onRequestAccess={request}
      />,
    );
    expect(
      screen.getByText("Access to this document is restricted."),
    ).toBeVisible();
    expect(document.querySelector("audio, video, iframe, img")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Request access" }),
    );
    const popup = screen.getByRole("dialog", { name: "Request access" });

    const textarea = screen.getByRole("textbox", {
      name: "Reason for requesting access",
    });

    await userEvent.type(textarea, "  Reviewing the meeting  ");
    const submit = popup.querySelectorAll("button")[1];
    await userEvent.click(submit);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request could not be sent.",
    );
    await userEvent.click(submit);
    expect(request).toHaveBeenLastCalledWith({
      item,
      recordId: "REC-42",
      reason: "Reviewing the meeting",
    });
    expect(
      await screen.findByText("The access request has been sent."),
    ).toBeVisible();
  });

  it("opens a Modal with record identity, changes attachments and restores trigger focus", async () => {
    const user = userEvent.setup();
    render(
      <RecordPreview
        recordName="Board meeting"
        recordId="REC-42"
        items={items}
        trigger={<button>Open preview</button>}
      />,
    );
    await user.click(screen.getByText("Open preview"));
    expect(screen.getByRole("dialog", { name: "Record preview" })).toHaveClass(
      "nova-modal",
    );
    expect(screen.getByText("Board meeting · REC-42")).toBeVisible();
    expect(screen.getByText("Original attachment text.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Next attachment" }));
    expect(screen.getByText("Second attachment text.")).toBeVisible();
    expect(
      screen.queryByText("Original attachment text."),
    ).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Open preview")).toHaveFocus();
  });

  it("reports controlled selection without changing the selected attachment", async () => {
    const onIndexChange = vi.fn();
    render(
      <RecordPreview
        defaultOpen
        index={0}
        onIndexChange={onIndexChange}
        recordName="Meeting"
        recordId="REC-42"
        items={items}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Next attachment" }),
    );
    expect(onIndexChange).toHaveBeenCalledWith(1);
    expect(screen.getByText("Original attachment text.")).toBeVisible();
  });

  it("renders text safely rather than interpreting uploaded markup", () => {
    render(
      <RecordPreview
        defaultOpen
        recordName="Meeting"
        recordId="REC-42"
        items={[
          {
            id: "safe",
            name: "Notes.txt",
            kind: "text",
            content: { text: "<script>window.bad=true</script>" },
          },
        ]}
      />,
    );
    expect(screen.getByText("<script>window.bad=true</script>")).toBeVisible();
    expect(document.querySelector(".nova-record-preview script")).toBeNull();
  });

  it("distinguishes an empty record from a failed load", () => {
    const props = {
      defaultOpen: true,
      recordName: "Meeting",
      recordId: "REC-42",
      items: [],
    };

    const { rerender } = render(<RecordPreview {...props} />);
    expect(screen.getByText(/No attachments/)).toBeVisible();
    rerender(<RecordPreview {...props} error />);
    expect(screen.getByRole("alert")).toHaveTextContent(/could not be opened/);
  });
});

describe("SVG audio visualizer", () => {
  function WaveformFixture() {
    const media = useRef<HTMLMediaElement>(null);

    return (
      <>
        <video
          ref={(element) => {
            media.current = element;
          }}
        />
        <Waveform
          item={{ id: "wave", name: "Recording.wav" }}
          src="/recording.wav"
          media={media}
        />
      </>
    );
  }

  it("renders stereo SVG bars from real decoded audio and updates them when seeking or muting", async () => {
    const samples = Float32Array.from({ length: 48000 }, (_, index) =>
      index < 24000 ? 0.3 * Math.sin((2 * Math.PI * 1000 * index) / 48000) : 0,
    );

    const close = vi.fn();
    vi.stubGlobal(
      "AudioContext",
      class {
        decodeAudioData = async () => ({
          sampleRate: 48000,
          numberOfChannels: 1,
          getChannelData: () => samples,
        });
        close = close;
      },
    );
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(new Uint8Array([0])),
    );
    const { container } = render(<WaveformFixture />);

    const svg = await screen.findByRole("img", {
      name: "Stereo audio visualizer",
    });

    expect(svg.tagName.toLowerCase()).toBe("svg");
    expect(container.querySelector("canvas")).toBeNull();
    const bars = Array.from(svg.querySelectorAll("[data-spectrum-bar]"));
    expect(bars).toHaveLength(40);
    // The SVG mounts on commit and its bars are painted by the effect after it.
    await waitFor(() =>
      expect(
        bars.some((bar) => Number(bar.getAttribute("height")) > 40),
      ).toBe(true),
    );
    const video = container.querySelector("video")!;
    video.currentTime = 0.7;
    fireEvent.seeked(video);
    expect(bars.every((bar) => bar.getAttribute("height") === "5")).toBe(true);
    video.currentTime = 0;
    video.muted = true;
    fireEvent.volumeChange(video);
    expect(bars.every((bar) => bar.getAttribute("height") === "5")).toBe(true);
    expect(close).toHaveBeenCalledOnce();
  });
});

describe("timed media transcript", () => {
  it("seeks a clicked sentence, highlights only the current line and clears gaps", async () => {
    const scrollTo = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });

    const item: RecordPreviewItem = {
      id: "video",
      name: "Meeting.webm",
      transcript: lines,
    };

    const { container } = render(
      <MediaPreview item={item} src="/meeting.webm" video />,
    );

    const video = container.querySelector("video")!;
    Object.defineProperty(video, "duration", { configurable: true, value: 10 });
    fireEvent.loadedMetadata(video);
    await userEvent.click(
      screen.getByRole("button", { name: "Seek to 0:05: Second sentence." }),
    );
    expect(video.currentTime).toBe(5);
    expect(video.paused).toBe(true);
    expect(container.querySelectorAll('[aria-current="true"]')).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Seek to 0:05: Second sentence." }),
    ).toHaveAttribute("aria-current", "true");
    fireEvent.change(
      screen.getByRole("slider", { name: "Playback position" }),
      { target: { value: "4" } },
    );
    expect(video.currentTime).toBe(4);
    expect(container.querySelector('[aria-current="true"]')).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Follow playback" }),
    );
    expect(
      screen.getByRole("button", { name: "Follow playback" }),
    ).toHaveAttribute("aria-pressed", "false");
    video.currentTime = 1;
    fireEvent.timeUpdate(video);
    expect(container.querySelector('[aria-current="true"]')).toHaveTextContent(
      "First sentence.",
    );
    fireEvent.error(video);
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    expect(screen.getByText("Second sentence.")).toBeVisible();
  });

  it("renders the transcript while media loads and disables seeking", () => {
    render(
      <MediaPreview
        item={{ id: "audio", name: "Meeting.wav", transcript: lines }}
        video={false}
        loading
      />,
    );
    expect(screen.getByText("First sentence.")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Seek to 0:01: First sentence." }),
    ).toBeDisabled();
    expect(
      screen.getByRole("slider", { name: "Playback position" }),
    ).toBeDisabled();
  });
});

describe("recording transcript and player", () => {
  beforeEach(() => {
    // jsdom has no layout; follow mode scrolls the transcript to the active line.
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: vi.fn(),
    });
  });

  function readyAudio(container: HTMLElement, seconds = 60) {
    const audio = container.querySelector("audio")!;
    Object.defineProperty(audio, "duration", {
      configurable: true,
      value: seconds,
    });
    fireEvent.loadedMetadata(audio);

    return audio;
  }

  function stubDecoder() {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  }

  it("names each speaker once per run of their lines", () => {
    const { container } = render(
      <MediaPreview
        item={{
          id: "sitting",
          name: "Sitting.wav",
          transcript: [
            { id: "a", start: 0, end: 2, text: "Opening.", speaker: "Speaker 1" },
            { id: "b", start: 2, end: 4, text: "Agenda.", speaker: "Speaker 1" },
            { id: "c", start: 4, end: 6, text: "Question.", speaker: "Speaker 2" },
          ],
        }}
        video={false}
        loading
      />,
    );

    const names = Array.from(
      container.querySelectorAll(".nova-record-preview__line-speaker"),
    ).map((node) => node.textContent);

    expect(names).toEqual(["Speaker 1", "Speaker 2"]);
    expect(
      screen.getByRole("button", { name: "Seek to 0:04, Speaker 2: Question." }),
    ).toBeInTheDocument();
    const lineButtons = container.querySelectorAll(".nova-record-preview__line");
    expect(lineButtons[0]).toHaveTextContent("Speaker 1");
    expect(lineButtons[1]).not.toHaveTextContent("Speaker 1");
    expect(lineButtons[2]).toHaveTextContent("Speaker 2");
  });

  it("puts application controls in the transcript header", () => {
    stubDecoder();
    render(
      <RecordPreview
        open
        recordName="Sitting"
        recordId="REC-1"
        items={[{ id: "audio", name: "Sitting.wav", kind: "audio", src: "/sitting.wav" }]}
        renderTranscriptHeader={() => <button type="button">Version 2</button>}
      />,
    );
    const panel = screen.getByRole("complementary", { name: "Transcript" });
    expect(within(panel).getByRole("button", { name: "Version 2" })).toBeInTheDocument();
  });

  it("heads untimed words with the application's message", () => {
    render(
      <MediaPreview
        item={{
          id: "sitting",
          name: "Sitting.wav",
          transcriptStatus: "ready",
          transcriptText: "First words.\nSecond words.",
          transcriptMessage: "This version kept the words but not when they were said.",
        }}
        video={false}
        loading
      />,
    );
    expect(
      screen.getByText("This version kept the words but not when they were said."),
    ).toHaveAttribute("role", "status");
    expect(screen.getByText(/First words\.\s+Second words\./)).toBeVisible();
  });

  it("replaces the built-in status message when the application gives one", () => {
    render(
      <MediaPreview
        item={{
          id: "sitting",
          name: "Sitting.wav",
          transcriptStatus: "processing",
          transcriptMessage: "Transcribing this recording. The transcript will appear here once it is ready.",
        }}
        video={false}
        loading
      />,
    );
    expect(
      screen.getByText("Transcribing this recording. The transcript will appear here once it is ready."),
    ).toHaveAttribute("role", "status");
    expect(screen.queryByText("Transcribing this recording...")).toBeNull();
  });

  it("moves 5 seconds with the arrow keys and 30 with the page keys on the seek bar", () => {
    stubDecoder();

    const { container } = render(
      <MediaPreview item={{ id: "a", name: "Sitting.wav", transcript: lines }} src="/sitting.wav" video={false} />,
    );

    const audio = readyAudio(container);
    const slider = screen.getByRole("slider", { name: "Playback position" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(audio.currentTime).toBe(5);
    fireEvent.keyDown(slider, { key: "PageUp" });
    expect(audio.currentTime).toBe(35);
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(audio.currentTime).toBe(30);
    fireEvent.keyDown(slider, { key: "ArrowUp" });
    expect(audio.currentTime).toBe(35);
    fireEvent.keyDown(slider, { key: "PageDown" });
    expect(audio.currentTime).toBe(5);
    fireEvent.keyDown(slider, { key: "ArrowUp" });
    expect(audio.currentTime).toBe(10);
    fireEvent.keyDown(slider, { key: "ArrowDown" });
    expect(audio.currentTime).toBe(5);
    fireEvent.keyDown(slider, { key: "End" });
    expect(audio.currentTime).toBe(60);
    fireEvent.keyDown(slider, { key: "Home" });
    expect(audio.currentTime).toBe(0);
  });

  it("reaches the player before any transcript line with the keyboard", async () => {
    stubDecoder();

    const { container } = render(
      <MediaPreview item={{ id: "a", name: "Sitting.wav", transcript: lines }} src="/sitting.wav" video={false} />,
    );

    readyAudio(container);
    await userEvent.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Back 10 seconds" }),
    );
    expect(
      container.querySelector(".nova-record-preview__controls")?.contains(document.activeElement),
    ).toBe(true);
  });

  it("skips back and forward ten seconds", async () => {
    stubDecoder();

    const { container } = render(
      <MediaPreview item={{ id: "a", name: "Sitting.wav" }} src="/sitting.wav" video={false} />,
    );

    const audio = readyAudio(container);
    audio.currentTime = 30;
    await userEvent.click(screen.getByRole("button", { name: "Back 10 seconds" }));
    expect(audio.currentTime).toBe(20);
    await userEvent.click(screen.getByRole("button", { name: "Forward 10 seconds" }));
    expect(audio.currentTime).toBe(30);
  });

  it("disables the skip buttons until the recording is ready", () => {
    render(<MediaPreview item={{ id: "a", name: "Sitting.wav" }} video={false} loading />);
    expect(screen.getByRole("button", { name: "Back 10 seconds" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Forward 10 seconds" })).toBeDisabled();
  });
});
