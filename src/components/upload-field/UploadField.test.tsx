import { requiredElement } from "../../test/required-element";
import { createRef, forwardRef } from "react";
import { useForm } from "react-hook-form";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileFormatIcon, UploadField as UploadFieldImpl } from "./UploadField";
import type { UploadFieldProps } from "../../types/upload-field";

// UploadField now requires an accessible name (the file input is the control a
// keyboard user reaches, and an unnamed one announces only "Choose file").
// These cases are not about the name, so they get a default one here. The
// Omit distributes so the onRetry and fileStatuses pairing stays checked.
type WithoutName<T> = T extends unknown ? Omit<T, "aria-label" | "aria-labelledby"> : never;

const UploadField = forwardRef<HTMLDivElement, WithoutName<UploadFieldProps>>(function UploadField(
  props,
  ref,
) {
  return <UploadFieldImpl ref={ref} aria-label="Attach a file" {...props} />;
});

function createFile(name: string, type: string, size = 1024) {
  return new File([new ArrayBuffer(size)], name, { type });
}

function setFileInput(files: File[]) {
  const input = requiredElement(document.querySelector<HTMLInputElement>('input[type="file"]'));
  Object.defineProperty(input, "files", {
    value: files,
    configurable: true,
  });
  fireEvent.change(input);
}

describe("UploadField", () => {
  it("renders dropzone with title and subtitle", () => {
    render(<UploadField accept=".csv" maxSize={10 * 1024 * 1024} />);
    expect(screen.getByText("Click to upload or drag and drop")).toBeInTheDocument();
    expect(screen.getByText("Only CSV files are supported. Maximum filesize 10MB.")).toBeInTheDocument();
  });

  it("names every accepted format, not just the first match", () => {
    render(<UploadField accept=".pdf,.jpg,.jpeg" />);
    expect(screen.getByText("Only PDF and JPG files are supported.")).toBeInTheDocument();
  });

  it("names formats the old chain did not know about", () => {
    render(<UploadField accept=".png,.jpg" />);
    expect(screen.getByText("Only PNG and JPG files are supported.")).toBeInTheDocument();
  });

  it("lists three or more formats with a serial comma", () => {
    render(<UploadField accept=".png,.jpeg,.pdf" />);
    expect(screen.getByText("Only PNG, JPG and PDF files are supported.")).toBeInTheDocument();
  });

  it("reads a wildcard MIME group alongside an extension", () => {
    render(<UploadField accept="image/*,.pdf" />);
    expect(screen.getByText("Only image and PDF files are supported.")).toBeInTheDocument();
  });

  it("names the formats in the spreadsheet accept string", () => {
    // The exact string UploadStep passes. It supplies its own "Spreadsheet
    // files" wording via `subtitle`, so the derived text stays generic here.
    render(
      <UploadField accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" />,
    );
    expect(screen.getByText("Only Excel and CSV files are supported.")).toBeInTheDocument();
  });

  it("treats an explicit null subtitle as a request to hide it", () => {
    render(<UploadField accept=".pdf" subtitle={null} />);
    expect(document.querySelector(".nova-upload-field__subtitle")).toBeNull();
  });

  it("drops the support sentence when nothing is accepted", () => {
    render(<UploadField />);
    expect(screen.queryByText(/are supported/)).not.toBeInTheDocument();
    expect(document.querySelector(".nova-upload-field__subtitle")).toBeNull();
  });

  it("keeps the size sentence when only maxSize is set", () => {
    render(<UploadField maxSize={5 * 1024 * 1024} />);
    expect(screen.getByText("Maximum filesize 5MB.")).toBeInTheDocument();
  });

  it("lets the consumer write the subtitle", () => {
    render(<UploadField accept=".pdf" subtitle="Attach the signed evidence" />);
    expect(screen.getByText("Attach the signed evidence")).toBeInTheDocument();
    expect(screen.queryByText(/are supported/)).not.toBeInTheDocument();
  });

  it("hides the subtitle when passed an empty string", () => {
    render(<UploadField accept=".pdf" subtitle="" />);
    expect(document.querySelector(".nova-upload-field__subtitle")).toBeNull();
  });

  it("does not leak subtitle onto the DOM node", () => {
    render(<UploadField accept=".pdf" subtitle="Custom hint" />);
    expect(document.querySelector(".nova-upload-field")).not.toHaveAttribute("subtitle");
  });

  it("renders upload button", () => {
    render(<UploadField />);
    expect(document.querySelector(".nova-upload-field__action")).toHaveTextContent("Upload file");
  });

  it("renders inline variant as a compact row", () => {
    render(<UploadField variant="inline" accept=".pdf" />);
    const root = document.querySelector(".nova-upload-field")!;
    expect(root).toHaveClass("nova-upload-field--inline");
    expect(root.querySelector(".nova-upload-field__text")).toBeInTheDocument();
    expect(screen.getByText("Click to upload or drag and drop")).toBeInTheDocument();
  });

  it("inline variant keeps the file card in the row", () => {
    const file = createFile("cv.pdf", "application/pdf");
    render(<UploadField variant="inline" value={file} onChange={() => {}} />);
    const root = document.querySelector(".nova-upload-field")!;
    expect(root).toHaveClass("nova-upload-field--inline");
    expect(root).toHaveClass("nova-upload-field--has-files");
    expect(root.querySelector(".nova-upload-field__files")).toBeInTheDocument();
    expect(screen.getByText("cv.pdf")).toBeInTheDocument();
  });

  it("renders cloud upload icon", () => {
    render(<UploadField />);
    expect(document.querySelector(".nova-upload-field__icon svg")).toBeInTheDocument();
  });

  it("forwards ref to the root element", () => {
    const ref = createRef<HTMLDivElement>();
    render(<UploadField ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("applies invalid styling and aria-invalid", () => {
    render(<UploadField invalid />);
    expect(document.querySelector(".nova-upload-field--invalid")).toBeInTheDocument();
    // On the input, not the container: the input is the control now (DS-07), and
    // aria-invalid on a plain <div> is not announced to anyone.
    expect(screen.getByLabelText("Attach a file")).toHaveAttribute("aria-invalid", "true");
  });

  it("respects aria-invalid over invalid prop", () => {
    render(<UploadField invalid={false} aria-invalid="true" />);
    expect(document.querySelector(".nova-upload-field--invalid")).toBeInTheDocument();
  });

  it("applies disabled styling and class", () => {
    render(<UploadField disabled />);
    expect(document.querySelector(".nova-upload-field--disabled")).toBeInTheDocument();
  });

  it("forwards aria-describedby to the control", () => {
    render(<UploadField aria-describedby="desc-id" />);
    expect(screen.getByLabelText("Attach a file")).toHaveAttribute("aria-describedby", "desc-id");
  });

  it("merges classNames onto parts", () => {
    render(
      <UploadField
        className="custom-classname"
        classNames={{
          root: "custom-root",
          removeButton: "custom-remove",
        }}
      />,
    );
    expect(document.querySelector(".nova-upload-field")).toHaveClass("custom-root");
    expect(document.querySelector(".nova-upload-field")).toHaveClass("custom-classname");
  });

  it("triggers onChange with single file on selection", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);
    setFileInput([createFile("photo.jpg", "image/jpeg")]);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("shows file card after selection", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);
    setFileInput([createFile("report.pdf", "application/pdf", 204800)]);

    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.getByText("200 KB")).toBeInTheDocument();
  });

  it("shows replace button when file is selected", () => {
    render(<UploadField />);
    setFileInput([createFile("doc.txt", "text/plain")]);
    expect(screen.getByRole("button", { name: "Replace file" })).toBeInTheDocument();
  });

  it("removes file and shows upload button on delete", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);
    setFileInput([createFile("doc.txt", "text/plain")]);

    const removeButton = screen.getByRole("button", { name: /^Remove /i });
    await user.click(removeButton);

    expect(onChange).toHaveBeenCalledWith(null);
    expect(document.querySelector(".nova-upload-field__action")).toHaveTextContent("Upload file");
  });

  it("does not show remove button when disabled", () => {
    render(<UploadField disabled />);
    setFileInput([createFile("doc.txt", "text/plain")]);
    expect(screen.queryByRole("button", { name: /^Remove /i })).not.toBeInTheDocument();
  });

  it("applies drag-over class when dragging over dropzone", () => {
    render(<UploadField />);
    const dropzone = document.querySelector(".nova-upload-field")!;
    fireEvent.dragOver(dropzone, { bubbles: true });
    expect(document.querySelector(".nova-upload-field--drag-over")).toBeInTheDocument();
  });

  it("removes drag-over class on drag leave", () => {
    render(<UploadField />);
    const dropzone = document.querySelector(".nova-upload-field")!;
    fireEvent.dragOver(dropzone, { bubbles: true });
    expect(document.querySelector(".nova-upload-field--drag-over")).toBeInTheDocument();
    fireEvent.dragLeave(dropzone, { bubbles: true });
    expect(document.querySelector(".nova-upload-field--drag-over")).not.toBeInTheDocument();
  });

  it("handles multiple files when multiple is true", () => {
    const onChange = vi.fn();
    render(<UploadField multiple onChange={onChange} />);
    setFileInput([createFile("a.png", "image/png"), createFile("b.png", "image/png")]);
    const files = onChange.mock.calls[0][0];
    expect(files).toHaveLength(2);
  });

  it("offers a browse action in multiple mode", () => {
    render(<UploadField multiple />);
    expect(screen.getByRole("button", { name: "Upload file" })).toBeInTheDocument();
  });

  it("supports controlled single value", () => {
    const file = createFile("avatar.jpg", "image/jpeg");
    render(<UploadField value={file} onChange={() => {}} />);
    expect(screen.getByText("avatar.jpg")).toBeInTheDocument();
  });

  it("supports controlled multiple value", () => {
    const file1 = createFile("a.jpg", "image/jpeg");
    const file2 = createFile("b.jpg", "image/jpeg");
    render(<UploadField value={[file1, file2]} onChange={() => {}} />);
    expect(screen.getByText("a.jpg")).toBeInTheDocument();
    expect(screen.getByText("b.jpg")).toBeInTheDocument();
  });

  it("displays correct icon for image files", () => {
    const file = createFile("photo.jpg", "image/jpeg");
    render(<UploadField value={file} onChange={() => {}} />);
    expect(document.querySelector('svg[data-file-kind="image"]')).toBeInTheDocument();
  });

  it("displays correct icon for video files", () => {
    const file = createFile("movie.mp4", "video/mp4");
    render(<UploadField value={file} onChange={() => {}} />);
    expect(document.querySelector('svg[data-file-kind="video"]')).toBeInTheDocument();
  });

  it("displays correct icon for pdf files", () => {
    const file = createFile("doc.pdf", "application/pdf");
    render(<UploadField value={file} onChange={() => {}} />);
    const fileIcon = document.querySelector(".nova-upload-field__file-card-icon");
    expect(fileIcon?.querySelector("svg")).toBeInTheDocument();
  });

  it("displays correct icon for text files", () => {
    const file = createFile("notes.txt", "text/plain");
    render(<UploadField value={file} onChange={() => {}} />);
    expect(document.querySelector('svg[data-file-kind="text"]')).toBeInTheDocument();
  });

  it("filters files exceeding maxSize", () => {
    const onChange = vi.fn();
    render(<UploadField maxSize={500} onChange={onChange} />);
    setFileInput([createFile("large.jpg", "image/jpeg", 1024)]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("explains a size refusal and offers another file, not a retry", async () => {
    const user = userEvent.setup();
    render(<UploadField maxSize={5 * 1024 * 1024} />);
    const input = requiredElement(document.querySelector<HTMLInputElement>('input[type="file"]'));
    const openPicker = vi.spyOn(input, "click");

    setFileInput([createFile("scan.pdf", "application/pdf", 6 * 1024 * 1024)]);

    expect(screen.getByRole("dialog", { name: "File not accepted" })).toBeInTheDocument();
    expect(screen.getByText("scan.pdf")).toBeInTheDocument();
    expect(
      screen.getByText("This file is larger than the maximum size of 5MB."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Choose another file" }));
    expect(openPicker).toHaveBeenCalledTimes(1);
  });

  it("names only the oversized files of a mixed pick and keeps the rest", () => {
    const onChange = vi.fn();
    render(<UploadField multiple maxSize={500} onChange={onChange} />);

    setFileInput([
      createFile("small.pdf", "application/pdf", 100),
      createFile("large.pdf", "application/pdf", 1024),
    ]);

    expect(onChange.mock.calls[0]?.[0]?.map((file: File) => file.name)).toEqual(["small.pdf"]);
    expect(screen.getByText("large.pdf")).toBeInTheDocument();
  });

  it("gives each reason once and names every file refused for it", () => {
    render(<UploadField multiple accept=".pdf" maxSize={500} />);

    setFileInput([
      createFile("a.exe", "application/octet-stream"),
      createFile("b.exe", "application/octet-stream"),
      createFile("big.pdf", "application/pdf", 1024),
    ]);

    const dialog = screen.getByRole("dialog", { name: "Files not accepted" });
    const refusals = Array.from(dialog.querySelectorAll(".nova-upload-field__dialog-refusal"));

    expect(refusals.map((refusal) => refusal.textContent)).toEqual([
      "a.exe and b.exeThese file types are not accepted. Only PDF files are supported.",
      "big.pdfThis file is larger than the maximum size of 500B.",
    ]);
  });

  it("counts the names past five rather than repeating one reason 25 times", () => {
    render(<UploadField multiple accept=".pdf" />);

    setFileInput(
      Array.from({ length: 25 }, (_, i) => createFile(`file-${i + 1}.exe`, "application/octet-stream")),
    );

    const dialog = screen.getByRole("dialog", { name: "Files not accepted" });
    const refusals = Array.from(dialog.querySelectorAll(".nova-upload-field__dialog-refusal"));

    expect(refusals).toHaveLength(1);
    expect(refusals[0]?.textContent).toBe(
      "file-1.exe, file-2.exe, file-3.exe, file-4.exe, file-5.exe and 20 more files" +
        "These file types are not accepted. Only PDF files are supported.",
    );
  });

  it("states a fractional limit as it is, never rounded up", () => {
    render(<UploadField maxSize={1.5 * 1024 * 1024} />);
    expect(screen.getByText("Maximum filesize 1.5MB.")).toBeInTheDocument();

    setFileInput([createFile("scan.pdf", "application/pdf", 1.7 * 1024 * 1024)]);
    expect(
      screen.getByText("This file is larger than the maximum size of 1.5MB."),
    ).toBeInTheDocument();
  });

  it("states every tenth-of-a-megabyte limit from 1 to 50 MB exactly", () => {
    const { rerender } = render(<UploadField maxSize={1024 * 1024} />);
    const misread: string[] = [];

    // 2.3 * 1024 * 1024 / (1024 * 1024) is 2.2999999999999998 in floating point.
    for (let tenths = 10; tenths <= 500; tenths++) {
      const expected = String(tenths / 10);
      rerender(<UploadField maxSize={(tenths / 10) * 1024 * 1024} />);

      if (!screen.queryByText(`Maximum filesize ${expected}MB.`)) misread.push(expected);
    }

    expect(misread).toEqual([]);
  });

  it("rounds an uneven limit down so it never reads larger than it is", () => {
    render(<UploadField maxSize={1_000_000} />);
    // 1,000,000 bytes is 976.5625 KB; "977KB" would promise more than the field takes.
    expect(screen.getByText("Maximum filesize 976.56KB.")).toBeInTheDocument();
  });

  it("gives the refusal dialog footer its own class so a long action keeps one line", () => {
    render(<UploadField accept=".pdf" />);

    setFileInput([createFile("a.exe", "application/octet-stream")]);

    const dialog = screen.getByRole("dialog", { name: "File not accepted" });
    expect(dialog.querySelector(".nova-upload-field__dialog-footer")).not.toBeNull();
  });

  it("treats maxSize={0} as no limit", () => {
    const onChange = vi.fn();
    render(<UploadField multiple maxSize={0} onChange={onChange} />);

    setFileInput([createFile("large.pdf", "application/pdf", 50 * 1024 * 1024)]);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onChange.mock.calls[0]?.[0]?.map((file: File) => file.name)).toEqual(["large.pdf"]);
    expect(screen.queryByText(/maximum/i)).toBeNull();
  });

  it("renders with hidden file input having accept attribute", () => {
    render(<UploadField accept="image/*" />);
    const input = document.querySelector('input[type="file"]');
    expect(input).toHaveAttribute("accept", "image/*");
  });

  it("renders with hidden file input having name attribute", () => {
    render(<UploadField name="avatar" />);
    const input = document.querySelector('input[type="file"]');
    expect(input).toHaveAttribute("name", "avatar");
  });

  it("shows upload button when value is cleared", () => {
    const file = createFile("test.png", "image/png");
    const { rerender } = render(<UploadField value={file} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Replace file" })).toBeInTheDocument();

    rerender(<UploadField value={null} onChange={() => {}} />);
    expect(document.querySelector(".nova-upload-field__action")).toHaveTextContent("Upload file");
  });

  // Uncontrolled mode
  it("manages internal state in uncontrolled mode", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);
    setFileInput([createFile("doc.pdf", "application/pdf")]);
    expect(onChange).toHaveBeenCalledOnce();
    expect(screen.getByText("doc.pdf")).toBeInTheDocument();
  });

  it("removes file in uncontrolled mode", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);
    setFileInput([createFile("notes.txt", "text/plain")]);
    expect(screen.getByText("notes.txt")).toBeInTheDocument();

    const removeButton = screen.getByRole("button", { name: /^Remove /i });
    await user.click(removeButton);
    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.queryByText("notes.txt")).not.toBeInTheDocument();
  });

  // RHF integration
  it("works with react-hook-form controlled", () => {
    function Form() {
      const form = useForm<{ file: File | null }>({
        defaultValues: { file: null },
      });

      return (
        <form onSubmit={form.handleSubmit(() => {})}>
          <UploadField
            value={form.watch("file") ?? undefined}
            onChange={(v) => form.setValue("file", v instanceof File ? v : null)}
          />
          <span data-testid="value">
            {form.watch("file")?.name ?? "none"}
          </span>
        </form>
      );
    }

    render(<Form />);
    expect(screen.getByTestId("value")).toHaveTextContent("none");

    setFileInput([createFile("avatar.jpg", "image/jpeg")]);
    expect(screen.getByTestId("value")).toHaveTextContent("avatar.jpg");
  });
});

describe("UploadField file status", () => {
  it("renders a progress bar and cancel control for an uploading file", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const file = createFile("report.pdf", "application/pdf");
    render(
      <UploadField
        multiple
        value={[file]}
        fileStatuses={[{ status: "uploading", progress: 40 }]}
        onCancel={onCancel}
        onChange={() => {}}
      />,
    );

    expect(document.querySelector(".nova-progress-bar")).toBeInTheDocument();
    expect(
      document.querySelector(".nova-progress-bar__indicator"),
    ).toHaveStyle({ width: "40%" });

    const cancelButton = screen.getByRole("button", {
      name: "Cancel upload of report.pdf",
    });

    await user.click(cancelButton);
    expect(onCancel).toHaveBeenCalledWith(file, 0);
  });

  it("renders a completed check icon and keeps the remove button", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const file = createFile("report.pdf", "application/pdf");
    render(
      <UploadField
        multiple
        value={[file]}
        fileStatuses={[{ status: "completed" }]}
        onChange={onChange}
      />,
    );

    expect(
      document.querySelector(".nova-upload-field__file-card-completed-icon"),
    ).toBeInTheDocument();

    const removeButton = screen.getByRole("button", {
      name: "Remove report.pdf",
    });

    await user.click(removeButton);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("renders a retryable failed card with red border and Try again", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const file = createFile("report.pdf", "application/pdf");
    render(
      <UploadField
        multiple
        value={[file]}
        fileStatuses={[{ status: "failed", error: "Network error", retryable: true }]}
        onRetry={onRetry}
        onChange={() => {}}
      />,
    );

    expect(
      document.querySelector(".nova-upload-field__file-card--failed"),
    ).toBeInTheDocument();
    expect(screen.getByText("Network error")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledWith(file, 0);
  });

  it("offers no retry for a refusal of the file itself, only its removal", () => {
    const file = createFile("scan.tif", "image/tiff");
    render(
      <UploadField
        multiple
        value={[file]}
        fileStatuses={[{ status: "failed", error: "This file type is not accepted.", retryable: false }]}
        onRetry={vi.fn()}
        onChange={() => {}}
      />,
    );

    expect(screen.getByText("This file type is not accepted.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(screen.getByRole("button", { name: "Remove scan.tif" })).toBeInTheDocument();
  });

  it("offers no retry when no onRetry handler is given", () => {
    render(
      <UploadField
        multiple
        value={[createFile("report.pdf", "application/pdf")]}
        fileStatuses={[{ status: "failed", error: "Network error", retryable: true }]}
        onChange={() => {}}
      />,
    );

    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("removes only the targeted file when multiple files are present", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const fileA = createFile("a.txt", "text/plain");
    const fileB = createFile("b.txt", "text/plain");
    render(
      <UploadField multiple value={[fileA, fileB]} onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Remove a.txt" }));
    expect(onChange).toHaveBeenCalledWith([fileB]);
  });
});

describe("FileFormatIcon", () => {
  it("renders a distinct icon per file kind", () => {
    const { container: pdf } = render(
      <FileFormatIcon file={createFile("doc.pdf", "application/pdf")} />,
    );

    const { container: image } = render(
      <FileFormatIcon file={createFile("photo.png", "image/png")} />,
    );

    expect(pdf.querySelector("svg")).toBeInTheDocument();
    expect(image.querySelector("svg")).toBeInTheDocument();
    expect(pdf.innerHTML).not.toBe(image.innerHTML);
  });
});

describe("UploadField file name safety", () => {
  const NUL = String.fromCharCode(0);
  const RTL_OVERRIDE = String.fromCharCode(0x202e);

  it("rejects a poison null byte in the name", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);

    setFileInput([createFile(`shell.php${NUL}.jpg`, "image/jpeg")]);

    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText("This file name contains hidden control characters. Rename the file and try again."),
    ).toBeInTheDocument();
  });

  it("rejects a path separator in the name", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);

    setFileInput([createFile("../../etc/passwd", "text/plain")]);

    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText("This file name contains a path separator. Rename the file and try again."),
    ).toBeInTheDocument();
  });

  it("rejects a bidi override that disguises the extension", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);

    setFileInput([createFile(`photo${RTL_OVERRIDE}gnp.exe`, "application/octet-stream")]);

    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText("This file name contains hidden characters that disguise its real type. Rename the file and try again."),
    ).toBeInTheDocument();
  });

  it("refuses a file whose type is not in accept and attaches nothing", () => {
    const onChange = vi.fn();
    render(<UploadField accept=".pdf,.tif" onChange={onChange} />);

    setFileInput([createFile("scan.exe", "application/octet-stream")]);

    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText("This file type is not accepted. Only PDF and TIF files are supported."),
    ).toBeInTheDocument();
  });

  it("keeps the accepted files of a mixed pick and names the refused ones", () => {
    const onChange = vi.fn();
    render(<UploadField multiple accept=".pdf" onChange={onChange} />);

    setFileInput([
      createFile("a.exe", "application/octet-stream"),
      createFile("b.pdf", "application/pdf"),
      createFile("c.bat", "application/octet-stream"),
    ]);

    expect(onChange.mock.calls[0]?.[0]?.map((file: File) => file.name)).toEqual(["b.pdf"]);
    expect(screen.getByText("a.exe and c.bat")).toBeInTheDocument();
    expect(
      screen.getByText("These file types are not accepted. Only PDF files are supported."),
    ).toBeInTheDocument();
  });

  it("matches a MIME accept by extension when the browser reports no type", () => {
    const onChange = vi.fn();
    render(<UploadField accept="application/pdf" onChange={onChange} />);

    setFileInput([createFile("scan.PDF", "")]);

    expect(onChange.mock.calls[0]?.[0]?.name).toBe("scan.PDF");
  });

  it("matches office and image MIME accepts by extension, and a type/* group too", () => {
    const onChange = vi.fn();
    render(
      <UploadField
        multiple
        accept="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/*"
        onChange={onChange}
      />,
    );

    setFileInput([createFile("book.xlsx", ""), createFile("photo.jpg", ""), createFile("notes.txt", "")]);

    expect(onChange.mock.calls[0]?.[0]?.map((file: File) => file.name)).toEqual([
      "book.xlsx",
      "photo.jpg",
    ]);
    expect(screen.getByText("notes.txt")).toBeInTheDocument();
  });

  it("still refuses a typeless file whose extension a MIME accept does not use", () => {
    const onChange = vi.fn();
    render(<UploadField accept="application/pdf" onChange={onChange} />);

    setFileInput([createFile("scan.exe", "")]);

    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText("This file type is not accepted. Only PDF files are supported."),
    ).toBeInTheDocument();
  });

  it("accepts an extension regardless of its case", () => {
    const onChange = vi.fn();
    render(<UploadField accept=".pdf,.tif" onChange={onChange} />);

    setFileInput([createFile("scan.PDF", "application/pdf")]);

    expect(onChange.mock.calls[0]?.[0]?.name).toBe("scan.PDF");
  });

  it("accepts a type/* wildcard by the start of the MIME type", () => {
    const onChange = vi.fn();
    render(<UploadField accept="image/*" onChange={onChange} />);

    setFileInput([createFile("photo.png", "image/png")]);

    expect(onChange.mock.calls[0]?.[0]?.name).toBe("photo.png");
  });

  it("does not echo the raw name back into the dialog", () => {
    render(<UploadField />);

    setFileInput([createFile(`shell.php${NUL}.jpg`, "image/jpeg")]);

    const dialog = document.body.textContent ?? "";
    expect(dialog).not.toContain(NUL);
    expect(dialog).toContain("�");
  });

  it("rejects the whole selection, not just the offending file", () => {
    const onChange = vi.fn();
    render(<UploadField multiple onChange={onChange} />);

    setFileInput([
      createFile("fine.pdf", "application/pdf"),
      createFile(`bad${NUL}.pdf`, "application/pdf"),
    ]);

    expect(onChange).not.toHaveBeenCalled();
  });

  it("accepts an ordinary name", () => {
    const onChange = vi.fn();
    render(<UploadField onChange={onChange} />);

    setFileInput([createFile("quarterly report (final).pdf", "application/pdf")]);

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
