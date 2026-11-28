import { Blob as NodeBlob } from "node:buffer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachmentArchive } from "./archive";

afterEach(() => vi.unstubAllGlobals());

describe("attachment ZIP", () => {
  it("preserves bytes, sanitizes paths, disambiguates filenames and excludes denied files", async () => {
    vi.stubGlobal("Blob", NodeBlob);

    const archive = await attachmentArchive(
      [
        { id: "a", name: "évidence.txt", file: new Blob(["123456789"]) },
        { id: "b", name: "ÉVIDENCE.txt", file: new Blob(["second"]) },
        { id: "c", name: "../private.txt", file: new Blob(["third"]) },
        { id: "d", name: "denied.txt", access: "denied", src: "/private" },
      ],
      new AbortController().signal,
    );

    const bytes = new Uint8Array(await archive.arrayBuffer());
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(14, true)).toBe(0xcbf43926);
    expect(view.getUint16(bytes.length - 12, true)).toBe(3);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain("123456789");
    expect(text).toContain("2-ÉVIDENCE.txt");
    expect(text).toContain(".._private.txt");
    expect(text).not.toContain("denied.txt");
  });

  it("rejects aborts and failed remote downloads without producing partial archives", async () => {
    const aborted = new AbortController();
    aborted.abort();
    await expect(attachmentArchive([], aborted.signal)).rejects.toThrow();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("denied", { status: 403 })),
    );
    await expect(
      attachmentArchive(
        [{ id: "a", name: "file.txt", src: "/file" }],
        new AbortController().signal,
      ),
    ).rejects.toThrow("Archive download failed");
    await expect(
      attachmentArchive(
        [{ id: "a", name: "file.txt", src: "/file", access: "denied" }],
        new AbortController().signal,
      ),
    ).rejects.toThrow("Archive has no accessible files");
    expect(fetch).toHaveBeenCalledOnce();
  });
});
