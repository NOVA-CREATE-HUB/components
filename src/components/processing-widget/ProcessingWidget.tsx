import { ArrowCounterClockwiseIcon, CaretDownIcon, CaretUpIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ProcessingItem, ProcessingWidgetLabels, ProcessingWidgetProps } from "../../types/processing-widget";
import { cn } from "../../utils/cn";
import { Button } from "../button";
import { Card, CardActions, CardHeader, CardTitle } from "../card";
import { FileTypeIcon } from "../item-browser";
import { Popover, PopoverContent, PopoverPortal, PopoverTrigger } from "../popover";
import { TableDetailCell } from "../table-detail-cell";
import { PROCESSING_WIDGET } from "./labels";
import { StatusIcon } from "./StatusIcon";
import "./styles/processing-widget.css";

function percentage(item: ProcessingItem) {
  return item.progress != null && Number.isFinite(item.progress)
    ? Math.max(0, Math.min(100, item.progress))
    : undefined;
}

interface ItemProps {
  item: ProcessingItem;
  copy: ProcessingWidgetLabels;
  paused: boolean;
  delay: number;
  dismissible: boolean;
  onOpen?: ProcessingWidgetProps["onItemClick"];
  onDismiss: (item: ProcessingItem) => void;
  onRetry?: ProcessingWidgetProps["onRetry"];
}

function ProcessingRow({ item, copy, paused, delay, dismissible, onOpen, onDismiss, onRetry }: ItemProps) {
  const [leaving, setLeaving] = useState(false);
  const dismissal = useRef({ item, onDismiss });
  const terminal = item.status === "succeeded" || item.status === "failed";
  const progress = percentage(item);
  const dismiss = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    dismissal.current = { item, onDismiss };
  }, [item, onDismiss]);

  useEffect(() => {
    if (item.status !== "succeeded" || !dismissible || paused || delay <= 0) return;

    const timer = window.setTimeout(dismiss, delay);

    return () => window.clearTimeout(timer);
  }, [item.status, dismissible, paused, delay, dismiss]);

  useEffect(() => {
    if (!leaving) return;

    const timer = window.setTimeout(() => dismissal.current.onDismiss(dismissal.current.item), 200);

    return () => window.clearTimeout(timer);
  }, [leaving]);

  const identity = (
    <TableDetailCell title={item.name} reference={item.reference} imageSrc={item.imageSrc}
      icon={<FileTypeIcon file={item.file ?? { filename: item.name }} size={32} />} />
  );

  return (
    <li className={cn("nova-processing-widget__item", leaving && "nova-processing-widget__item--leaving")} data-status={item.status}>
      <div className="nova-processing-widget__item-heading">
        {onOpen ? (
          <Button variant="ghost" className="nova-processing-widget__open" aria-label={copy.open(item.name)} onClick={() => {
            onOpen(item);

            if (item.status === "succeeded" && dismissible) dismiss();
          }}>{identity}</Button>
        ) : identity}
        {item.status === "failed" ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" aria-label={copy.details(item.name)} title={copy.details(item.name)} className="nova-processing-widget__status-action">
                <StatusIcon status="failed" />
              </Button>
            </PopoverTrigger>
            <PopoverPortal>
              <PopoverContent side="top" align="end" collisionPadding={16} aria-label={copy.details(item.name)} className="nova-processing-widget__details">
                <p>{item.failureReason || copy.failureFallback}</p>
                {item.failureDetails?.length ? <ul>{item.failureDetails.map((detail, index) => <li key={`${detail.field ?? detail.file ?? ""}:${index}`}>
                  {detail.field ? <strong>{detail.field}: </strong> : detail.file && detail.file !== item.name ? <strong>{detail.file}: </strong> : null}{detail.message}
                </li>)}</ul> : null}
                {item.retryBlockReason && !item.retryable ? <p>{item.retryBlockReason}</p> : null}
              </PopoverContent>
            </PopoverPortal>
          </Popover>
        ) : <StatusIcon key={item.status} status={item.status} progress={progress} label={terminal ? undefined : copy.progress(item.name)} />}
        {item.status === "failed" && item.retryable && onRetry ? (
          <Button variant="ghost" size="sm" aria-label={copy.retry} title={copy.retry} onClick={() => onRetry(item)}><ArrowCounterClockwiseIcon size={16} aria-hidden /></Button>
        ) : null}
      </div>
      <span className="nova-processing-widget__status-label">{!terminal && item.stage ? item.stage : copy[item.status]}</span>
      {item.status === "failed" ? <p className="nova-processing-widget__error">{item.failureReason || copy.failureFallback}</p> : null}
    </li>
  );
}

export function ProcessingWidget({ items, onItemClick, onDismiss, canDismiss, onRetry, expanded, defaultExpanded = true, onExpandedChange, autoDismissDelay = 10000, labels, className }: ProcessingWidgetProps) {
  const panelId = useId();
  const [localExpanded, setLocalExpanded] = useState(defaultExpanded);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState<ReadonlyMap<string, string>>(new Map());

  useEffect(() => {
    setDismissed((current) => {
      const next = new Map([...current].filter(([id, status]) => items.some((item) => item.id === id && item.status === status)));

      return next.size === current.size ? current : next;
    });
  }, [items]);

  const copy = useMemo(() => ({ ...PROCESSING_WIDGET, ...labels }), [labels]);
  const visible = useMemo(() => items.filter((item) => dismissed.get(item.id) !== item.status), [items, dismissed]);
  const active = visible.filter((item) => item.status === "pending" || item.status === "processing");
  const succeeded = visible.filter((item) => item.status === "succeeded").length;
  const failed = visible.filter((item) => item.status === "failed").length;
  const isExpanded = expanded ?? localExpanded;
  const knownProgress = active.map(percentage);

  const progress = knownProgress.length && knownProgress.every((value) => value !== undefined)
    ? knownProgress.reduce<number>((sum, value) => sum + (value ?? 0), 0) / knownProgress.length
    : undefined;

  const dismiss = useCallback((item: ProcessingItem) => {
    setDismissed((current) => new Map(current).set(item.id, item.status));
    onDismiss?.(item);
  }, [onDismiss]);

  const isDismissible = useCallback((item: ProcessingItem) => canDismiss?.(item) ?? true, [canDismiss]);

  const dismissibleFinished = useMemo(
    () => visible.filter((item) => (item.status === "succeeded" || item.status === "failed") && isDismissible(item)),
    [visible, isDismissible],
  );

  if (!visible.length) return null;

  return (
    <Card className={cn("nova-processing-widget", className)} role="region" aria-label={copy.title}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}>
      <CardHeader>
        <div className="nova-processing-widget__summary">
          <StatusIcon key={active.length ? "processing" : failed ? "failed" : "succeeded"} status={active.length ? "processing" : failed ? "failed" : "succeeded"}
            progress={progress} label={!isExpanded && active.length > 0 ? copy.progress(copy.title) : undefined} />
          <div><CardTitle>{copy.title}</CardTitle><p role="status" aria-live="polite" aria-atomic="true">{copy.summary(active.length, succeeded, failed)}</p></div>
        </div>
        <CardActions>
          <Button variant="ghost" size="sm" aria-label={isExpanded ? copy.collapse : copy.expand} aria-expanded={isExpanded} aria-controls={panelId} onClick={() => {
            if (expanded === undefined) setLocalExpanded(!isExpanded);
            onExpandedChange?.(!isExpanded);
          }}>{isExpanded ? <CaretDownIcon size={16} aria-hidden /> : <CaretUpIcon size={16} aria-hidden />}</Button>
          {dismissibleFinished.length > 0 ? <Button variant="ghost" size="sm" aria-label={copy.dismissFinished} onClick={() => {
            for (const item of dismissibleFinished) dismiss(item);
          }}><XIcon size={16} aria-hidden /></Button> : null}
        </CardActions>
      </CardHeader>
      <div id={panelId} hidden={!isExpanded} className="nova-processing-widget__panel">
        <ul className="nova-processing-widget__items">
          {visible.map((item) => <ProcessingRow key={`${item.id}:${item.status}`} item={item} copy={copy} paused={hovered || focused} delay={autoDismissDelay} dismissible={isDismissible(item)} onOpen={onItemClick} onDismiss={dismiss} onRetry={onRetry} />)}
        </ul>
      </div>
    </Card>
  );
}
