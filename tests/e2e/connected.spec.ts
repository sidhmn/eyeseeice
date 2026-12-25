import { expect, type Page, test } from '@playwright/test';

// Uses the build that has a server configured. The server itself is faked here;
// tests/stack covers the real one.
test.use({ baseURL: 'http://localhost:4174' });

const endpoint = 'http://supabase.test/functions/v1/submit-report';

async function submit(page: Page) {
  await page.goto('/report');
  await page.getByLabel('Location', { exact: true }).fill('Test Square');
  await page.getByLabel('What did you see?').fill('A test description');
  await page.getByLabel('Photo (optional)').setInputFiles('tests/e2e/fixtures/gps.jpg');
  await expect(page.getByAltText('Your selected photo')).toBeVisible();
  await page.getByRole('button', { name: 'Submit report' }).click();
}

test('sends the report with its cleaned photo, then shows it as pending', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let body = '';
  await page.route(endpoint, async (route) => {
    expect(route.request().headers().apikey).toBe('test-key');
    body = route.request().postDataBuffer()?.toString('latin1') ?? '';
    await held;
    await route.fulfill({ status: 201, json: { status: 'pending' } });
  });

  await submit(page);
  await expect(page.getByRole('button', { name: 'Sending…' })).toBeDisabled();
  release();

  await expect(page.getByRole('region', { name: 'Your reports' })).toContainText('Sent for review');
  expect(body).toContain('Test Square');
  expect(body).toContain('photo.jpg');
  expect(body).not.toContain('Exif');
});

test('explains a refused report and keeps what was typed', async ({ page }) => {
  await page.route(endpoint, (route) =>
    route.fulfill({ status: 429, json: { error: 'Too many.' } }),
  );
  await submit(page);
  await expect(page.getByRole('alert')).toContainText('Too many reports have been sent recently');
  await expect(page.getByLabel('Location', { exact: true })).toHaveValue('Test Square');
  await expect(page.getByAltText('Your selected photo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit report' })).toBeEnabled();
});

test('explains a lost connection', async ({ page }) => {
  await page.route(endpoint, (route) => route.abort());
  await submit(page);
  await expect(page.getByRole('alert')).toContainText('couldn’t reach the server');
});

test('stays on the page the visitor moved to while sending', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(endpoint, async (route) => {
    await held;
    await route.fulfill({ status: 201, json: { status: 'pending' } });
  });
  await submit(page);
  await page.getByRole('link', { name: 'Red cards' }).click();
  // Wait for the page change to finish before the server answers.
  await expect(page.getByRole('heading', { level: 1, name: 'Red cards' })).toBeVisible();
  const answered = page.waitForResponse(endpoint);
  release();
  await answered;
  await expect(page.getByRole('heading', { level: 1, name: 'Red cards' })).toBeVisible();
  await page.getByRole('link', { name: 'Activity' }).click();
  await expect(page.getByRole('region', { name: 'Your reports' })).toContainText('Test Square');
});

test('says that reports are sent to a server', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Reports are sent to our server')).toBeVisible();
});
