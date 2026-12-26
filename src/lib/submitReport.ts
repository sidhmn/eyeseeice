import type { NewReport } from './reports';
import { server } from './server';

export type SubmitProblem = 'limit' | 'invalid' | 'connection' | 'failed';

export class SubmitError extends Error {
  constructor(readonly problem: SubmitProblem) {
    super(problem);
  }
}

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
    throw new SubmitError('connection');
  }
  if (response.ok) return;

  if (response.status === 429) throw new SubmitError('limit');
  throw new SubmitError(response.status < 500 ? 'invalid' : 'failed');
}
