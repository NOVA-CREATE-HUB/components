import { act, render, screen, waitFor } from "@testing-library/react";
import { CharacterCount } from "@tiptap/extensions";
import { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { useForm, type UseFormReturn } from "react-hook-form";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Field, FieldControl, FieldLabel } from "../field";
import { RichTextContent } from "./RichTextContent";
import { LengthLimit, loadValue } from "./RichTextEditor";
import { isEmptyRichText, sanitizeRichText } from "./richTextHtml";
import { Textarea } from "./Textarea";

// jsdom has no layout, so it lacks elementFromPoint and Range rectangles; ProseMirror calls them to
// place a click and scroll the selection into view.
beforeAll(() => {
  if (!("elementFromPoint" in document)) {
    Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => null });
  }

  if (!("getClientRects" in Range.prototype)) {
    Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: () => [] });
    Object.defineProperty(Range.prototype, "getBoundingClientRect", { configurable: true, value: () => new DOMRect() });
  }
});

const SAVED = "<h2>Purpose</h2><p>Staff <strong>must</strong> file records.</p><ul><li><p>Scope</p></li></ul>";

describe("Textarea richText", () => {
  it("shows the saved HTML under a toolbar whose buttons are named", async () => {
    render(<Textarea richText aria-label="Policy body" value={SAVED} onValueChange={() => {}} />);

    const toolbar = await screen.findByRole("toolbar", { name: "Formatting" });

    for (const name of ["Heading", "Subheading", "Bold", "Italic", "Underline", "Bulleted list", "Numbered list"]) {
      expect(toolbar.querySelector(`[aria-label="${name}"]`)).not.toBeNull();
    }

    const editor = await screen.findByRole("textbox", { name: "Policy body" });
    expect(editor.querySelector("h2")?.textContent).toBe("Purpose");
    expect(editor.querySelector("strong")?.textContent).toBe("must");
  });

  it("keeps the value on a hidden textarea with the field name, for form libraries", async () => {
    const { container } = render(<Textarea richText name="body" aria-label="Body" defaultValue={SAVED} />);

    await screen.findByRole("toolbar");
    const field = container.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
    expect(field?.value).toBe(SAVED);
    expect(field).not.toBeVisible();
  });

  it("disables the toolbar and marks an invalid editor", async () => {
    render(<Textarea richText disabled invalid aria-label="Body" defaultValue="<p>Text</p>" />);

    const toolbar = await screen.findByRole("toolbar");

    for (const button of toolbar.querySelectorAll("button")) expect(button).toBeDisabled();
    expect(await screen.findByRole("textbox", { name: "Body" })).toHaveAttribute("aria-invalid", "true");
  });

  it("is one tab stop whose buttons the arrow keys, Home and End move between", async () => {
    const user = userEvent.setup();
    render(<Textarea richText aria-label="Body" />);

    const toolbar = await screen.findByRole("toolbar");
    const buttons = [...toolbar.querySelectorAll("button")];
    expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);

    buttons[0].focus();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(buttons[1]);
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(buttons[0]);
    expect(buttons[0].tabIndex).toBe(0);
    expect(buttons[1].tabIndex).toBe(-1);
  });

  it("is named by a <label for> without writing to the label", async () => {
    render(
      <>
        <label htmlFor="body">Policy body</label>
        <Textarea richText id="body" />
      </>,
    );

    expect(await screen.findByRole("textbox", { name: "Policy body" })).toBeInTheDocument();
    expect(screen.getByText("Policy body")).not.toHaveAttribute("id");
  });

  it("takes translated toolbar names", async () => {
    render(<Textarea richText aria-label="Body" richTextLabels={{ bold: "Gras", toolbar: "Mise en forme" }} />);

    const toolbar = await screen.findByRole("toolbar", { name: "Mise en forme" });
    expect(toolbar.querySelector('[aria-label="Gras"]')).not.toBeNull();
  });
});

describe("Textarea richText with react-hook-form", () => {
  function PolicyForm({ onReady }: { onReady?: (form: UseFormReturn<{ body: string }>) => void }) {
    const form = useForm<{ body: string }>({ defaultValues: { body: "<p>Saved</p>" }, mode: "onBlur" });
    onReady?.(form);

    return (
      <form>
        <Textarea richText aria-label="Body" {...form.register("body", { validate: (value) => value !== "" || "Required" })} />
        <span>{form.formState.errors.body?.message}</span>
        <span>{form.formState.touchedFields.body ? "touched" : "untouched"}</span>
      </form>
    );
  }

  it("shows defaultValues and a later reset in the editor", async () => {
    let api: UseFormReturn<{ body: string }> | undefined;
    render(<PolicyForm onReady={(form) => (api = form)} />);

    const editor = await screen.findByRole("textbox", { name: "Body" });
    await waitFor(() => expect(editor.textContent).toBe("Saved"));

    act(() => api?.reset({ body: "<p>Loaded record</p>" }));
    await waitFor(() => expect(editor.textContent).toBe("Loaded record"));
    expect(api?.getValues("body")).toBe("<p>Loaded record</p>");
  });

  it("restores defaultValues on reset() with no values, after an edit", async () => {
    let api: UseFormReturn<{ body: string }> | undefined;
    render(<PolicyForm onReady={(form) => (api = form)} />);

    const editor = await screen.findByRole("textbox", { name: "Body" });
    await waitFor(() => expect(editor.textContent).toBe("Saved"));
    act(() => api?.setValue("body", "<p>Edited</p>"));
    await waitFor(() => expect(editor.textContent).toBe("Edited"));

    act(() => api?.reset());
    await waitFor(() => expect(editor.textContent).toBe("Saved"));
    expect(api?.getValues("body")).toBe("<p>Saved</p>");
  });

  it("counts leaving the editor as a blur: the field is touched and validated", async () => {
    const user = userEvent.setup();
    let api: UseFormReturn<{ body: string }> | undefined;
    render(<PolicyForm onReady={(form) => (api = form)} />);

    await screen.findByRole("textbox", { name: "Body" });
    act(() => api?.setValue("body", ""));
    const editor = await screen.findByRole("textbox", { name: "Body" });
    await user.click(editor);
    await user.tab();

    expect(await screen.findByText("touched")).toBeInTheDocument();
    expect(await screen.findByText("Required")).toBeInTheDocument();
  });
});

describe("Textarea richText props", () => {
  it("takes aria-invalid from FieldControl", async () => {
    render(
      <Field invalid>
        <FieldLabel>Body</FieldLabel>
        <FieldControl>
          <Textarea richText />
        </FieldControl>
      </Field>,
    );

    expect(await screen.findByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  });

  it("readOnly shows the content with no toolbar and no editing", async () => {
    render(<Textarea richText readOnly aria-label="Approved policy" value={SAVED} />);

    const editor = await screen.findByRole("textbox", { name: "Approved policy" });
    expect(editor).toHaveAttribute("contenteditable", "false");
    expect(editor).toHaveAttribute("aria-readonly", "true");
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
  });

  it("passes required, aria-* and data-* to the editable region", async () => {
    render(<Textarea richText required aria-label="Body" aria-errormessage="body-error" data-testid="policy-body" />);

    const editor = await screen.findByTestId("policy-body");
    expect(editor).toHaveAttribute("role", "textbox");
    expect(editor).toHaveAttribute("aria-required", "true");
    expect(editor).toHaveAttribute("aria-errormessage", "body-error");
  });

  it("counts characters of text, not of HTML, against maxLength", async () => {
    const { container } = render(<Textarea richText aria-label="Body" showCount maxLength={200} defaultValue="<p><strong>Hello</strong></p>" />);

    await screen.findByRole("textbox", { name: "Body" });
    await waitFor(() => expect(container.querySelector(".nova-rich-text__count")?.textContent).toBe("5/200"));
  });

  it("keeps saved text longer than maxLength: no trim on a click, and a longer reset still loads", async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    let api: UseFormReturn<{ body: string }> | undefined;

    function LimitedForm() {
      const form = useForm<{ body: string }>({ defaultValues: { body: "<p>Twelve chars</p>" } });
      api = form;

      return <Textarea richText aria-label="Limited" maxLength={5} onValueChange={(next) => changes.push(next)} {...form.register("body")} />;
    }

    render(<LimitedForm />);
    const editor = await screen.findByRole("textbox", { name: "Limited" });
    await waitFor(() => expect(editor.textContent).toBe("Twelve chars"));

    await user.click(editor);
    expect(editor.textContent).toBe("Twelve chars");
    expect(changes).toEqual([]);

    act(() => api?.reset({ body: "<p>A much longer saved value</p>" }));
    await waitFor(() => expect(editor.textContent).toBe("A much longer saved value"));
  });

  it("does not change the value when a document ending in a list is clicked", async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    render(<Textarea richText aria-label="Body" value={SAVED} onValueChange={(next) => changes.push(next)} />);

    await user.click(await screen.findByRole("textbox", { name: "Body" }));
    expect(changes).toEqual([]);
  });

  it("is named by a FieldLabel without its aria-hidden required mark", async () => {
    render(
      <Field>
        <FieldLabel required>Policy text</FieldLabel>
        <FieldControl>
          <Textarea richText />
        </FieldControl>
      </Field>,
    );

    expect(await screen.findByRole("textbox", { name: "Policy text" })).toBeInTheDocument();
  });
});

describe("LengthLimit", () => {
  function limitedEditor(limit: { current: number | undefined }) {
    return new Editor({
      extensions: [StarterKit, CharacterCount, LengthLimit.configure({ limit: () => limit.current })],
      content: "<p>abc</p>",
    });
  }

  it("refuses typing past maxLength, lets text be removed, and always loads a value set from code", () => {
    const limit = { current: 5 };
    const editor = limitedEditor(limit);

    editor.commands.insertContentAt(4, "de");
    expect(editor.getText()).toBe("abcde");
    editor.commands.insertContentAt(6, "f");
    expect(editor.getText()).toBe("abcde");

    editor.commands.setContent("<p>A saved value longer than five</p>", { emitUpdate: false });
    expect(editor.getText()).toBe("A saved value longer than five");
    editor.commands.insertContentAt(2, "x");
    expect(editor.getText()).toBe("A saved value longer than five");
    editor.commands.deleteRange({ from: 1, to: 9 });
    expect(editor.getText()).toBe("value longer than five");

    editor.destroy();
  });

  it("keeps the part of a paste that fits", () => {
    const editor = limitedEditor({ current: 5 });

    editor.view.dispatch(editor.state.tr.insertText("defgh", 4).setMeta("paste", true));
    expect(editor.getText()).toBe("abcde");

    editor.destroy();
  });

  it("applies a new maxLength to the next edit", () => {
    const limit = { current: 3 };
    const editor = limitedEditor(limit);

    editor.commands.insertContentAt(4, "d");
    expect(editor.getText()).toBe("abc");
    limit.current = 10;
    editor.commands.insertContentAt(4, "d");
    expect(editor.getText()).toBe("abcd");

    editor.destroy();
  });
});

describe("a value set from code", () => {
  it("is not an undo step, so undo cannot bring back the record shown before", () => {
    const editor = new Editor({ extensions: [StarterKit], content: "<p>Record A</p>" });

    loadValue(editor, "<p>Record B</p>");
    editor.commands.undo();
    expect(editor.getText()).toBe("Record B");

    editor.destroy();
  });

  it("survives Ctrl+Z in the editor after a reset, with no change reported", async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    let api: UseFormReturn<{ body: string }> | undefined;

    function RecordForm() {
      const form = useForm<{ body: string }>({ defaultValues: { body: "<p>Record A</p>" } });
      api = form;
      const field = form.register("body");

      return (
        <Textarea
          richText
          aria-label="Record"
          {...field}
          onChange={(event) => {
            changes.push(event.target.value);

            return field.onChange(event);
          }}
        />
      );
    }

    render(<RecordForm />);
    const editor = await screen.findByRole("textbox", { name: "Record" });
    await waitFor(() => expect(editor.textContent).toBe("Record A"));

    act(() => api?.reset({ body: "<p>Record B</p>" }));
    await waitFor(() => expect(editor.textContent).toBe("Record B"));

    editor.focus();
    await user.keyboard("{Control>}z{/Control}");
    expect(editor.textContent).toBe("Record B");
    expect(api?.getValues("body")).toBe("<p>Record B</p>");
    expect(changes).toEqual([]);
  });
});

describe("the form reset listener", () => {
  it("is removed when the field leaves a form that stays", async () => {
    function Shell({ show }: { show: boolean }) {
      return <form aria-label="Shell">{show ? <Textarea richText aria-label="Body" /> : null}</form>;
    }

    const { rerender } = render(<Shell show />);
    await screen.findByRole("textbox", { name: "Body" });
    const form = screen.getByRole("form", { name: "Shell" });
    const removed = vi.spyOn(form, "removeEventListener");

    rerender(<Shell show={false} />);
    expect(removed).toHaveBeenCalledWith("reset", expect.any(Function));
  });
});

describe("RichTextContent under server rendering", () => {
  it("renders the empty container on the server, so hydration cannot mismatch", () => {
    const markup = renderToString(<RichTextContent html="<p>Saved</p>" />);

    expect(markup).toContain("nova-rich-text-content");
    expect(markup).not.toContain("Saved");
  });
});

describe("sanitizeRichText", () => {
  it.each([
    ['<p onclick="x()">Hi<script>alert(1)</script></p>', "<p>Hi</p>"],
    ["<b>Bold</b> and <i>italic</i>", "<strong>Bold</strong> and <em>italic</em>"],
    ['<p><a href="javascript:x()">link</a> text</p>', "<p>link text</p>"],
    ["<h1>Title</h1><div>Body</div>", "<h2>Title</h2><p>Body</p>"],
    ["<p>a<img src=x onerror=alert(1)>b</p>", "<p>ab</p>"],
  ])("reduces %s to the editor's tags", (input, output) => {
    expect(sanitizeRichText(input)).toBe(output);
  });
});

describe("isEmptyRichText", () => {
  it.each([
    ["", true],
    ["<p></p>", true],
    ["<h2> </h2><p><br></p>", true],
    ["<p>&nbsp;</p>", true],
    ["<p><script>x</script></p>", true],
    ["<p>Rule</p>", false],
  ])("reads %s as empty: %s", (html, empty) => {
    expect(isEmptyRichText(html)).toBe(empty);
  });
});

describe("RichTextContent", () => {
  it("renders the cleaned HTML", () => {
    const { container } = render(<RichTextContent html={'<h2>Rule</h2><p style="color:red">Text</p>'} />);

    expect(container.querySelector("h2")?.textContent).toBe("Rule");
    expect(container.querySelector("p")?.getAttribute("style")).toBeNull();
  });
});
