// Deletes expired reports and their photos. Run it on a schedule (see the README).
// It needs no password: it takes no input and only removes what has already expired.
import { admin, PHOTO_BUCKET } from '../_shared/admin.ts';

const BATCH = 100;

async function purge() {
  const now = new Date().toISOString();
  for (;;) {
    const { data, error } = await admin
      .from('reports')
      .select('id, photo_path')
      .lte('expires_at', now)
      .limit(BATCH);
    if (error) throw error;
    if (data.length === 0) break;

    // Photos go first. If that fails, the reports remain and the next run tries again.
    const photos = data.flatMap((report) => report.photo_path ?? []);
    if (photos.length > 0) {
      const removed = await admin.storage.from(PHOTO_BUCKET).remove(photos);
      if (removed.error) throw removed.error;
    }
    const deleted = await admin
      .from('reports')
      .delete()
      .in('id', data.map((report) => report.id));
    if (deleted.error) throw deleted.error;
  }

  const { error } = await admin.rpc('clear_old_submissions');
  if (error) throw error;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  try {
    await purge();
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error('Purge failed:', error);
    return new Response(null, { status: 500 });
  }
});
