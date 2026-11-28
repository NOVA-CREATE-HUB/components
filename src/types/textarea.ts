import type { TextareaHTMLAttributes } from "react";

export interface TextareaClassNames {
  root?: string;
  /** The box around the textarea and its counter. Only rendered with `showCount`. */
  group?: string;
  count?: string;
  /** The formatting toolbar. Only rendered with `richText`. */
  toolbar?: string;
  /** The editable area. Only rendered with `richText`. */
  editor?: string;
}

/** The accessible names of the rich text toolbar buttons, for a translated interface. */
export interface RichTextLabels {
  toolbar: string;
  heading: string;
  subheading: string;
  bold: string;
  italic: string;
  underline: string;
  bulletList: string;
  numberedList: string;
}

interface TextareaCommonProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
  /** Called with the value on every edit: plain text, or HTML in rich text mode. */
  onValueChange?: (value: string) => void;
  classNames?: TextareaClassNames;
  className?: string;
}

/** A plain text Textarea. */
export interface PlainTextareaProps extends TextareaCommonProps {
  richText?: false;
  /** Shows how much is typed in the bottom corner, as `12/200` when `maxLength` is set. */
  showCount?: boolean;
  richTextLabels?: never;
}

/**
 * A rich text Textarea: edits headings, bold, italic, underline and lists, and its value is HTML (an
 * empty editor is `""`). `onChange`, `onBlur` and `register` behave as on a native textarea.
 * `maxLength` and `showCount` count the characters of text, not of the HTML around them.
 */
export interface RichTextareaProps extends Omit<TextareaCommonProps, "cols" | "wrap"> {
  richText: true;
  /** Shows how many characters of text are typed, as `12/200` when `maxLength` is set. */
  showCount?: boolean;
  /** Overrides the toolbar button names, for a translated interface. */
  richTextLabels?: Partial<RichTextLabels>;
}

export type TextareaProps = PlainTextareaProps | RichTextareaProps;

export interface RichTextContentClassNames {
  root?: string;
}

export interface RichTextContentProps {
  /** HTML written by `Textarea richText`. Anything outside its headings, emphasis and lists is dropped. */
  html: string;
  classNames?: RichTextContentClassNames;
  className?: string;
}
