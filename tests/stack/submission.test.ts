import { execFileSync } from 'node:child_process';
import { randomInt, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';

const DATABASE = 'supabase_db_eyeseeice';
const gpsPhoto = new Blob([readFileSync('tests/e2e/fixtures/gps.jpg')], { type: 'image/jpeg' });

let url: string;
let publishableKey: string;
let secretKey: string;

/** Runs SQL as the database owner. */
const sql = (statement: string) =>
  execFileSync('docker', ['exec', DATABASE, 'psql', '-U', 'postgres', '-qtAc', statement], {
    encoding: 'utf8',
  }).trim();

const api = (path: string, init: RequestInit = {}, token?: string) =>
  fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: publishableKey,
      ...(token && { authorization: `Bearer ${token}` }),
      ...init.headers,
    },
  });

/** Each test uses its own sender address, so earlier runs don't use up its limit. */
const newSender = () => `198.18.${randomInt(256)}.${randomInt(256)}-${randomUUID()}`;

function submit(location: string, { photo = false, sender = newSender() } = {}) {
  const body = new FormData();
  body.set('location', location);
  body.set('description', 'From the stack test');
  body.set('latitude', '42.35549');
  body.set('longitude', '-71.06051');
  if (photo) body.set('photo', gpsPhoto, 'photo.jpg');
  return api('/functions/v1/submit-report', {
    method: 'POST',
    body,
    headers: { 'cf-connecting-ip': sender },
  });
}

const purge = () => api('/functions/v1/purge-reports', { method: 'POST' });

async function signInModerator() {
  const email = `${randomUUID()}@example.com`;
  const password = randomUUID();
  const headers = { 'content-type': 'application/json' };
  const created = await fetch(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { ...headers, apikey: secretKey, authorization: `Bearer ${secretKey}` },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const { id } = await created.json();
  sql(`insert into public.moderators values ('${id}')`);
  const session = await api('/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  });
  return (await session.json()).access_token as string;
}

beforeAll(() => {
  const status = JSON.parse(
    execFileSync('npx', ['supabase@3', 'status', '-o', 'json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }),
  );
  url = status.API_URL;
  publishableKey = status.PUBLISHABLE_KEY;
  secretKey = status.SERVICE_ROLE_KEY;
});

it('takes a report from submission to publication to deletion', async () => {
  const location = `Test ${randomUUID()}`;
  const filter = `location=eq.${encodeURIComponent(location)}`;
  const list = async (token?: string) =>
    (await api(`/rest/v1/reports?select=id,status,photo_path,latitude,longitude&${filter}`, {}, token)).json();

  expect((await submit(location, { photo: true })).status).toBe(201);
  expect(await list()).toEqual([]);

  const moderator = await signInModerator();
  const [report] = await list(moderator);
  expect(report).toMatchObject({
    status: 'pending',
    photo_path: `${report.id}.jpg`,
    latitude: 42.355,
    longitude: -71.061,
  });

  const photoPath = `/storage/v1/object/authenticated/report-photos/${report.photo_path}`;
  expect((await api(photoPath)).ok).toBe(false);
  const photo = Buffer.from(await (await api(photoPath, {}, moderator)).arrayBuffer());
  expect(photo.subarray(0, 2)).toEqual(Buffer.of(0xff, 0xd8));
  expect(photo.includes('Exif')).toBe(false);

  const approved = await api(
    `/rest/v1/reports?${filter}`,
    {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    },
    moderator,
  );
  expect(approved.status).toBe(204);
  expect(await list()).toHaveLength(1);
  expect((await api(photoPath)).ok).toBe(true);

  expect((await purge()).status).toBe(204);
  expect(await list()).toHaveLength(1);

  sql(`update public.reports set created_at = now() - interval '7 hours',
    expires_at = now() - interval '1 hour' where id = '${report.id}'`);
  expect(await list()).toEqual([]);
  expect((await purge()).status).toBe(204);
  expect(sql(`select count(*) from public.reports where id = '${report.id}'`)).toBe('0');
  expect(sql(`select count(*) from storage.objects where name = '${report.photo_path}'`)).toBe('0');
});

it('limits each sender and never stores the address', async () => {
  const sender = newSender();
  const statuses = [];
  for (let count = 0; count < 6; count += 1)
    statuses.push((await submit('Limit test', { sender })).status);
  expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  expect(sql(`select count(*) from private.submissions where sender_hash like '%${sender}%'`)).toBe('0');
  expect(sql("select count(*) from private.submissions where sender_hash !~ '^[0-9a-f]{64}$'")).toBe('0');
});

it('keeps visitors away from everything the server uses', async () => {
  const headers = { 'content-type': 'application/json' };
  const insert = await api('/rest/v1/reports', {
    method: 'POST',
    headers,
    body: JSON.stringify({ location: 'a', description: 'b' }),
  });
  const rpc = await api('/rest/v1/rpc/submit_report', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sender_hash: 'a',
      report_location: 'b',
      report_description: 'c',
      has_photo: false,
    }),
  });
  const upload = await api('/storage/v1/object/report-photos/evil.jpg', {
    method: 'POST',
    headers: { 'content-type': 'image/jpeg' },
    body: gpsPhoto,
  });
  for (const response of [insert, rpc, upload]) expect(response.ok).toBe(false);
  expect(sql("select count(*) from storage.objects where name = 'evil.jpg'")).toBe('0');
});
