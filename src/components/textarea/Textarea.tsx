import {
  forwardRef,
  lazy,
  Suspense,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type TextareaHTMLAttributes,
} from "react";
import type { PlainTextareaProps, RichTextLabels, RichTextareaProps, TextareaProps } from "../../types/textarea";
import { markFieldControl } from "../field/field-control-target";
import { useFieldControlProps } from "../field/useFieldControlProps";
import { cn } from "../../utils/cn";
import "../input/styles/input-tokens.css";
import "./styles/textarea.css";
import "./styles/rich-text.css";

// The editor and its dependencies load only when a rich text field first renders.
const RichTextEditor = lazy(() => import("./RichTextEditor"));

const RICH_TEXT_LABELS: RichTextLabels = {
  toolbar: "Formatting",
  heading: "Heading",
  subheading: "Subheading",
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  bulletList: "Bulleted list",
  numberedList: "Numbered list",
};

/** Attributes the editor sets itself from its own props; everything else aria-* or data-* is passed on. */
const OWN_ATTRIBUTES = new Set(["aria-label", "aria-labelledby", "aria-describedby", "aria-invalid", "aria-required", "aria-hidden"]);

/** Plain attributes a textarea takes that mean the same on the editable region. */
const PASSED_ATTRIBUTES = new Set(["title", "spellCheck", "dir", "lang", "autoCapitalize", "inputMode", "enterKeyHint"]);

const ATTRIBUTE_NAMES = new Map([
  ["spellCheck", "spellcheck"],
  ["autoCapitalize", "autocapitalize"],
  ["inputMode", "inputmode"],
  ["enterKeyHint", "enterkeyhint"],
]);

/** The props a consumer set for the editable region, as DOM attributes. */
function editorAttributes(rest: TextareaHTMLAttributes<HTMLTextAreaElement>): ReadonlyMap<string, string> {
  const out = new Map<string, string>();

  for (const [key, value] of Object.entries(rest)) {
    if (value === undefined || value === null || value === false) continue;
    const passed = /^(aria|data)-/.test(key) ? !OWN_ATTRIBUTES.has(key) : PASSED_ATTRIBUTES.has(key);

    if (passed) out.set(ATTRIBUTE_NAMES.get(key) ?? key, String(value));
  }

  return out;
}

function sameAttributes(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  return a.size === b.size && [...a].every(([key, value]) => b.get(key) === value);
}

/** The text a screen reader takes from a label: its text, leaving out anything marked aria-hidden. */
function visibleText(node: Node): string {
  let text = "";

  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) text += child.textContent ?? "";
    else if (child instanceof Element && child.getAttribute("aria-hidden") !== "true") text += visibleText(child);
  }

  return text;
}

/** Writes the element's real value, past the interception `attach` installs. */
function writeValue(element: HTMLTextAreaElement, text: string) {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(element, text);
}

const RichTextarea = /* @__PURE__ */ forwardRef<HTMLTextAreaElement, RichTextareaProps>(function RichTextarea(
  {
    invalid = false,
    classNames,
    className,
    disabled,
    readOnly,
    required,
    autoFocus,
    maxLength,
    showCount,
    onChange,
    onValueChange,
    onBlur,
    onFocus,
    onKeyDown,
    richTextLabels,
    value,
    defaultValue,
    name,
    id,
    form,
    placeholder,
    rows,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const field = useRef<HTMLTextAreaElement | null>(null);
  // SAFETY: the hidden textarea renders on every pass, so the ref is set before a caller can read it.
  useImperativeHandle(ref, () => field.current as HTMLTextAreaElement);
  const [own, setOwn] = useState(() => String(defaultValue ?? ""));
  // What a native form reset returns to.
  const [initial] = useState(own);
  const html = value !== undefined ? String(value) : own;
  const latest = useRef(html);
  latest.current = html;

  // React Hook Form's register, reset and setValue write `.value` straight onto this element, so the
  // element reports those writes to the editor. It keeps its real value too, for FormData.
  // React 19 runs the cleanup a ref returns; React 18 ignores it and calls the ref with null, so the
  // cleanup is also kept here and run then. Running it twice is harmless: it clears itself.
  const detach = useRef<(() => void) | null>(null);

  const attach = useCallback((element: HTMLTextAreaElement | null) => {
    detach.current?.();
    detach.current = null;
    field.current = element;
    const native = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");

    if (!element || !native?.get || !native.set) return;
    const { get, set } = native;
    set.call(element, latest.current);
    Object.defineProperty(element, "value", {
      configurable: true,
      get: () => get.call(element),
      set: (next: string | null | undefined) => {
        const text = next ?? "";
        set.call(element, text);

        if (text === latest.current) return;
        latest.current = text;
        setOwn(text);
      },
    });

    // A native form reset (React Hook Form's `reset()` with no values calls one) restores the element's
    // default value without the setter, so the editor reads the element once the browser has reset it.
    const owner = element.form;

    if (!owner) return;

    const onReset = () => {
      setTimeout(() => {
        const text = get.call(element);

        if (text === latest.current) return;
        latest.current = text;
        setOwn(text);
      });
    };

    owner.addEventListener("reset", onReset);

    const cleanup = () => {
      owner.removeEventListener("reset", onReset);

      if (detach.current === cleanup) detach.current = null;
    };

    detach.current = cleanup;

    return cleanup;
  }, []);

  // The element holds the latest value already when it came from the editor or a form library; only a
  // controlled `value` prop has to be copied onto it.
  useLayoutEffect(() => {
    if (value !== undefined && field.current) writeValue(field.current, String(value));
  }, [value]);

  const [label, setLabel] = useState<{ id?: string; text?: string }>({});

  // A <label for> cannot name an editable region, so the editor points at that label by its id, or
  // takes its visible text when it has none, and follows it when it changes. The label is never written.
  useLayoutEffect(() => {
    if (!id || ariaLabel || ariaLabelledBy || typeof document === "undefined") return;
    const element = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`);

    if (!element) return;
    const read = () => setLabel(element.id ? { id: element.id } : { text: visibleText(element).trim() || undefined });
    read();
    const observer = new MutationObserver(read);
    observer.observe(element, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["id", "aria-hidden"] });

    return () => observer.disconnect();
  }, [id, ariaLabel, ariaLabelledBy]);

  const change = useCallback(
    (next: string) => {
      latest.current = next;
      setOwn(next);
      onValueChange?.(next);
      const target = field.current;

      if (!target) return;
      writeValue(target, next);
      // SAFETY: form libraries read only target, currentTarget and type, and all three are the real ones.
      onChange?.({ target, currentTarget: target, type: "change" } as ChangeEvent<HTMLTextAreaElement>);
    },
    [onChange, onValueChange],
  );

  const blur = useMemo(() => {
    if (!onBlur) return undefined;

    return () => {
      const target = field.current;

      if (!target) return;
      // SAFETY: React Hook Form reads target, currentTarget and type ("blur" marks it touched), all real here.
      onBlur({ target, currentTarget: target, type: "blur" } as FocusEvent<HTMLTextAreaElement>);
    };
  }, [onBlur]);

  // FieldControl passes the error state as aria-invalid rather than `invalid`.
  const isInvalid = invalid || rest["aria-invalid"] === true || rest["aria-invalid"] === "true";
  const isRequired = required || rest["aria-required"] === true || rest["aria-required"] === "true";
  // The same attributes keep the same object, so the editor is not reconfigured on every render.
  const nextAttributes = editorAttributes(rest);
  const attributesRef = useRef(nextAttributes);

  if (!sameAttributes(attributesRef.current, nextAttributes)) attributesRef.current = nextAttributes;
  const attributes = attributesRef.current;

  return (
    <>
      <textarea ref={attach} name={name} form={form} defaultValue={initial} readOnly hidden aria-hidden="true" tabIndex={-1} />
      <Suspense
        fallback={
          <div className={cn("nova-rich-text nova-rich-text--loading", classNames?.root, className)} aria-busy="true" />
        }
      >
        <RichTextEditor
          value={html}
          onChange={change}
          onBlur={blur}
          // SAFETY: the handlers receive the editor's own event; a textarea handler reads the same fields.
          onFocus={onFocus ? (event) => onFocus(event as never) : undefined}
          // SAFETY: as above, for key presses in the editable region.
          onKeyDown={onKeyDown ? (event) => onKeyDown(event as never) : undefined}
          disabled={disabled}
          readOnly={readOnly}
          required={isRequired}
          autoFocus={autoFocus}
          maxLength={maxLength}
          showCount={showCount}
          invalid={isInvalid}
          placeholder={placeholder}
          rows={rows}
          id={id}
          ariaLabel={ariaLabel ?? label.text}
          ariaLabelledBy={ariaLabelledBy ?? label.id}
          ariaDescribedBy={ariaDescribedBy}
          attributes={attributes}
          labels={{ ...RICH_TEXT_LABELS, ...richTextLabels }}
          classNames={classNames}
          className={className}
        />
      </Suspense>
    </>
  );
});

const PlainTextarea = /* @__PURE__ */ forwardRef<HTMLTextAreaElement, PlainTextareaProps>(function PlainTextarea(
  { invalid = false, showCount = false, onValueChange, classNames, className, disabled, onChange, richText: _plain, ...props },
  ref,
) {
  const [typed, setTyped] = useState(() => String(props.defaultValue ?? "").length);

  const area = (
    <textarea
      ref={ref}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      className={cn(
        "nova-textarea",
        invalid && "nova-textarea--invalid",
        disabled && "nova-textarea--disabled",
        showCount && "nova-textarea--counted",
        classNames?.root,
        className,
      )}
      onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
        setTyped(event.target.value.length);
        onChange?.(event);
        onValueChange?.(event.target.value);
      }}
      {...props}
    />
  );

  if (!showCount) return area;

  // A controlled value is the truth; otherwise count what was typed.
  const count = props.value !== undefined ? String(props.value).length : typed;

  return (
    <div
      className={cn(
        "nova-textarea-group",
        invalid && "nova-textarea-group--invalid",
        disabled && "nova-textarea-group--disabled",
        classNames?.group,
      )}
    >
      {area}
      <span className={cn("nova-textarea__count", classNames?.count)} aria-live="off">
        {count}
        {props.maxLength !== undefined ? `/${props.maxLength}` : null}
      </span>
    </div>
  );
});

export const Textarea = /* @__PURE__ */ markFieldControl(/* @__PURE__ */ forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(props, ref) {
  const field = useFieldControlProps({ id: props.id, invalid: props.invalid, ariaInvalid: props["aria-invalid"], ariaDescribedBy: props["aria-describedby"] });
  const control = { ...props, invalid: field.isInvalid, "aria-invalid": field.ariaInvalid, "aria-describedby": field.describedBy };

  if (control.richText) return <RichTextarea ref={ref} {...control} />;

  return <PlainTextarea ref={ref} {...control} />;
}));
