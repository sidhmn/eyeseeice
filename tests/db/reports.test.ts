import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LIMITS } from '../../src/lib/reports';

const MODERATOR = '00000000-0000-4000-8000-000000000001';
const OUTSIDER = '00000000-0000-4000-8000-000000000002';
const MIGRATIONS = 'supabase/migrations';
const DENIED = /permission denied/;

type Role = 'anon' | 'authenticated' | 'service_role';
type Row = Record<string, unknown>;

let db: PGlite;

/** Runs one statement the way the Supabase API would for this role and user. */
function as(role: Role, sql: string, userId = '') {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    await tx.exec(`set local role ${role}`);
    return tx.query<Row>(sql);
  });
}
const visitor = (sql: string) => as('anon', sql);
const moderator = (sql: string) => as('authenticated', sql, MODERATOR);
const outsider = (sql: string) => as('authenticated', sql, OUTSIDER);
const server = (sql: string) => as('service_role', sql);

const locations = async (result: Promise<{ rows: Row[] }>) =>
  (await result).rows.map((row) => row.location);

const LIST = 'select location from public.reports order by location';

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync('tests/db/supabase-stub.sql', 'utf8'));
  for (const file of readdirSync(MIGRATIONS).sort())
    await db.exec(readFileSync(`${MIGRATIONS}/${file}`, 'utf8'));
  await db.exec(`
    insert into auth.users values ('${MODERATOR}'), ('${OUTSIDER}');
    insert into public.moderators values ('${MODERATOR}');
  `);
}, 30_000);

afterAll(() => db.close());

beforeEach(async () => {
  await db.exec(`
    delete from public.reports;
    insert into public.reports (location, description, status, created_at, expires_at) values
      ('approved', 'x', 'approved', now(), now() + interval '1 hour'),
      ('expired', 'x', 'approved', now() - interval '7 hours', now() - interval '1 hour'),
      ('pending', 'x', 'pending', now(), now() + interval '1 hour'),
      ('rejected', 'x', 'rejected', now(), now() + interval '1 hour');
  `);
});

describe.each([
  ['a visitor', visitor],
  ['a signed-in user who is not a moderator', outsider],
])('%s', (_name, run) => {
  it('sees only approved, current reports', async () => {
    expect(await locations(run(LIST))).toEqual(['approved']);
  });

  it('cannot see who reviewed a report', async () => {
    await expect(run('select reviewed_by from public.reports')).rejects.toThrow(DENIED);
    await expect(run('select reviewed_at from public.reports')).rejects.toThrow(DENIED);
  });

  it('cannot add or delete reports', async () => {
    await expect(
      run("insert into public.reports (location, description) values ('a', 'b')"),
    ).rejects.toThrow(DENIED);
    await expect(run('delete from public.reports')).rejects.toThrow(DENIED);
    await expect(run('truncate public.reports')).rejects.toThrow(DENIED);
  });

  it('cannot call the server-only functions', async () => {
    await expect(run("select public.submit_report('a', 'b', 'c', false)")).rejects.toThrow(DENIED);
    await expect(run('select public.clear_old_submissions()')).rejects.toThrow(DENIED);
  });

  it('cannot make themselves a moderator', async () => {
    await expect(
      run(`insert into public.moderators values ('${OUTSIDER}')`),
    ).rejects.toThrow(DENIED);
  });
});

it('blocks visitors from changing a report', async () => {
  await expect(visitor("update public.reports set status = 'rejected'")).rejects.toThrow(DENIED);
});

it('ignores status changes from signed-in users who are not moderators', async () => {
  const result = await outsider("update public.reports set status = 'rejected'");
  expect(result.affectedRows).toBe(0);
});

it('hides the moderator list', async () => {
  const list = 'select user_id from public.moderators';
  await expect(visitor(list)).rejects.toThrow(DENIED);
  expect((await outsider(list)).rows).toEqual([]);
  expect((await moderator(list)).rows).toEqual([{ user_id: MODERATOR }]);
});

describe('a moderator', () => {
  it('sees every report', async () => {
    expect(await locations(moderator(LIST))).toEqual([
      'approved',
      'expired',
      'pending',
      'rejected',
    ]);
  });

  it('publishes a report by approving it, and is recorded as the reviewer', async () => {
    await moderator("update public.reports set status = 'approved' where location = 'pending'");
    expect(await locations(visitor(LIST))).toEqual(['approved', 'pending']);
    const { rows } = await server(
      "select reviewed_by, reviewed_at is not null as dated from public.reports where location = 'pending'",
    );
    expect(rows).toEqual([{ reviewed_by: MODERATOR, dated: true }]);
  });

  it('can take down an approved report', async () => {
    await moderator("update public.reports set status = 'rejected' where location = 'approved'");
    expect(await locations(visitor(LIST))).toEqual([]);
  });

  it('cannot return a report to pending', async () => {
    await expect(
      moderator("update public.reports set status = 'pending' where location = 'approved'"),
    ).rejects.toThrow(/row-level security/);
  });

  it.each(["location = 'x'", "description = 'x'", 'expires_at = now()', 'reviewed_by = null'])(
    'cannot set %s',
    async (change) => {
      await expect(moderator(`update public.reports set ${change}`)).rejects.toThrow(DENIED);
    },
  );

  it('cannot add or delete reports', async () => {
    await expect(
      moderator("insert into public.reports (location, description) values ('a', 'b')"),
    ).rejects.toThrow(DENIED);
    await expect(moderator('delete from public.reports')).rejects.toThrow(DENIED);
  });
});

describe('the server', () => {
  const submit = (location: string, description = 'x', { sender = 'a', photo = false } = {}) =>
    server(`select * from public.submit_report('${sender}', '${location}', '${description}', ${photo})`);

  beforeEach(() => db.exec('delete from private.submissions'));

  it('adds reports as pending with a six-hour lifetime', async () => {
    expect((await submit('Example Plaza', 'Two vans')).rows).toEqual([
      { id: expect.any(String), photo_path: null },
    ]);
    const { rows } = await server(
      `select status, extract(epoch from expires_at - created_at)::int as lifetime
       from public.reports where location = 'Example Plaza'`,
    );
    expect(rows).toEqual([{ status: 'pending', lifetime: 6 * 60 * 60 }]);
  });

  it('cannot skip the limits by adding a report directly', async () => {
    await expect(
      server("insert into public.reports (location, description) values ('a', 'b')"),
    ).rejects.toThrow(DENIED);
  });

  it('allows five reports an hour from each sender', async () => {
    for (let count = 0; count < 5; count += 1) expect((await submit('x')).rows).toHaveLength(1);
    expect((await submit('x')).rows).toEqual([]);
    expect((await submit('x', 'x', { sender: 'b' })).rows).toHaveLength(1);

    await db.exec("update private.submissions set created_at = now() - interval '1 hour'");
    expect((await submit('x')).rows).toHaveLength(1);
    // Old senders are forgotten, not just ignored.
    const { rows } = await db.query('select count(*)::int as count from private.submissions');
    expect(rows).toEqual([{ count: 1 }]);
  });

  it('allows one hundred reports an hour in total', async () => {
    await db.exec(`insert into private.submissions (sender_hash)
      select 'sender-' || n from generate_series(1, 99) n`);
    expect((await submit('x', 'x', { sender: 'last' })).rows).toHaveLength(1);
    expect((await submit('x', 'x', { sender: 'over' })).rows).toEqual([]);
  });

  it('shows a photo to exactly the people who can see its report', async () => {
    const { rows } = await submit('with photo', 'x', { photo: true });
    const { id, photo_path: path } = rows[0]!;
    expect(path).toBe(`${id}.jpg`);
    await db.exec(`insert into storage.objects values ('report-photos', '${path}')`);
    const photos = 'select name from storage.objects';

    for (const run of [visitor, outsider]) expect((await run(photos)).rows).toEqual([]);
    expect((await moderator(photos)).rows).toEqual([{ name: path }]);

    await moderator(`update public.reports set status = 'approved' where id = '${id}'`);
    for (const run of [visitor, outsider])
      expect((await run(photos)).rows).toEqual([{ name: path }]);

    await db.exec(`update public.reports set created_at = now() - interval '7 hours',
      expires_at = now() - interval '1 hour' where id = '${id}'`);
    for (const run of [visitor, outsider]) expect((await run(photos)).rows).toEqual([]);
  });

  it('stores pins to about 100 meters, and only whole, real ones', async () => {
    const pinned = (latitude: string, longitude: string) =>
      server(`select * from public.submit_report('p', 'pinned', 'x', false, ${latitude}, ${longitude})`);
    await pinned('42.35549', '-71.06051');
    const { rows } = await moderator(
      "select latitude::float, longitude::float from public.reports where location = 'pinned'",
    );
    expect(rows).toEqual([{ latitude: 42.355, longitude: -71.061 }]);
    await expect(pinned('42', 'null')).rejects.toThrow(/reports_pin_is_complete/);
    await expect(pinned('91', '0')).rejects.toThrow(/check constraint/);
    await expect(pinned('0', '181')).rejects.toThrow(/check constraint/);
  });

  it('is held to the same limits as the form', async () => {
    const location = 'a'.repeat(LIMITS.location);
    const description = 'b'.repeat(LIMITS.description);
    await expect(submit(location, description)).resolves.toBeDefined();
    await expect(submit(`${location}a`, description)).rejects.toThrow(/check constraint/);
    await expect(submit(location, `${description}b`)).rejects.toThrow(/check constraint/);
    await expect(submit(' \n ', description)).rejects.toThrow(/check constraint/);
    await expect(submit(location, '')).rejects.toThrow(/check constraint/);
  });
});
