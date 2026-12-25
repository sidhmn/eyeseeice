import { MAX_PHOTO_EDGE } from '../../supabase/functions/_shared/jpeg.ts';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;

export interface CleanPhoto {
  blob: Blob;
  /** Object URL for display. The owner must revoke it when discarding the photo. */
  url: string;
}

/** An error whose message is safe to show to the user. */
export class PhotoError extends Error {}

/**
 * Redraws the image and keeps only its pixels. This drops all metadata, including GPS location.
 */
export async function cleanPhoto(file: File): Promise<CleanPhoto> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new PhotoError('Choose a JPG, PNG or WebP photo.');
  if (file.size > MAX_BYTES) throw new PhotoError('Choose a photo smaller than 10 MB.');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('That photo could not be read. Try another one.');
  }

  const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (context) {
    // JPEG has no transparency, so give transparent images a white background.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();

  const blob = context
    ? await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    : null;
  if (!blob) throw new PhotoError('That photo could not be processed. Try another one.');
  return { blob, url: URL.createObjectURL(blob) };
}
