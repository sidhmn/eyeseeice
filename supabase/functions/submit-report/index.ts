import { admin, PHOTO_BUCKET, secretKey } from '../_shared/admin.ts';
import { handleSubmission, type SubmissionStore } from '../_shared/handleSubmission.ts';

const encoder = new TextEncoder();
const hashKey = crypto.subtle.importKey(
  'raw',
  encoder.encode(secretKey),
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign'],
);

/** Keyed, because a plain hash of an IP address is easy to reverse. */
async function hashSender(sender: string): Promise<string> {
  const hash = await crypto.subtle.sign('HMAC', await hashKey, encoder.encode(sender));
  // Supabase's runtime does not have Uint8Array.toHex() yet.
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const store: SubmissionStore = {
  async save(sender, report, hasPhoto, pin) {
    const { data, error } = await admin
      .rpc('submit_report', {
        sender_hash: await hashSender(sender),
        report_location: report.location,
        report_description: report.description,
        has_photo: hasPhoto,
        pin_latitude: pin?.latitude,
        pin_longitude: pin?.longitude,
      })
      .maybeSingle<{ id: string; photo_path: string | null }>();
    if (error) throw error;
    return data && { id: data.id, photoPath: data.photo_path };
  },
  async uploadPhoto(path, photo) {
    const { error } = await admin.storage
      .from(PHOTO_BUCKET)
      .upload(path, photo, { contentType: 'image/jpeg', cacheControl: '0' });
    if (error) throw error;
  },
  async remove(id) {
    const { error } = await admin.from('reports').delete().eq('id', id);
    if (error) throw error;
  },
};

Deno.serve((request) => handleSubmission(request, store));
