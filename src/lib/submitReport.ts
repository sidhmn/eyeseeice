import type { NewReport } from './reports';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (Boolean(url) !== Boolean(key))
  throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or neither.');

/** False when no server is configured. Reports then stay in the browser. */
export const isConnected = Boolean(url && key);

/** An error whose message is safe to show to the user. */
export class SubmitError extends Error {}

export async function sendReport(report: NewReport): Promise<void> {
  const body = new FormData();
  body.set('location', report.location);
  body.set('description', report.description);
  if (report.photo) body.set('photo', report.photo.blob, 'photo.jpg');

  let response: Response;
  try {
    response = await fetch(`${url}/functions/v1/submit-report`, {
      method: 'POST',
      headers: { apikey: key! },
      body,
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new SubmitError('We couldn’t reach the server. Check your connection and try again.');
  }
  if (response.ok) return;

  const result = await response.json().catch(() => null);
  throw new SubmitError(
    typeof result?.error === 'string' ? result.error : 'Your report could not be saved. Try again.',
  );
}
