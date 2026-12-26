import { cleanJpeg } from './jpeg.ts';
import { type Pin, type ReportText, roundPin, validateReport } from './reportRules.ts';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_BODY_BYTES = MAX_PHOTO_BYTES + 64 * 1024;

const CORS = {
  // Safe for any site: the request carries no cookies and the response holds no private data.
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export interface SubmissionStore {
  /** Saves a pending report. Returns null when the sender has reached a limit. */
  save(
    sender: string,
    report: ReportText,
    hasPhoto: boolean,
    pin: Pin | null,
  ): Promise<{ id: string; photoPath: string | null } | null>;
  uploadPhoto(path: string, photo: Uint8Array<ArrayBuffer>): Promise<void>;
  remove(id: string): Promise<void>;
}

/** An error whose message is safe to send. The website shows its own translated text instead. */
class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function handleSubmission(
  request: Request,
  store: SubmissionStore,
): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  try {
    if (request.method !== 'POST') throw new RequestError(405, 'Use POST to send a report.');
    await submit(request, store);
    return Response.json({ status: 'pending' }, { status: 201, headers: CORS });
  } catch (error) {
    if (error instanceof RequestError)
      return Response.json({ error: error.message }, { status: error.status, headers: CORS });
    console.error('Submission failed:', error);
    return Response.json(
      { error: 'Your report could not be saved. Try again.' },
      { status: 500, headers: CORS },
    );
  }
}

async function submit(request: Request, store: SubmissionStore) {
  const form = await readForm(request);
  const report = { location: readText(form, 'location'), description: readText(form, 'description') };
  const [invalid] = Object.entries(validateReport(report));
  if (invalid) throw new RequestError(400, `The ${invalid[0]} is ${invalid[1].replace('-', ' ')}.`);
  const pin = readPin(form);
  const photo = await readPhoto(form);

  const saved = await store.save(senderOf(request), report, photo !== null, pin);
  if (!saved)
    throw new RequestError(429, 'Too many reports have been sent recently. Try again in an hour.');

  if (photo && saved.photoPath) {
    try {
      await store.uploadPhoto(saved.photoPath, photo);
    } catch (error) {
      await store.remove(saved.id);
      throw error;
    }
  }
}

/**
 * Cloudflare, in front of hosted Supabase, sets this header itself. X-Forwarded-For is not used
 * because senders can fake it. Without the header, everyone shares one limit.
 */
function senderOf(request: Request): string {
  return request.headers.get('cf-connecting-ip') ?? 'unknown';
}

async function readForm(request: Request): Promise<FormData> {
  const body = await readBody(request);
  try {
    return await new Response(body, {
      headers: { 'Content-Type': request.headers.get('content-type') ?? '' },
    }).formData();
  } catch {
    throw new RequestError(400, 'The report could not be read.');
  }
}

/** Stops reading at the limit, because Content-Length may be missing or wrong. */
async function readBody(request: Request): Promise<Blob> {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) throw new RequestError(413, 'That photo is too large.');
      chunks.push(chunk);
    }
  }
  return new Blob(chunks);
}

function readText(form: FormData, name: string): string {
  const value = form.get(name);
  // Postgres cannot store null characters.
  return typeof value === 'string' ? value.replaceAll('\0', '').trim() : '';
}

function readPin(form: FormData): Pin | null {
  if (!form.has('latitude') && !form.has('longitude')) return null;
  const read = (name: string, limit: number) => {
    const text = readText(form, name);
    const degrees = Number(text);
    // Written this way round so that NaN is refused too.
    if (text === '' || !(Math.abs(degrees) <= limit))
      throw new RequestError(400, 'That map pin could not be read.');
    return degrees;
  };
  return roundPin({ latitude: read('latitude', 90), longitude: read('longitude', 180) });
}

async function readPhoto(form: FormData): Promise<Uint8Array<ArrayBuffer> | null> {
  const file = form.get('photo');
  if (file === null) return null;
  if (typeof file === 'string') throw new RequestError(400, 'That photo could not be read.');
  if (file.size > MAX_PHOTO_BYTES) throw new RequestError(413, 'That photo is too large.');
  const cleaned = cleanJpeg(new Uint8Array(await file.arrayBuffer()));
  if (!cleaned) throw new RequestError(400, 'That photo could not be read.');
  return cleaned;
}
