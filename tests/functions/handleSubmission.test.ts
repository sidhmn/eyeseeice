import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  handleSubmission,
  type SubmissionStore,
} from '../../supabase/functions/_shared/handleSubmission.ts';

const gpsPhoto = readFileSync('tests/e2e/fixtures/gps.jpg');
const valid = { location: ' Example Plaza ', description: 'Two vans' };

let store: { [K in keyof SubmissionStore]: ReturnType<typeof vi.fn<SubmissionStore[K]>> };

beforeEach(() => {
  store = {
    save: vi.fn<SubmissionStore['save']>(async (_sender, _report, hasPhoto) => ({
      id: 'id-1',
      photoPath: hasPhoto ? 'id-1.jpg' : null,
    })),
    uploadPhoto: vi.fn<SubmissionStore['uploadPhoto']>(async () => {}),
    remove: vi.fn<SubmissionStore['remove']>(async () => {}),
  };
});
afterEach(() => vi.restoreAllMocks());

async function send(fields: Record<string, string | Blob>, headers: HeadersInit = {}) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  const response = await handleSubmission(
    new Request('http://test/', { method: 'POST', body, headers }),
    store,
  );
  return { status: response.status, body: await response.json(), headers: response.headers };
}

describe('handleSubmission', () => {
  it('saves trimmed text and does not reveal the report id', async () => {
    const result = await send(valid, { 'cf-connecting-ip': '192.0.2.1' });
    expect(result).toMatchObject({ status: 201, body: { status: 'pending' } });
    expect(store.save).toHaveBeenCalledWith(
      '192.0.2.1',
      { location: 'Example Plaza', description: 'Two vans' },
      false,
      null,
    );
    expect(store.uploadPhoto).not.toHaveBeenCalled();
  });

  it('ignores a sender address that could be faked', async () => {
    await send(valid, { 'x-forwarded-for': '192.0.2.1' });
    expect(store.save.mock.calls[0]?.[0]).toBe('unknown');
  });

  it('cleans the photo before storing it', async () => {
    const result = await send({ ...valid, photo: new Blob([gpsPhoto]) });
    expect(result.status).toBe(201);
    const [path, photo] = store.uploadPhoto.mock.calls[0]!;
    expect(path).toBe('id-1.jpg');
    expect(Buffer.from(photo).includes('Exif')).toBe(false);
  });

  it('rounds the map pin', async () => {
    await send({ ...valid, latitude: '42.35549', longitude: '-71.06051' });
    expect(store.save.mock.calls[0]?.[3]).toEqual({ latitude: 42.355, longitude: -71.061 });
  });

  it.each([
    [{ latitude: '42' }],
    [{ longitude: '42' }],
    [{ latitude: '', longitude: '' }],
    [{ latitude: 'x', longitude: '1' }],
    [{ latitude: '90.1', longitude: '1' }],
    [{ latitude: '1', longitude: 'Infinity' }],
  ])('rejects the bad pin %j', async (pin) => {
    const result = await send({ ...valid, ...(pin as Record<string, string>) });
    expect(result).toMatchObject({ status: 400, body: { error: 'That map pin could not be read.' } });
    expect(store.save).not.toHaveBeenCalled();
  });

  it.each([
    ['no location', { description: 'x' }, 400, 'The location is missing.'],
    ['blank text', { location: ' \0 ', description: 'x' }, 400, 'The location is missing.'],
    ['long text', { location: 'x', description: 'x'.repeat(501) }, 400, 'The description is too long.'],
    ['a file as text', { location: new Blob(['x']), description: 'x' }, 400, 'The location is missing.'],
    ['a fake photo', { ...valid, photo: new Blob(['hi']) }, 400, 'could not be read'],
    ['text as a photo', { ...valid, photo: 'hi' }, 400, 'could not be read'],
    ['a big photo', { ...valid, photo: new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]) }, 413, 'too large'],
    ['a huge body', { ...valid, photo: new Blob([new Uint8Array(6 * 1024 * 1024)]) }, 413, 'too large'],
  ])('rejects %s without saving anything', async (_name, fields, status, message) => {
    const result = await send(fields as Record<string, string | Blob>);
    expect(result.status).toBe(status);
    expect(result.body.error).toContain(message);
    expect(store.save).not.toHaveBeenCalled();
  });

  it('rejects a body that is not a form', async () => {
    const request = new Request('http://test/', { method: 'POST', body: '{}' });
    expect((await handleSubmission(request, store)).status).toBe(400);
  });

  it('explains when a limit is reached', async () => {
    store.save.mockResolvedValue(null);
    const result = await send(valid);
    expect(result.status).toBe(429);
    expect(result.body.error).toContain('Try again in an hour');
  });

  it('removes the report if its photo cannot be stored, and hides the reason', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    store.uploadPhoto.mockRejectedValue(new Error('internal detail'));
    const result = await send({ ...valid, photo: new Blob([gpsPhoto]) });
    expect(result.status).toBe(500);
    expect(result.body.error).not.toContain('internal detail');
    expect(store.remove).toHaveBeenCalledWith('id-1');
  });

  it('answers browser preflight checks and refuses other methods', async () => {
    const run = (method: string) => handleSubmission(new Request('http://test/', { method }), store);
    const preflight = await run('OPTIONS');
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-headers')).toContain('apikey');
    expect((await run('GET')).status).toBe(405);
  });
});
