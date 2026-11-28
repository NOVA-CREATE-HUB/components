import { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UploadField } from "./UploadField";

const BrowserURL = URL;

class PreviewURL extends BrowserURL {
  static override createObjectURL = vi.fn(() => "blob:upload-preview");
  static override revokeObjectURL = vi.fn();
}

beforeEach(() => {
  vi.stubGlobal("URL", PreviewURL);
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// jsdom's File lacks Blob.text; this supplies the same bytes to the real CSV decoder.
class TextFile extends File {
  override text() {
    return Promise.resolve("Code,Value\nA,12");
  }
}

function file(name: string, type = "text/csv") {
  return new TextFile(["Code,Value\nA,12"], name, { type });
}

function MultipleFiles({ initial }: { initial: File[] }) {
  const [value, setValue] = useState<File | File[] | null>(initial);

  return <UploadField aria-label="Attachments" multiple value={value} onChange={setValue} />;
}

function choose(input: HTMLElement, files: File[]) {
  fireEvent.change(input, { target: { files } });
}

describe("attachment actions", () => {
  it("adds from a multiple inline field background without targeting its first attachment", async () => {
    const user = userEvent.setup();
    const { container } = render(<UploadField aria-label="Attachments" variant="inline" multiple value={[file("first.csv"), file("second.csv")]} />);
    const addPicker = vi.spyOn(screen.getByLabelText("Attachments"), "click");
    const replacePicker = vi.spyOn(screen.getByLabelText("Replace file"), "click");
    const field = container.querySelector(".nova-upload-field");

    if (!field) throw new Error("Missing upload field");
    await user.click(field);
    expect(addPicker).toHaveBeenCalledTimes(1);
    expect(replacePicker).not.toHaveBeenCalled();
  });

  it("keeps only the explicitly named inline replacement control in the keyboard order", () => {
    const { container } = render(<UploadField aria-label="Attachments" variant="inline" value={file("first.csv")} />);
    expect(screen.getAllByRole("button", { name: "Replace first.csv" })).toHaveLength(1);
    const identity = container.querySelector(".nova-upload-field__file-card-identity");
    expect(identity?.tagName).toBe("SPAN");
    expect(identity).not.toHaveAttribute("tabindex");
    expect(identity).toHaveTextContent("first.csv");
  });

  it("uses inline icon actions inside the file card and defaults its background to replacement", async () => {
    const user = userEvent.setup();
    const { container } = render(<UploadField aria-label="Attachments" variant="inline" multiple value={[file("first.csv")]} />);
    const add = screen.getByRole("button", { name: "Add another file" });
    const replace = screen.getByRole("button", { name: "Replace first.csv" });
    const preview = screen.getByRole("button", { name: "Preview first.csv" });
    const remove = screen.getByRole("button", { name: "Remove first.csv" });
    expect(add.textContent).toBe("");
    expect(add.closest(".nova-upload-field__file-card")).not.toBeNull();
    expect(add.nextElementSibling).toBe(replace);
    expect(replace.nextElementSibling).toBe(preview);
    expect(preview.nextElementSibling).toBe(remove);
    const input = screen.getByLabelText("Replace file");
    const picker = vi.spyOn(input, "click");
    const card = container.querySelector(".nova-upload-field__file-card");

    if (!card) throw new Error("Missing inline file card");

    await user.click(card);
    expect(picker).toHaveBeenCalledTimes(1);
  });

  it("does not replace an uploading file before cancellation", async () => {
    const change = vi.fn();
    const user = userEvent.setup();
    render(<UploadField aria-label="Attachments" value={file("first.csv")} onChange={change} fileStatuses={[{ status: "uploading", progress: 50 }]} />);
    const replace = screen.getByRole("button", { name: "Replace first.csv" });
    expect(replace).toBeDisabled();
    await user.click(replace);
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Cancel upload of first.csv" })).toBeVisible();
  });

  it("keeps nonmutating preview available when the field is disabled", async () => {
    const change = vi.fn();
    const user = userEvent.setup();
    render(<UploadField aria-label="Attachments" value={file("first.csv")} onChange={change} disabled />);
    expect(screen.getByRole("button", { name: "Replace first.csv" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Remove first.csv" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Preview first.csv" }));
    expect(await screen.findByRole("dialog", { name: "Record preview" })).toBeVisible();
    expect(change).not.toHaveBeenCalled();
  });

  it("hides the upload icon for an inline selection and keeps preview immediately before remove", () => {
    const { container } = render(<UploadField aria-label="Attachments" variant="inline" value={file("first.csv")} />);
    expect(container.querySelector(".nova-upload-field__icon")).toBeNull();
    const preview = screen.getByRole("button", { name: "Preview first.csv" });
    expect(preview.nextElementSibling).toBe(screen.getByRole("button", { name: "Remove first.csv" }));
  });

  it("appends another pick without losing existing files", () => {
    render(<MultipleFiles initial={[file("first.csv")]} />);
    expect(screen.getByRole("button", { name: "Add another file" })).toBeVisible();
    choose(screen.getByLabelText("Attachments"), [file("second.csv")]);
    expect(screen.getByText("first.csv")).toBeVisible();
    expect(screen.getByText("second.csv")).toBeVisible();
  });

  it("replaces only the chosen file and leaves picker cancellation harmless", async () => {
    const user = userEvent.setup();
    render(<MultipleFiles initial={[file("first.csv"), file("second.csv")]} />);
    await user.click(screen.getByRole("button", { name: "Replace second.csv" }));
    expect(screen.getByText("second.csv")).toBeVisible();
    choose(screen.getByLabelText("Replace file"), [file("replacement.csv")]);
    expect(screen.getByText("first.csv")).toBeVisible();
    expect(screen.getByText("replacement.csv")).toBeVisible();
    expect(screen.queryByText("second.csv")).not.toBeInTheDocument();
  });

  it("keeps a replacement intent through the existing refusal dialog", async () => {
    const user = userEvent.setup();
    const first = file("first.csv");
    const change = vi.fn();
    render(<UploadField aria-label="Attachments" multiple value={[first]} onChange={change} accept=".csv" />);
    await user.click(screen.getByRole("button", { name: "Replace first.csv" }));
    choose(screen.getByLabelText("Replace file"), [file("wrong.exe", "application/octet-stream")]);
    expect(await screen.findByRole("dialog", { name: "File not accepted" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Choose another file" }));
    choose(screen.getByLabelText("Replace file"), [file("replacement.csv")]);
    expect(change).toHaveBeenLastCalledWith([expect.objectContaining({ name: "replacement.csv" })]);
  });

  it("does not append a stale replacement after its original file was removed", async () => {
    const user = userEvent.setup();
    const first = file("first.csv");
    const change = vi.fn();
    const { rerender } = render(<UploadField aria-label="Attachments" multiple value={[first]} onChange={change} />);
    await user.click(screen.getByRole("button", { name: "Replace first.csv" }));
    rerender(<UploadField aria-label="Attachments" multiple value={[]} onChange={change} />);
    choose(screen.getByLabelText("Replace file"), [file("replacement.csv")]);
    expect(change).not.toHaveBeenCalled();
  });

  it("shows the replacement hint on keyboard focus", async () => {
    const user = userEvent.setup();
    render(<UploadField aria-label="Attachments" value={file("first.csv")} />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Replace first.csv" })).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Replace file");
  });

  it("owns the preview, renders Worksheet for CSV and restores focus without choosing files", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { container } = render(<UploadField aria-label="Attachments" value={file("first.csv")} onChange={change} />);
    const input = screen.getByLabelText("Attachments");
    const chooser = vi.spyOn(input, "click");
    const preview = screen.getByRole("button", { name: "Preview first.csv" });
    const actions = container.querySelector(".nova-upload-field__file-card-actions");
    expect(actions?.lastElementChild).toHaveAccessibleName("Remove first.csv");
    await user.click(preview);
    const dialog = await screen.findByRole("dialog", { name: "Record preview" });
    expect(dialog).toHaveAccessibleDescription("first.csv");
    expect(await within(dialog).findByRole("grid", { name: /first.csv worksheet/ })).toBeVisible();
    expect(within(dialog).getByRole("gridcell", { name: "12" })).toBeVisible();
    expect(change).not.toHaveBeenCalled();
    expect(chooser).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Record preview" })).not.toBeInTheDocument());
    await waitFor(() => expect(preview).toHaveFocus());
    expect(PreviewURL.revokeObjectURL).toHaveBeenCalledWith("blob:upload-preview");
  });

  it("uses translated action names and keeps an explicit file error", () => {
    render(<UploadField aria-label="Pièces jointes" value={file("first.csv")} labels={{
      uploadPrompt: "Déposez vos fichiers",
      replaceFile: "Remplacer le fichier",
      previewFile: (name) => `Aperçu de ${name}`,
      removeFile: (name) => `Retirer ${name}`,
      failed: "Échec",
    }} fileStatuses={[{ status: "failed", error: "Erreur fournie" }]} />);
    expect(screen.getByText("Déposez vos fichiers")).toBeVisible();
    expect(screen.getByRole("button", { name: "Aperçu de first.csv" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Retirer first.csv" })).toBeVisible();
    expect(screen.getByText("Erreur fournie")).toBeVisible();
  });

  it("keeps English defaults when an optional label is undefined", () => {
    render(<UploadField aria-label="Attachments" value={file("first.csv")} labels={{ previewFile: undefined }} />);
    expect(screen.getByRole("button", { name: "Preview first.csv" })).toBeVisible();
  });

  it("disables retry with the field", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    render(<UploadField aria-label="Attachments" value={file("first.csv")} disabled onRetry={retry}
      fileStatuses={[{ status: "failed", retryable: true }]} />);
    const button = screen.getByRole("button", { name: "Try again" });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(retry).not.toHaveBeenCalled();
  });

  it("localizes derived hints and refusals, including the dialog's Close name", async () => {
    const user = userEvent.setup();
    render(<UploadField aria-label="Pièces jointes" accept=".csv" maxSize={3} labels={{
      formatAcceptedTypes: () => "CSV localisé",
      formatSizeLimit: () => "3 octets",
      hint: (formats, limit) => `${formats}, ${limit}`,
      sizeRefusal: (count, limit) => `${count} fichier dépasse ${limit}`,
      refusalTitle: () => "Fichier refusé",
      close: "Fermer",
      cancel: "Annuler",
      chooseAnotherFile: "Choisir un autre fichier",
    }} />);
    expect(screen.getByText("CSV localisé, 3 octets")).toBeVisible();
    choose(screen.getByLabelText("Pièces jointes"), [file("large.csv")]);
    const dialog = await screen.findByRole("dialog", { name: "Fichier refusé" });
    expect(within(dialog).getByText("1 fichier dépasse 3 octets")).toBeVisible();
    await user.click(within(dialog).getByRole("button", { name: "Fermer" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
