import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanJpeg, MAX_PHOTO_EDGE } from '../../supabase/functions/_shared/jpeg.ts';

const original = new Uint8Array(readFileSync('tests/e2e/fixtures/gps.jpg'));
const contains = (bytes: Uint8Array, text: string) => Buffer.from(bytes).includes(text);
const append = (bytes: Uint8Array, text: string) => Uint8Array.from([...bytes, ...Buffer.from(text)]);

/** Copies the photo with a different size in its frame header. */
function resized(width: number, height: number) {
  const bytes = original.slice();
  const frame = Buffer.from(bytes).indexOf(Buffer.of(0xff, 0xc0));
  new DataView(bytes.buffer).setUint16(frame + 5, height);
  new DataView(bytes.buffer).setUint16(frame + 7, width);
  return bytes;
}

describe('cleanJpeg', () => {
  it('drops EXIF and keeps a complete JPEG', () => {
    expect(contains(original, 'Exif')).toBe(true);
    const cleaned = cleanJpeg(original)!;
    expect(contains(cleaned, 'Exif')).toBe(false);
    expect(contains(cleaned, 'SecretCam')).toBe(false);
    expect([...cleaned.subarray(0, 2), ...cleaned.subarray(-2)]).toEqual([0xff, 0xd8, 0xff, 0xd9]);
  });

  it('drops comments and anything hidden after the image', () => {
    const comment = [0xff, 0xfe, 0, 8, ...Buffer.from('secret')];
    const input = append(Uint8Array.from([0xff, 0xd8, ...comment, ...original.subarray(2)]), 'hidden');
    const cleaned = cleanJpeg(input)!;
    expect(cleaned).toEqual(cleanJpeg(original));
  });

  it('changes nothing when run again', () => {
    const once = cleanJpeg(original)!;
    expect(cleanJpeg(once)).toEqual(once);
  });

  it('rejects images larger than the website sends', () => {
    expect(cleanJpeg(resized(MAX_PHOTO_EDGE, MAX_PHOTO_EDGE))).not.toBeNull();
    expect(cleanJpeg(resized(MAX_PHOTO_EDGE + 1, 10))).toBeNull();
    expect(cleanJpeg(resized(10, MAX_PHOTO_EDGE + 1))).toBeNull();
    expect(cleanJpeg(resized(0, 10))).toBeNull();
  });

  it('rejects files that are not JPEGs', () => {
    for (const text of ['', 'hi', '<svg onload="alert(1)">', '\x89PNG\r\n'])
      expect(cleanJpeg(Buffer.from(text))).toBeNull();
    expect(cleanJpeg(Uint8Array.of(0xff, 0xd8, 0xff, 0xd9))).toBeNull();
  });

  it('rejects a photo cut off at any point', () => {
    for (let length = 0; length < original.length; length += 1)
      expect(cleanJpeg(original.subarray(0, length))).toBeNull();
  });
});
