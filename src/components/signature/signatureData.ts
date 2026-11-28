import { z } from "zod";
import type {
  SignatureData,
  SignaturePoint,
  SignatureRecord,
  SignatureStroke,
} from "../../types/signature";

/** The metadata key every record keeps its signatures under. */
export const SIGNATURES_METADATA_KEY = "signatures";

export const DEFAULT_SIGNATURE_STROKE_WIDTH = 3.5;

const signaturePointSchema = z.tuple([z.number(), z.number()]);

/** Parses the JSON `SignaturePad` produces. */
export const signatureDataSchema = z.object({
  version: z.literal(1),
  width: z.number().positive(),
  height: z.number().positive(),
  strokes: z.array(z.array(signaturePointSchema).min(1)),
  capturedAt: z.string(),
}) satisfies z.ZodType<SignatureData>;

/** Parses one stored signature entry. */
export const signatureRecordSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  role: z.string(),
  system: z.string().optional(),
  kind: z.enum(["signature", "countersignature", "approval", "stamp"]).optional(),
  signedAt: z.string().optional(),
  signature: z.union([z.string().min(1), signatureDataSchema]),
}) satisfies z.ZodType<SignatureRecord>;

/**
 * Parses a record's metadata at the I/O boundary. Other keys pass through
 * untouched, and so do signature entries this version cannot read, so writing
 * the metadata back never loses anything. Anything that is not an object reads
 * as empty metadata.
 */
export const signatureMetadataSchema = z
  .object({ [SIGNATURES_METADATA_KEY]: z.array(z.unknown()).optional().catch(undefined) })
  .passthrough()
  .catch({});

export type SignatureMetadata = z.infer<typeof signatureMetadataSchema>;

function readableEntries(metadata: SignatureMetadata): SignatureRecord[] {
  return (metadata[SIGNATURES_METADATA_KEY] ?? []).flatMap((entry) => {
    const parsed = signatureRecordSchema.safeParse(entry);

    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * The signatures in a record's metadata, from the raw JSON:
 * `signaturesFromMetadata.parse(record.metadata)`. Entries that are not valid
 * signatures are left out rather than guessed at.
 */
export const signaturesFromMetadata = signatureMetadataSchema.transform(readableEntries);

/**
 * A copy of parsed metadata with `record` added to the end of its signatures.
 * Every other key, and every existing entry, is kept as it was.
 */
export function appendSignature(metadata: SignatureMetadata, record: SignatureRecord) {
  return {
    ...metadata,
    [SIGNATURES_METADATA_KEY]: [...(metadata[SIGNATURES_METADATA_KEY] ?? []), record],
  };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Points rounded to a tenth of a pixel, so stored JSON stays small. */
export function roundPoint(x: number, y: number): SignaturePoint {
  return [round(x), round(y)];
}

/** An SVG path for one stroke. A single point becomes a dot. */
export function strokeToPath(stroke: SignatureStroke): string {
  const [first, ...rest] = stroke;

  if (!first) return "";

  const start = `M${round(first[0])} ${round(first[1])}`;

  if (rest.length === 0) return `${start}l0.1 0`;

  return `${start}${rest.map(([x, y]) => `L${round(x)} ${round(y)}`).join("")}`;
}

export interface SignatureBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The box around the ink, padded by `padding`. Falls back to the capture box
 * when there is no ink.
 */
export function signatureBounds(data: SignatureData, padding = 4): SignatureBounds {
  const points = data.strokes.flat();

  if (points.length === 0) return { x: 0, y: 0, width: data.width, height: data.height };

  const horizontal = points.map(([x]) => x);
  const vertical = points.map(([, y]) => y);
  const minX = Math.min(...horizontal) - padding;
  const minY = Math.min(...vertical) - padding;

  return {
    x: round(minX),
    y: round(minY),
    width: round(Math.max(...horizontal) + padding - minX),
    height: round(Math.max(...vertical) + padding - minY),
  };
}

export interface SignatureSvgOptions {
  color?: string;
  strokeWidth?: number;
}

/** Standalone SVG markup for a signature, cropped to the ink. */
export function signatureToSvg(data: SignatureData, options: SignatureSvgOptions = {}): string {
  const { color = "#0f172a", strokeWidth = DEFAULT_SIGNATURE_STROKE_WIDTH } = options;
  const box = signatureBounds(data, strokeWidth * 2);
  const paths = data.strokes.map((stroke) => `<path d="${strokeToPath(stroke)}"/>`).join("");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" ` +
    `width="${box.width}" height="${box.height}" fill="none" stroke="${color}" ` +
    `stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
  );
}
