import { describe, expect, it } from "vitest";
import { recordPreviewKind } from "./utils";

describe("recordPreviewKind", () => {
  it.each([
    [{ id: "scan", name: "scan.tiff", mimeType: "image/tiff" }, "unsupported"],
    [{ id: "scan", name: "scan.tif" }, "unsupported"],
    [{ id: "scan", name: "scan", mimeType: "image/tif" }, "unsupported"],
    [{ id: "sitting", name: "sitting.mpga" }, "audio"],
    // .mpeg is shared by MPEG video and audio, so a bare name is not trusted as audio.
    [{ id: "clip", name: "clip.mpeg" }, "unsupported"],
    [{ id: "sitting", name: "sitting.mpeg", mimeType: "audio/mpeg" }, "audio"],
    [{ id: "clip", name: "clip.mpeg", mimeType: "video/mpeg" }, "video"],
    [{ id: "photo", name: "photo", mimeType: "image/png" }, "image"],
  ] as const)("detects %o as %s", (item, kind) => {
    expect(recordPreviewKind(item)).toBe(kind);
  });

  it("keeps an explicit kind over detection", () => {
    expect(
      recordPreviewKind({ id: "scan", name: "scan.tif", kind: "image" }),
    ).toBe("image");
  });
});
