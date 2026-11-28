import {
  ListBulletsIcon,
  ListNumbersIcon,
  TextBIcon,
  TextHThreeIcon,
  TextHTwoIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { EditorContent, Extension, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
  type KeyboardEvent,
  type KeyboardEventHandler,
} from "react";
import type { RichTextLabels, TextareaClassNames } from "../../types/textarea";
import { cn } from "../../utils/cn";

/** The editor's value: its HTML, or `""` when it holds no words. Reads the document, no HTML parsing. */
function valueOf(editor: Editor): string {
  return editor.state.doc.textContent.trim() === "" ? "" : editor.getHTML();
}

interface ToolbarAction {
  key: keyof Omit<RichTextLabels, "toolbar">;
  /** Buttons of one group (headings, emphasis, lists) stay together when the toolbar wraps. */
  group: number;
  icon: Icon;
  active: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

const ACTIONS: ToolbarAction[] = [
  {
    key: "heading",
    group: 0,
    icon: TextHTwoIcon,
    active: (editor) => editor.isActive("heading", { level: 2 }),
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    key: "subheading",
    group: 0,
    icon: TextHThreeIcon,
    active: (editor) => editor.isActive("heading", { level: 3 }),
    run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    key: "bold",
    group: 1,
    icon: TextBIcon,
    active: (editor) => editor.isActive("bold"),
    run: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    key: "italic",
    group: 1,
    icon: TextItalicIcon,
    active: (editor) => editor.isActive("italic"),
    run: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    key: "underline",
    group: 1,
    icon: TextUnderlineIcon,
    active: (editor) => editor.isActive("underline"),
    run: (editor) => editor.chain().focus().toggleUnderline().run(),
  },
  {
    key: "bulletList",
    group: 2,
    icon: ListBulletsIcon,
    active: (editor) => editor.isActive("bulletList"),
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    key: "numberedList",
    group: 2,
    icon: ListNumbersIcon,
    active: (editor) => editor.isActive("orderedList"),
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
];

/** The toolbar's buttons by group, each with its index into ACTIONS for the pressed state. */
const GROUPS: { action: ToolbarAction; index: number }[][] = [];

ACTIONS.forEach((action, index) => {
  (GROUPS[action.group] ??= []).push({ action, index });
});

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  onFocus?: FocusEventHandler<HTMLDivElement>;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  disabled?: boolean;
  /** Shows the content without letting anyone change it, and hides the toolbar. */
  readOnly?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  /** aria-* and data-* attributes the consumer set, for the editable region. */
  attributes?: ReadonlyMap<string, string>;
  /** The most characters of text the editor takes. */
  maxLength?: number;
  /** Shows the character count under the editor. */
  showCount?: boolean;
  placeholder?: string;
  rows?: number;
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  labels: RichTextLabels;
  classNames?: TextareaClassNames;
  className?: string;
}

/** Arrow keys, Home and End move between toolbar buttons; the toolbar is one stop in the tab order. */
const TOOLBAR_KEYS = new Map([
  ["ArrowRight", (current: number) => (current + 1) % ACTIONS.length],
  ["ArrowLeft", (current: number) => (current - 1 + ACTIONS.length) % ACTIONS.length],
  ["Home", () => 0],
  ["End", () => ACTIONS.length - 1],
]);

function Toolbar({ editor, labels, disabled, className }: { editor: Editor; labels: RichTextLabels; disabled?: boolean; className?: string }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ACTIONS.map((action) => action.active(current)),
  });

  const [focused, setFocused] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    const move = TOOLBAR_KEYS.get(event.key);

    if (!move) return;
    event.preventDefault();
    const next = move(focused);
    setFocused(next);
    buttons.current[next]?.focus();
  }, [focused]);

  return (
    <div role="toolbar" aria-label={labels.toolbar} className={cn("nova-rich-text__toolbar", className)} onKeyDown={onKeyDown}>
      {GROUPS.map((entries) => (
        <div key={entries[0].action.key} className="nova-rich-text__group">
          {entries.map(({ action, index }) => {
            const ActionIcon = action.icon;

            return (
              <button
                key={action.key}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                type="button"
                className="nova-rich-text__button"
                aria-label={labels[action.key]}
                title={labels[action.key]}
                aria-pressed={active[index]}
                tabIndex={index === focused ? 0 : -1}
                disabled={disabled}
                onFocus={() => setFocused(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => action.run(editor)}
              >
                <ActionIcon aria-hidden="true" weight={active[index] ? "bold" : "regular"} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * maxLength as a native textarea applies it: an edit that would end past the limit and add text is
 * refused, while removing text, and any value set from code (setContent without an update: a reset or a
 * loaded record), always goes through. Tiptap copies and deep-merges an extension's options, so the
 * limit is read through a function and a new maxLength applies to the next edit.
 */
export const LengthLimit = Extension.create<{ limit: () => number | undefined }>({
  name: "novaLengthLimit",
  addOptions() {
    return { limit: () => undefined };
  },
  addProseMirrorPlugins() {
    const { limit } = this.options;
    const count = (node: ProseMirrorNode) => this.editor.storage.characterCount.characters({ node });

    return [
      new Plugin({
        key: new PluginKey("novaLengthLimit"),
        filterTransaction: (transaction, state) => {
          const max = limit();

          if (max === undefined || !transaction.docChanged || transaction.getMeta("preventUpdate")) return true;
          const before = count(state.doc);
          const next = count(transaction.doc);
          // Text saved over the limit may stay, but an edit never makes it longer.
          const room = Math.max(max, before);

          if (next <= max || next <= before) return true;

          if (!transaction.getMeta("paste")) return false;
          // A paste keeps the part that fits, as a native textarea does: the overflow is cut from the
          // end of what was inserted, found by comparing the two documents.
          const end = state.doc.content.findDiffEnd(transaction.doc.content)?.b;

          if (end === undefined) return false;
          transaction.deleteRange(Math.max(0, end - (next - room)), end);

          return count(transaction.doc) <= room;
        },
      }),
    ];
  },
});

/**
 * Puts a value set from code into the editor the way a native textarea takes `.value`: no update is
 * reported, the length limit does not apply, and it is not an undo step, so Ctrl+Z cannot bring back
 * the record that was there before.
 */
export function loadValue(editor: Editor, value: string) {
  editor.chain().setMeta("addToHistory", false).setContent(value || "", { emitUpdate: false }).run();
}

/** How many characters of text the editor holds, as `12/200` when there is a limit. */
function CharacterTally({ editor, maxLength, className }: { editor: Editor; maxLength?: number; className?: string }) {
  const characters = useEditorState({
    editor,
    selector: ({ editor: current }) => current.storage.characterCount.characters(),
  });

  return (
    <span className={cn("nova-rich-text__count", className)} aria-live="off">
      {characters}
      {maxLength !== undefined ? `/${maxLength}` : null}
    </span>
  );
}

/** The Tiptap editor behind `Textarea richText`, loaded only when a rich text field renders. */
export default function RichTextEditor({
  value,
  onChange,
  onBlur,
  onFocus,
  onKeyDown,
  disabled = false,
  readOnly = false,
  required = false,
  autoFocus = false,
  invalid = false,
  attributes: passed,
  maxLength,
  showCount = false,
  placeholder,
  rows = 6,
  id,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  labels,
  classNames,
  className,
}: RichTextEditorProps) {
  const editable = !disabled && !readOnly;
  const placeholderText = useRef(placeholder ?? "");
  placeholderText.current = placeholder ?? "";
  const limit = useRef(maxLength);
  limit.current = maxLength;
  const [lengthLimit] = useState(() => LengthLimit.configure({ limit: () => limit.current }));
  const changed = useRef(onChange);
  changed.current = onChange;

  const attributes = useMemo(() => {
    const attrs = new Map([
      ...(passed ?? []),
      ["class", cn("nova-rich-text__editor", classNames?.editor)],
      ["role", "textbox"],
      ["aria-multiline", "true"],
      ["style", `min-height: ${rows * 1.6}em`],
    ]);

    if (id) attrs.set("id", id);

    if (ariaLabel) attrs.set("aria-label", ariaLabel);

    if (ariaLabelledBy) attrs.set("aria-labelledby", ariaLabelledBy);

    if (ariaDescribedBy) attrs.set("aria-describedby", ariaDescribedBy);

    if (invalid) attrs.set("aria-invalid", "true");

    if (required) attrs.set("aria-required", "true");

    if (readOnly) attrs.set("aria-readonly", "true");

    return Object.fromEntries(attrs);
  }, [passed, classNames?.editor, rows, id, ariaLabel, ariaLabelledBy, ariaDescribedBy, invalid, required, readOnly]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: false,
        strike: false,
        // A trailing empty paragraph would be added on the first click into a document that ends in
        // a list or heading, changing the value with no edit.
        trailingNode: false,
      }),
      Placeholder.configure({ placeholder: () => placeholderText.current }),
      CharacterCount,
      lengthLimit,
    ],
    content: value,
    editable,
    autofocus: autoFocus ? "end" : false,
    immediatelyRender: false,
    editorProps: { attributes },
    onUpdate: ({ editor: current }) => {
      changed.current(valueOf(current));
    },
    onBlur: () => onBlur?.(),
  });

  // setEditable emits an update by default, which would report a change nobody made.
  useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable, false);
  }, [editor, editable]);

  // The Placeholder extension reads `placeholderText` each time it draws, so a new placeholder only
  // needs a redraw, and the first render needs none.
  const shownPlaceholder = useRef(placeholder);

  useEffect(() => {
    if (!editor || shownPlaceholder.current === placeholder) return;
    shownPlaceholder.current = placeholder;
    editor.view.dispatch(editor.state.tr.setMeta("addToHistory", false));
  }, [editor, placeholder]);

  useEffect(() => {
    editor?.setOptions({ editorProps: { attributes } });
  }, [editor, attributes]);

  // A value set from outside (a reset, a loaded record) replaces the content; the editor's own echo does not.
  useEffect(() => {
    if (editor && valueOf(editor) !== value) loadValue(editor, value);
  }, [editor, value]);

  return (
    <div
      className={cn(
        "nova-rich-text",
        invalid && "nova-rich-text--invalid",
        disabled && "nova-rich-text--disabled",
        readOnly && "nova-rich-text--readonly",
        classNames?.root,
        className,
      )}
    >
      {editor && !readOnly ? <Toolbar editor={editor} labels={labels} disabled={disabled} className={classNames?.toolbar} /> : null}
      <EditorContent editor={editor} onFocus={onFocus} onKeyDown={onKeyDown} />
      {editor && showCount ? <CharacterTally editor={editor} maxLength={maxLength} className={classNames?.count} /> : null}
    </div>
  );
}
