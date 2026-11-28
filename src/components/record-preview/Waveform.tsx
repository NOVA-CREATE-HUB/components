import { useEffect, useRef, useState, type RefObject } from "react";
import type { RecordPreviewItem } from "../../types/record-preview";
import { RECORD_PREVIEW as COPY } from "./labels";
import { PreviewLoading } from "./PreviewLoading";
import { AudioSpectrum, SPECTRUM_BARS } from "./spectrum";

const MAX_DECODE_BYTES = 64 * 1024 * 1024;

const BARS = Array.from({ length: SPECTRUM_BARS }, (_, index) => index);

interface WaveformProps {
  item: RecordPreviewItem;
  src: string;
  media: RefObject<HTMLMediaElement | null>;
}

export function Waveform({ item, src, media }: WaveformProps) {
  const root = useRef<SVGSVGElement>(null);
  const [buffer, setBuffer] = useState<AudioBuffer>();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setBuffer(undefined);

    async function load() {
      let context: AudioContext | undefined;

      try {
        let file = item.file;

        if (!file) {
          const response = await fetch(src, { signal: controller.signal });

          if (!response.ok) throw new Error("Recording download failed");

          if (Number(response.headers.get("content-length")) > MAX_DECODE_BYTES)
            throw new Error("Recording exceeds visualizer decode limit");
          file = await response.blob();
        }

        if (file.size > MAX_DECODE_BYTES)
          throw new Error("Recording exceeds visualizer decode limit");
        context = new AudioContext();
        const result = await context.decodeAudioData(await file.arrayBuffer());

        if (!controller.signal.aborted) {
          setBuffer(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("failed");
      } finally {
        if (context) await context.close();
      }
    }

    void load();

    return () => controller.abort();
  }, [item.file, src]);

  useEffect(() => {
    const player = media.current;
    const svg = root.current;

    if (!player || !svg || !buffer) return;

    const bars = Array.from(
      svg.querySelectorAll<SVGRectElement>("[data-spectrum-bar]"),
    );

    const channels = [
      buffer.getChannelData(0),
      buffer.getChannelData(Math.min(1, buffer.numberOfChannels - 1)),
    ];

    const spectra = [new AudioSpectrum(), new AudioSpectrum()];
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastFrame = 0;
    let waiting = false;

    function paint() {
      if (!player || !buffer) return;

      for (let channel = 0; channel < 2; channel++) {
        const levels = spectra[channel].read(
          channels[channel],
          buffer.sampleRate,
          player.currentTime,
          player.muted ? 0 : player.volume,
        );

        const energy = Math.max(...levels);

        for (let bar = 0; bar < SPECTRUM_BARS; bar++) {
          const envelope = Math.sin(
            ((bar + 1) / (SPECTRUM_BARS + 1)) * Math.PI,
          );

          bars[channel * SPECTRUM_BARS + bar]?.setAttribute(
            "height",
            String(5 + (levels[bar] * 0.65 + energy * envelope * 0.35) * 82),
          );
        }
      }
    }

    function stop() {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }

    function tick(timestamp: number) {
      if (timestamp - lastFrame >= 1000 / 30) {
        paint();
        lastFrame = timestamp;
      }

      frame = window.requestAnimationFrame(tick);
    }

    function sync() {
      stop();
      paint();

      if (
        !player?.paused &&
        !player?.ended &&
        !player?.seeking &&
        !waiting &&
        !motion.matches &&
        document.documentElement.dataset.novaMotion !== "reduced" &&
        document.visibilityState !== "hidden"
      )
        frame = window.requestAnimationFrame(tick);
    }

    function bufferPlayback() {
      waiting = true;
      sync();
    }

    function resumePlayback() {
      waiting = false;
      sync();
    }

    const events = [
      "play",
      "pause",
      "ended",
      "seeking",
      "seeked",
      "ratechange",
      "volumechange",
    ];

    for (const event of events) player.addEventListener(event, sync);
    player.addEventListener("waiting", bufferPlayback);
    player.addEventListener("playing", resumePlayback);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    const preferences = new MutationObserver(sync);
    preferences.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-nova-motion"],
    });
    sync();

    return () => {
      stop();

      for (const event of events) player.removeEventListener(event, sync);
      player.removeEventListener("waiting", bufferPlayback);
      player.removeEventListener("playing", resumePlayback);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      preferences.disconnect();
    };
  }, [buffer, media]);

  return (
    <div
      className="nova-record-preview__waveform nova-record-preview__loading-stage"
      aria-busy={status === "loading"}
    >
      {status === "ready" ? (
        <svg
          ref={root}
          viewBox="0 0 320 200"
          preserveAspectRatio="xMidYMid meet"
          aria-label={COPY.waveform}
          role="img"
        >
          <g
            className="nova-record-preview__spectrum-channel"
            transform="translate(0 94) scale(1 -1)"
          >
            {BARS.map((bar) => (
              <rect
                key={bar}
                data-spectrum-bar
                x={bar * 16 + 3}
                y="0"
                width="10"
                height="5"
                rx="5"
              />
            ))}
          </g>
          <g
            className="nova-record-preview__spectrum-channel nova-record-preview__spectrum-channel--right"
            transform="translate(0 106)"
          >
            {BARS.map((bar) => (
              <rect
                key={bar}
                data-spectrum-bar
                x={bar * 16 + 3}
                y="0"
                width="10"
                height="5"
                rx="5"
              />
            ))}
          </g>
        </svg>
      ) : null}
      {status === "loading" ? (
        <PreviewLoading kind="audio" label={COPY.waveformLoading} />
      ) : null}
      {status === "failed" ? <p role="status">{COPY.waveformFailed}</p> : null}
    </div>
  );
}
