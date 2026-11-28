import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, CrosshairIcon, PauseIcon, PlayIcon, SpeakerHighIcon } from "@phosphor-icons/react/ssr";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import type {
  RecordPreviewClassNames,
  RecordPreviewItem,
} from "../../types/record-preview";
import { cn } from "../../utils/cn";
import { Button } from "../button";
import { Dropdown } from "../dropdown";
import { RECORD_PREVIEW as COPY } from "./labels";
import { activeTranscriptLine, formatRecordTime } from "./utils";
import { Waveform } from "./Waveform";
import { PreviewLoading } from "./PreviewLoading";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => ({
  value: String(speed),
  label: `${speed}×`,
}));

const SKIP_SECONDS = 10;

const ARROW_SECONDS = 5;

const PAGE_SECONDS = 30;

/** Where a seek-bar key moves playback, or undefined for keys the range keeps. */
function keyTarget(key: string, now: number, duration: number) {
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return now - ARROW_SECONDS;
    case "ArrowRight":
    case "ArrowUp":
      return now + ARROW_SECONDS;
    case "PageDown":
      return now - PAGE_SECONDS;
    case "PageUp":
      return now + PAGE_SECONDS;
    case "Home":
      return 0;
    case "End":
      return duration;
    default:
      return undefined;
  }
}

interface MediaPreviewProps {
  item: RecordPreviewItem;
  src?: string;
  video: boolean;
  loading?: boolean;
  error?: boolean;
  onTimeChange?: (seconds: number, item: RecordPreviewItem) => void;
  /** Application controls rendered in the transcript header, before Follow. */
  transcriptHeader?: ReactNode;
  classNames?: RecordPreviewClassNames;
}

export function MediaPreview({
  item,
  src,
  video,
  loading,
  error,
  onTimeChange,
  transcriptHeader,
  classNames,
}: MediaPreviewProps) {
  const player = useRef<HTMLMediaElement>(null);

  const attachPlayer = useCallback((element: HTMLMediaElement | null) => {
    player.current = element;
  }, []);

  const transcript = useRef<HTMLDivElement>(null);
  const activeButton = useRef<HTMLButtonElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [follow, setFollow] = useState(true);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState("1");
  const lines = useMemo(() => item.transcript ?? [], [item.transcript]);

  const activeId = useMemo(
    () => activeTranscriptLine(lines, time),
    [lines, time],
  );

  const ready = Boolean(src && !loading && !error && !failed && duration > 0);

  const preparing =
    !error && !failed && (loading || duration === 0 || (video && !videoReady));

  const transcriptStatus =
    item.transcriptStatus ??
    (item.transcript || item.transcriptText ? "ready" : "unavailable");

  const transcriptMessages = {
    loading: COPY.transcriptLoading,
    processing: COPY.transcriptProcessing,
    failed: COPY.transcriptFailed,
    unavailable: COPY.transcriptUnavailable,
    ready: COPY.transcriptEmpty,
  };

  useEffect(() => {
    if (!follow || !activeButton.current || !transcript.current) return;
    const panel = transcript.current;
    const button = activeButton.current;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    panel.scrollTo({
      top: button.offsetTop - panel.clientHeight / 2 + button.clientHeight / 2,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [activeId, follow]);

  const sync = useCallback(
    (event: SyntheticEvent<HTMLMediaElement>) => {
      const media = event.currentTarget;
      setTime(media.currentTime);
      setDuration(Number.isFinite(media.duration) ? media.duration : 0);
      onTimeChange?.(media.currentTime, item);
    },
    [item, onTimeChange],
  );

  const seek = useCallback(
    (seconds: number) => {
      const media = player.current;

      if (!media || !ready || !Number.isFinite(seconds)) return;
      media.currentTime = Math.max(0, Math.min(duration, seconds));
      setTime(media.currentTime);
      onTimeChange?.(media.currentTime, item);
    },
    [duration, ready, item, onTimeChange],
  );

  const seekRange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => seek(Number(event.target.value)),
    [seek],
  );

  const seekByKey = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const media = player.current;

      if (!media) return;
      const target = keyTarget(event.key, media.currentTime, duration);

      if (target === undefined) return;
      event.preventDefault();
      seek(target);
    },
    [duration, seek],
  );

  const skipBack = useCallback(
    () => seek((player.current?.currentTime ?? 0) - SKIP_SECONDS),
    [seek],
  );

  const skipForward = useCallback(
    () => seek((player.current?.currentTime ?? 0) + SKIP_SECONDS),
    [seek],
  );

  const togglePlay = useCallback(async () => {
    const media = player.current;

    if (!media || !ready) return;

    if (!media.paused) {
      media.pause();

      return;
    }

    try {
      await media.play();
    } catch {
      setFailed(true);
    }
  }, [ready]);

  const changeVolume = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    setVolume(value);

    if (player.current) player.current.volume = value;
  }, []);

  const changeSpeed = useCallback((value: string | null) => {
    if (!value) return;
    setSpeed(value);

    if (player.current) player.current.playbackRate = Number(value);
  }, []);

  const followPlayback = useCallback(() => setFollow((value) => !value), []);
  const stopFollowing = useCallback(() => setFollow(false), []);
  const onPlay = useCallback(() => setPlaying(true), []);
  const onPause = useCallback(() => setPlaying(false), []);

  const onError = useCallback(() => {
    setFailed(true);
    setPlaying(false);
  }, []);

  const controls = (
    <div className={cn("nova-record-preview__controls", classNames?.controls)}>
      <div className="nova-record-preview__buttons">
        <Button
          className="nova-record-preview__skip"
          variant="ghost"
          onClick={skipBack}
          disabled={!ready}
          aria-label={COPY.back}
        >
          <ArrowCounterClockwiseIcon aria-hidden size={18} />
        </Button>
        <Button
          className="nova-record-preview__play"
          variant="primary"
          onClick={() => void togglePlay()}
          disabled={!ready}
          aria-label={playing ? COPY.pause : COPY.play}
        >
          {playing ? (
            <PauseIcon aria-hidden size={20} />
          ) : (
            <PlayIcon aria-hidden size={20} />
          )}
        </Button>
        <Button
          className="nova-record-preview__skip"
          variant="ghost"
          onClick={skipForward}
          disabled={!ready}
          aria-label={COPY.forward}
        >
          <ArrowClockwiseIcon aria-hidden size={18} />
        </Button>
      </div>
      <div className="nova-record-preview__progress">
        <span>{formatRecordTime(time)}</span>
        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.01"
          value={time}
          disabled={!ready}
          aria-label={COPY.seek}
          aria-valuetext={formatRecordTime(time)}
          onChange={seekRange}
          onKeyDown={seekByKey}
        />
        <span>{formatRecordTime(duration)}</span>
      </div>
      <div className="nova-record-preview__transport">
        <label className="nova-record-preview__volume">
          <SpeakerHighIcon size={18} aria-hidden />
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={changeVolume}
            disabled={!ready}
            aria-label={COPY.volume}
          />
        </label>
        <Dropdown
          aria-label={COPY.speed}
          options={SPEEDS}
          value={speed}
          onValueChange={changeSpeed}
          disabled={!ready}
        />
      </div>
    </div>
  );

  const untimed = transcriptStatus === "ready" && !lines.length;

  return (
    <div className="nova-record-preview__media-layout">
      {controls}
      <div className="nova-record-preview__split">
        <div
          className={cn(
            "nova-record-preview__media nova-record-preview__loading-stage",
            classNames?.media,
          )}
          aria-busy={Boolean(preparing)}
        >
          {preparing ? (
            <PreviewLoading kind={video ? "video" : "audio"} />
          ) : null}
          {video ? (
            <video
              ref={attachPlayer}
              src={src}
              preload="metadata"
              aria-label={item.name}
              onTimeUpdate={sync}
              onLoadedMetadata={sync}
              onDurationChange={sync}
              onSeeked={sync}
              onPlay={onPlay}
              onPause={onPause}
              onEnded={onPause}
              onError={onError}
              onLoadedData={() => setVideoReady(true)}
              hidden={preparing}
            >
              {item.captionsSrc ? (
                <track
                  kind="captions"
                  src={item.captionsSrc}
                  label={COPY.transcript}
                  default
                />
              ) : (
                <track kind="captions" />
              )}
            </video>
          ) : (
            <>
              <audio
                ref={player}
                src={src}
                preload="metadata"
                onTimeUpdate={sync}
                onLoadedMetadata={sync}
                onDurationChange={sync}
                onSeeked={sync}
                onPlay={onPlay}
                onPause={onPause}
                onEnded={onPause}
                onError={onError}
              />
              {src && !loading && !error && duration > 0 ? (
                <Waveform item={item} src={src} media={player} />
              ) : null}
            </>
          )}
          {error || failed ? <p role="alert">{COPY.failed}</p> : null}
        </div>
        <aside
          className={cn(
            "nova-record-preview__transcript",
            classNames?.transcript,
          )}
          aria-label={COPY.transcript}
        >
          <div className="nova-record-preview__transcript-header">
            <h4>{COPY.transcript}</h4>
            <div className="nova-record-preview__transcript-tools">
              {transcriptHeader}
              <Button
                className="nova-record-preview__follow"
                variant="ghost"
                aria-label={COPY.follow}
                aria-pressed={follow}
                onClick={followPlayback}
              >
                <CrosshairIcon size={18} aria-hidden />
              </Button>
            </div>
          </div>
          <div
            ref={transcript}
            className="nova-record-preview__lines"
            onWheel={stopFollowing}
            onTouchMove={stopFollowing}
          >
            {transcriptStatus === "ready" && lines.length ? (
              lines.map((line, position) => {
                const active = line.id === activeId;

                const speaker =
                  line.speaker &&
                  line.speaker !== lines[position - 1]?.speaker
                    ? line.speaker
                    : undefined;

                const timed =
                  Number.isFinite(line.start) &&
                  Number.isFinite(line.end) &&
                  line.start >= 0 &&
                  line.end > line.start &&
                  line.start < duration;

                const seekLabel = COPY.seekLine(formatRecordTime(line.start));

                return (
                  <button
                    key={line.id}
                    ref={active ? activeButton : undefined}
                    type="button"
                    className="nova-record-preview__line"
                    aria-current={active ? "true" : undefined}
                    disabled={!ready || !timed}
                    onClick={() => seek(line.start)}
                    aria-label={
                      line.speaker
                        ? `${seekLabel}, ${line.speaker}: ${line.text}`
                        : `${seekLabel}: ${line.text}`
                    }
                  >
                    <span className="nova-record-preview__line-time">
                      {formatRecordTime(line.start)}
                    </span>
                    <span className="nova-record-preview__line-body">
                      {speaker ? (
                        <span className="nova-record-preview__line-speaker">
                          {speaker}
                        </span>
                      ) : null}
                      <span className="nova-record-preview__line-text">
                        {line.text}
                      </span>
                    </span>
                  </button>
                );
              })
            ) : untimed && (item.transcriptText || item.transcriptMessage) ? (
              <>
                {item.transcriptMessage ? (
                  <p role="status">{item.transcriptMessage}</p>
                ) : null}
                {item.transcriptText ? (
                  <p className="nova-record-preview__untimed">
                    {item.transcriptText}
                  </p>
                ) : null}
              </>
            ) : (
              <p role="status">
                {item.transcriptMessage ?? transcriptMessages[transcriptStatus]}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
