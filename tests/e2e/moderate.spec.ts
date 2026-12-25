import { expect, type Page, type Route, test } from '@playwright/test';

// Uses the build that has a server configured, with a small fake of the Supabase API.
test.use({ baseURL: 'http://localhost:4174' });

interface Row {
  id: string;
  location: string;
  description: string;
  status: string;
  created_at: string;
  expires_at: string;
  photo_path: string | null;
  latitude: number | null;
  longitude: number | null;
}

const minutes = (count: number) => new Date(Date.now() + count * 60_000).toISOString();
const row = (id: string, status: string, photo = false): Row => ({
  id,
  location: `Place ${id}`,
  description: `Details ${id}`,
  status,
  created_at: minutes(-10),
  expires_at: minutes(350),
  photo_path: photo ? `${id}.jpg` : null,
  latitude: photo ? 42.36 : null,
  longitude: photo ? -71.05 : null,
});

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function fakeServer(page: Page, options: { moderator?: boolean; photos?: boolean } = {}) {
  const { moderator = true, photos = true } = options;
  const state = {
    rows: [row('one', 'pending', true), row('two', 'pending'), row('three', 'approved')],
    failReviews: false,
  };
  const user = { id: 'user-1', aud: 'authenticated', email: 'mod@example.com' };

  const handlers: Record<string, (route: Route, url: URL) => Promise<void>> = {
    '/auth/v1/token': (route) =>
      route.request().postDataJSON().password === 'correct'
        ? route.fulfill({
            json: { access_token: 'token', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user },
          })
        : route.fulfill({
            status: 400,
            headers: {
              'access-control-allow-origin': '*',
              'access-control-expose-headers': 'x-supabase-api-version',
              'x-supabase-api-version': '2024-01-01',
            },
            json: { code: 'invalid_credentials', message: 'Invalid login credentials' },
          }),
    '/auth/v1/logout': (route) => route.fulfill({ status: 204 }),
    '/rest/v1/moderators': (route) => {
      expect(route.request().headers().authorization).toBe('Bearer token');
      return route.fulfill({ json: moderator ? [{ user_id: user.id }] : [] });
    },
    '/rest/v1/reports': (route, url) => {
      const status = url.searchParams.get('status')?.replace('eq.', '');
      if (route.request().method() === 'GET')
        return route.fulfill({ json: state.rows.filter((r) => r.status === status) });
      if (state.failReviews) return route.fulfill({ status: 500, json: { message: 'x' } });
      const id = url.searchParams.get('id')?.replace('eq.', '');
      const match = state.rows.filter((r) => r.id === id && r.status === status);
      for (const found of match) found.status = route.request().postDataJSON().status;
      return route.fulfill({ json: match.map((r) => ({ id: r.id })) });
    },
    '/storage/v1/object/sign/report-photos': (route) =>
      route.fulfill({
        json: route.request().postDataJSON().paths.map((path: string) => ({
          path,
          error: null,
          signedURL: `/object/sign/report-photos/${path}?token=t`,
        })),
      }),
    '/storage/v1/object/sign/report-photos/one.jpg': (route) =>
      photos ? route.fulfill({ contentType: 'image/png', body: pixel }) : route.fulfill({ status: 404 }),
  };
  await page.route('http://supabase.test/**', (route) => {
    const url = new URL(route.request().url());
    const handler = handlers[url.pathname];
    if (!handler) throw new Error(`Unexpected request: ${url.pathname}`);
    return handler(route, url);
  });
  return state;
}

async function signIn(page: Page, password = 'correct') {
  await page.goto('/moderate');
  await page.getByLabel('Email').fill('mod@example.com');
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 3, name });

test('a wrong password is explained', async ({ page }) => {
  await fakeServer(page);
  await signIn(page, 'wrong');
  await expect(page.getByRole('alert')).toHaveText('That email or password is incorrect.');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

test('an account that is not a moderator sees no reports', async ({ page }) => {
  await fakeServer(page, { moderator: false });
  await signIn(page);
  await expect(page.getByText('This account isn’t a moderator')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
});

test('a moderator approves, rejects and takes down reports', async ({ page }) => {
  const state = await fakeServer(page);
  await signIn(page);
  await expect(page.getByAltText('Submitted for Place one')).toBeVisible();

  await page.getByRole('button', { name: 'Approve Place one' }).click();
  await expect(page.getByText('Published: Place one')).toBeVisible();
  await expect(heading(page, 'Place one')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Pending' })).toBeFocused();

  await page.getByRole('button', { name: 'Reject Place two' }).click();
  await expect(page.getByText('Rejected: Place two')).toBeVisible();
  await expect(page.getByText('Nothing to review.')).toBeVisible();

  await page.getByRole('button', { name: 'Published' }).click();
  await expect(heading(page, 'Place one')).toBeVisible();
  await page.getByRole('button', { name: 'Take down Place three' }).click();
  await expect(page.getByText('Rejected: Place three')).toBeVisible();

  expect(state.rows.map((r) => r.status)).toEqual(['approved', 'rejected', 'rejected']);
});

test('a report someone else already reviewed is not overwritten', async ({ page }) => {
  const state = await fakeServer(page);
  await signIn(page);
  await expect(heading(page, 'Place two')).toBeVisible();
  state.rows[1]!.status = 'rejected';
  await page.getByRole('button', { name: 'Approve Place two' }).click();
  await expect(page.getByText('Already changed by someone else: Place two')).toBeVisible();
  expect(state.rows[1]!.status).toBe('rejected');
});

test('a decision that fails to save stays in the list', async ({ page }) => {
  const state = await fakeServer(page);
  await signIn(page);
  await expect(heading(page, 'Place two')).toBeVisible();
  state.failReviews = true;
  await page.getByRole('button', { name: 'Approve Place two' }).click();
  await expect(page.getByText('That decision wasn’t saved')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve Place two' })).toBeEnabled();
});

test('a moderator can check where the pin is', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: pixel }),
  );
  await fakeServer(page);
  await signIn(page);
  await page.getByRole('button', { name: 'Check the map pin' }).click();
  await expect(page.getByRole('region', { name: 'Map' }).getByTitle('Place one')).toBeVisible();
});

test('a report cannot be approved until its photo loads', async ({ page }) => {
  await fakeServer(page, { photos: false });
  await signIn(page);
  await expect(page.getByText('This report’s photo didn’t load')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve Place one' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reject Place one' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Approve Place two' })).toBeEnabled();
});

test('refreshing the page keeps the moderator signed in, and signing out ends it', async ({ page }) => {
  await fakeServer(page);
  await signIn(page);
  await expect(heading(page, 'Place one')).toBeVisible();
  await page.reload();
  await expect(heading(page, 'Place one')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Email')).toBeVisible();
});

test('visitors do not download the moderator tools', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
  await page.goto('/activity', { waitUntil: 'networkidle' });
  expect(scripts.filter((script) => script.includes('Moderate'))).toEqual([]);
  await page.goto('/moderate', { waitUntil: 'networkidle' });
  expect(scripts.filter((script) => script.includes('Moderate'))).not.toEqual([]);
});
