import { CheckIcon, CopyIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react/ssr";
import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import type { RevealIdProps } from "../../types/reveal-id";
import { cn } from "../../utils/cn";
import { Tooltip } from "../tooltip/Tooltip";
import "./styles/reveal-id.css";

/** How long the copy button shows its tick. */
const COPIED_MS = 1600;

function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * An identifier that stays out of the way until asked for. A reader rarely
 * needs a UUID or a hash, so the page shows a "Show" control in its place;
 * pressed, it gives the value as selectable text with a copy button. It is
 * never drawn as an input, because it cannot be edited.
 */
export const RevealId = /* @__PURE__ */ forwardRef<HTMLSpanElement, RevealIdProps>(function RevealId(
  { value, label, recordKey, defaultRevealed = false, revealed: controlled, onRevealedChange, onCopied, classNames, className, ...props },
  ref,
) {
  const [uncontrolled, setUncontrolled] = useState(defaultRevealed);
  const revealed = controlled ?? uncontrolled;
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const key = recordKey ?? value;
  /** The record and state last drawn, to see a change before it lands. */
  const [drawn, setDrawn] = useState({ key, revealed });
  const copyButton = useRef<HTMLButtonElement | null>(null);
  const hideButton = useRef<HTMLButtonElement | null>(null);
  const showButton = useRef<HTMLButtonElement | null>(null);
  /** The value on screen now, for a copy that finishes after the record changed. */
  const current = useRef(value);
  /**
   * Set when a change removes the focused button: the focus moves to the control that replaces it once the change
   * lands, however late a controlled parent makes it. Dropped when the focus moves elsewhere or the record changes.
   */
  const moveFocus = useRef<"copy" | "show" | null>(null);

  const expectFocus = (target: "copy" | "show") => {
    moveFocus.current = target;

    if (typeof document === "undefined") return;

    const left = (event: FocusEvent) => {
      document.removeEventListener("focusin", left);

      // The reader moved on before the change landed: it no longer takes the focus.
      if (moveFocus.current === target && event.target !== copyButton.current && event.target !== showButton.current) moveFocus.current = null;
    };

    document.addEventListener("focusin", left);
  };

  // A change of record or of state that takes the shown value away: a Copy or Hide that had the focus goes with it,
  // so the focus goes to Show. Another record (next and previous in a panel) also starts hidden and not copied.
  if (drawn.key !== key || drawn.revealed !== revealed) {
    const recordChanged = drawn.key !== key;
    const active = typeof document === "undefined" ? null : document.activeElement;
    const focusGoes = drawn.revealed && (recordChanged || !revealed) && active !== null && (active === copyButton.current || active === hideButton.current);

    setDrawn({ key, revealed });

    if (recordChanged) {
      moveFocus.current = null;
      setCopied(false);

      if (drawn.revealed && controlled === undefined) setUncontrolled(false);
    }

    if (focusGoes) expectFocus("show");
  }

  useEffect(() => {
    current.current = value;
  }, [value]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => window.clearTimeout(timer.current), [key]);

  // A controlled parent is told that the new record starts hidden.
  const resetFor = useRef(key);

  useEffect(() => {
    if (resetFor.current === key) return;

    resetFor.current = key;

    if (controlled) onRevealedChange?.(false);
  }, [controlled, key, onRevealedChange]);

  useEffect(() => {
    const target = moveFocus.current;

    if (!target || revealed !== (target === "copy")) return;

    moveFocus.current = null;
    (target === "copy" ? copyButton.current : showButton.current)?.focus();
  }, [revealed]);

  const setRevealed = useCallback(
    (next: boolean) => {
      if (controlled === undefined) setUncontrolled(next);

      onRevealedChange?.(next);
    },
    [controlled, onRevealedChange],
  );

  const handleShow = useCallback(() => {
    expectFocus("copy");
    setRevealed(true);
  }, [setRevealed]);

  const handleHide = useCallback(() => {
    expectFocus("show");
    setCopied(false);
    window.clearTimeout(timer.current);
    setRevealed(false);
  }, [setRevealed]);

  const handleCopy = useCallback(async () => {
    const copying = value;

    try {
      await navigator.clipboard.writeText(copying);
    } catch {
      // The clipboard is refused (an insecure page, a denied permission): the value is on screen to select by hand.
      return;
    }

    onCopied?.(copying);

    // A copy that finished after the record changed is not this record's: the clipboard holds the earlier value.
    if (current.current !== copying) return;

    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  }, [onCopied, value]);

  // The button keeps its name after a copy: the status region below says "copied" once, and a name that changed to
  // "Copied" as well made a screen reader say it twice. Only the tooltip, which is seen, changes.
  const copyLabel = `Copy ${label}`;
  const copyTip = copied ? "Copied" : copyLabel;

  return (
    <span ref={ref} className={cn("nova-reveal-id", revealed && "nova-reveal-id--revealed", classNames?.root, className)} {...props}>
      {revealed ? (
        <>
          <span className={cn("nova-reveal-id__value", classNames?.value)}>{value}</span>
          <span className="nova-reveal-id__actions">
            <Tooltip content={copyTip}>
              <button ref={copyButton} type="button" className="nova-reveal-id__action" aria-label={copyLabel} onClick={handleCopy}>
                {copied ? <CheckIcon size={14} aria-hidden /> : <CopyIcon size={14} aria-hidden />}
              </button>
            </Tooltip>
            <Tooltip content={`Hide ${label}`}>
              <button ref={hideButton} type="button" className="nova-reveal-id__action" aria-label={`Hide ${label}`} onClick={handleHide}>
                <EyeSlashIcon size={14} aria-hidden />
              </button>
            </Tooltip>
          </span>
          <span className="nova-reveal-id__status" role="status">
            {copied ? `${sentenceCase(label)} copied` : ""}
          </span>
        </>
      ) : (
        <button ref={showButton} type="button" className="nova-reveal-id__show" onClick={handleShow}>
          <EyeIcon size={14} aria-hidden />
          {`Show ${label}`}
        </button>
      )}
    </span>
  );
});
