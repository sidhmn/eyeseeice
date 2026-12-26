/** The website shrinks photos to this size before sending them. */
export const MAX_PHOTO_EDGE = 1600;

const START = 0xd8;
const END = 0xd9;
const SCAN = 0xda;
const FRAMES = [0xc0, 0xc1, 0xc2];
/** Quantization tables, Huffman tables and restart interval. */
const TABLES = [0xdb, 0xc4, 0xdd];

const isMetadata = (marker: number) => (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
const isRestart = (marker: number) => marker >= 0xd0 && marker <= 0xd7;

/**
 * Rebuilds a JPEG from only the parts needed to draw it. EXIF, GPS, comments, embedded thumbnails
 * and anything after the image are dropped. Returns null if the file is not a JPEG we accept.
 */
export function cleanJpeg(input: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (input[0] !== 0xff || input[1] !== START) return null;

  const kept: Uint8Array[] = [input.subarray(0, 2)];
  let position = 2;
  let hasFrame = false;
  let hasScan = false;

  while (position < input.length) {
    if (input[position] !== 0xff) return null;
    while (input[position + 1] === 0xff) position += 1; // Padding is allowed before a marker.
    const marker = input[position + 1];
    if (marker === undefined) return null;

    if (marker === END) {
      if (!hasScan) return null;
      kept.push(Uint8Array.of(0xff, END));
      return join(kept);
    }

    const start = position;
    const length = readUint16(input, start + 2);
    position = start + 2 + length;
    if (length < 2 || position > input.length) return null;
    if (isMetadata(marker)) continue;

    if (FRAMES.includes(marker)) {
      if (hasFrame || length < 8) return null;
      const height = readUint16(input, start + 5);
      const width = readUint16(input, start + 7);
      if (!height || !width || Math.max(height, width) > MAX_PHOTO_EDGE) return null;
      hasFrame = true;
    } else if (marker === SCAN) {
      if (!hasFrame) return null;
      hasScan = true;
      position = findScanEnd(input, position);
    } else if (!TABLES.includes(marker)) {
      return null;
    }
    kept.push(input.subarray(start, position));
  }
  return null; // Cut off before the end marker.
}

/** Image data runs until a marker that is neither an escaped 0xff nor a restart. */
function findScanEnd(input: Uint8Array, from: number): number {
  let position = from;
  while (position < input.length) {
    const next = input[position + 1];
    if (input[position] === 0xff && next !== undefined && next !== 0 && !isRestart(next))
      return position;
    position += 1;
  }
  return input.length;
}

function readUint16(input: Uint8Array, at: number): number {
  return ((input[at] ?? 0) << 8) | (input[at + 1] ?? 0);
}

function join(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
