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
  const insert = (location: string, description: string) =>
    server(`insert into public.reports (location, description)
      values ('${location}', '${description}')
      returning status, extract(epoch from expires_at - created_at)::int as lifetime`);

  it('adds reports as pending with a six-hour lifetime', async () => {
    expect((await insert('Example Plaza', 'Two vans')).rows).toEqual([
      { status: 'pending', lifetime: 6 * 60 * 60 },
    ]);
  });

  it('is held to the same limits as the form', async () => {
    const location = 'a'.repeat(LIMITS.location);
    const description = 'b'.repeat(LIMITS.description);
    await expect(insert(location, description)).resolves.toBeDefined();
    await expect(insert(`${location}a`, description)).rejects.toThrow(/check constraint/);
    await expect(insert(location, `${description}b`)).rejects.toThrow(/check constraint/);
    await expect(insert(' \n ', description)).rejects.toThrow(/check constraint/);
    await expect(insert(location, '')).rejects.toThrow(/check constraint/);
  });
});
