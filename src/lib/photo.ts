import { MAX_PHOTO_EDGE } from '../../supabase/functions/_shared/jpeg.ts';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;

export interface CleanPhoto {
  blob: Blob;
  /** Object URL for display. The owner must revoke it when discarding the photo. */
  url: string;
}

export type PhotoProblem = 'type' | 'size' | 'unreadable';

export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(problem);
  }
}

/**
 * Redraws the image and keeps only its pixels. This drops all metadata, including GPS location.
 */
export async function cleanPhoto(file: File): Promise<CleanPhoto> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new PhotoError('type');
  if (file.size > MAX_BYTES) throw new PhotoError('size');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('unreadable');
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
  if (!blob) throw new PhotoError('unreadable');
  return { blob, url: URL.createObjectURL(blob) };
}
