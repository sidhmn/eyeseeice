import type { NewReport } from './reports';
import { server } from './server';

/** An error whose message is safe to show to the user. */
export class SubmitError extends Error {}

/** Does nothing when no server is configured. */
export async function sendReport(report: NewReport): Promise<void> {
  if (!server) return;

  const body = new FormData();
  body.set('location', report.location);
  body.set('description', report.description);
  if (report.photo) body.set('photo', report.photo.blob, 'photo.jpg');

  if (report.pin) {
    body.set('latitude', String(report.pin.latitude));
    body.set('longitude', String(report.pin.longitude));
  }

  let response: Response;
  try {
    response = await fetch(`${server.url}/functions/v1/submit-report`, {
      method: 'POST',
      headers: { apikey: server.key },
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
