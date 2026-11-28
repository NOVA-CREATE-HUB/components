import type { RecordPreviewItem } from "../../types/record-preview";

const MAX_ARCHIVE_BYTES = 256 * 1024 * 1024;

const encoder = new TextEncoder();

async function crc32(bytes: Uint8Array, signal: AbortSignal): Promise<number> {
  let checksum = 0xffffffff;

  for (let index = 0; index < bytes.length; index++) {
    if (index % 262144 === 0) {
      signal.throwIfAborted();
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }

    const byte = bytes[index];
    checksum ^= byte;

    for (let bit = 0; bit < 8; bit++)
      checksum = (checksum >>> 1) ^ (checksum & 1 ? 0xedb88320 : 0);
  }

  return (checksum ^ 0xffffffff) >>> 0;
}

function header(size: number) {
  const bytes = new Uint8Array(size);

  return { bytes, view: new DataView(bytes.buffer) };
}

/** Stored ZIP entries preserve original bytes and UTF-8 filenames. */
export async function attachmentArchive(
  items: readonly RecordPreviewItem[],
  signal: AbortSignal,
): Promise<Blob> {
  const files: BlobPart[] = [];
  const directory: BlobPart[] = [];
  const names = new Set<string>();
  let offset = 0;
  let directorySize = 0;
  let count = 0;

  for (const item of items) {
    signal.throwIfAborted();

    if (item.access === "denied" || (!item.file && !item.src)) continue;
    let file = item.file;

    if (!file) {
      const response = await fetch(item.src!, { signal });

      if (
        !response.ok ||
        Number(response.headers.get("content-length")) + offset >
          MAX_ARCHIVE_BYTES
      )
        throw new Error("Archive download failed");
      const reader = response.body?.getReader();

      if (!reader) throw new Error("Archive response has no body");
      const chunks: BlobPart[] = [];
      let length = 0;

      try {
        while (true) {
          const chunk = await reader.read();

          if (chunk.done) break;
          length += chunk.value.byteLength;

          if (length + offset > MAX_ARCHIVE_BYTES)
            throw new Error("Archive exceeds size limit");
          chunks.push(new Uint8Array(chunk.value));
        }
      } finally {
        await reader.cancel();
      }

      file = new Blob(chunks);
    }

    if (file.size + offset > MAX_ARCHIVE_BYTES || count >= 65535)
      throw new Error("Archive exceeds size limit");
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();

    const baseName =
      Array.from(item.name, (character) =>
        character === "/" || character === "\\" || character.charCodeAt(0) < 32
          ? "_"
          : character,
      )
        .join("")
        .replace(/^\.+$/, "attachment") || "attachment";

    let name = baseName;
    let suffix = 2;

    while (names.has(name.toLowerCase())) name = `${suffix++}-${baseName}`;
    names.add(name.toLowerCase());
    const filename = encoder.encode(name);

    if (filename.length > 65535)
      throw new Error("Archive filename exceeds size limit");
    const checksum = await crc32(bytes, signal);
    const local = header(30);
    local.view.setUint32(0, 0x04034b50, true);
    local.view.setUint16(4, 20, true);
    local.view.setUint16(6, 0x0800, true);
    local.view.setUint16(12, 33, true);
    local.view.setUint32(14, checksum, true);
    local.view.setUint32(18, bytes.length, true);
    local.view.setUint32(22, bytes.length, true);
    local.view.setUint16(26, filename.length, true);
    const central = header(46);
    central.view.setUint32(0, 0x02014b50, true);
    central.view.setUint16(4, 20, true);
    central.view.setUint16(6, 20, true);
    central.view.setUint16(8, 0x0800, true);
    central.view.setUint16(14, 33, true);
    central.view.setUint32(16, checksum, true);
    central.view.setUint32(20, bytes.length, true);
    central.view.setUint32(24, bytes.length, true);
    central.view.setUint16(28, filename.length, true);
    central.view.setUint32(42, offset, true);
    files.push(local.bytes, filename, bytes);
    directory.push(central.bytes, filename);
    offset += local.bytes.length + filename.length + bytes.length;
    directorySize += central.bytes.length + filename.length;
    count++;
  }

  signal.throwIfAborted();

  if (!count) throw new Error("Archive has no accessible files");
  const end = header(22);
  end.view.setUint32(0, 0x06054b50, true);
  end.view.setUint16(8, count, true);
  end.view.setUint16(10, count, true);
  end.view.setUint32(12, directorySize, true);
  end.view.setUint32(16, offset, true);

  return new Blob([...files, ...directory, end.bytes], {
    type: "application/zip",
  });
}

export function saveAttachment(src: string, name: string): void {
  const anchor = document.createElement("a");
  anchor.href = src;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}
