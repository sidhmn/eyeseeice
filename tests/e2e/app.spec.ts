import { readFileSync } from 'node:fs';
import { expect, type Page, test, TILE_HOST } from './fixtures';

const gpsPhoto = 'tests/e2e/fixtures/gps.jpg';

async function fillReport(page: Page, location: string, description: string) {
  await page.getByLabel('Location', { exact: true }).fill(location);
  await page.getByLabel('What did you see?').fill(description);
}

for (const path of ['/', '/report', '/activity', '/red-cards', '/moderate']) {
  test(`${path} loads cleanly, contacts nobody unexpected and fits the screen`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
    page.on('request', (r) => {
      // Only the activity page opens the map by itself.
      if (path === '/activity' && r.url().startsWith(TILE_HOST)) return;
      if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:'))
        problems.push(`third party: ${r.url()}`);
    });

    await page.goto(path, { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Every sighting here is fictional')).toBeInViewport();
    const brokenImages = await page
      .locator('img')
      .evaluateAll((all) => all.filter((img) => !(img as HTMLImageElement).naturalWidth).length);
    expect(brokenImages).toBe(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    expect(problems).toEqual([]);
  });
}

test('navigation reaches every page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Try the demo' }).click();
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [link, heading] of [
    ['Activity', 'Activity'],
    ['Red cards', 'Red cards'],
    ['Report', 'Report a sighting'],
  ] as const) {
    await nav.getByRole('link', { name: link }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});

test('the tab marker follows the current page', async ({ page }) => {
  await page.goto('/red-cards');
  const marker = page.locator('.tab-marker');
  for (const name of ['Report', 'Activity', 'Red cards']) {
    const tab = page.getByRole('navigation').getByRole('link', { name });
    await tab.click();
    const target = (await tab.boundingBox())!.x;
    await expect.poll(async () => Math.abs((await marker.boundingBox())!.x - target)).toBeLessThan(2);
  }
});

test('a new page opens at the top', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  await page.goto('/report');
  await page.evaluate(() => window.scrollTo(0, 300));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Activity' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Activity' })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('unknown addresses show a not-found page', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('an empty report is blocked and focus moves to the first problem', async ({ page }) => {
  await page.goto('/report');
  await page.getByRole('button', { name: 'Submit report' }).click();
  await expect(page.getByText('Enter a location.')).toBeVisible();
  await expect(page.getByText('Describe what you saw.')).toBeVisible();
  await expect(page.getByLabel('Location', { exact: true })).toBeFocused();
});

test('a report appears as pending', async ({ page }) => {
  await page.goto('/report');
  await fillReport(page, 'Test Square', 'A test description');
  await page.getByRole('button', { name: 'Submit report' }).click();
  const own = page.getByRole('region', { name: 'Your reports' });
  await expect(own.getByRole('listitem')).toContainText([
    /Test Square.*A test description.*Sent for review/,
  ]);
});

test('HTML in a report is shown as text, not run', async ({ page }) => {
  const attack = '<img src=x onerror="window.hacked=true">';
  await page.goto('/report');
  await fillReport(page, attack, attack);
  await page.getByRole('button', { name: 'Submit report' }).click();
  const own = page.getByRole('region', { name: 'Your reports' });
  await expect(own.getByRole('heading', { name: attack })).toBeVisible();
  await expect(own.locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});

test.describe('photo contents', () => {
  // The security policy stops the page from fetching its own image, which this test has to do.
  test.use({ bypassCSP: true });

  test('photo metadata is removed', async ({ page }) => {
    expect(readFileSync(gpsPhoto).includes('SecretCam')).toBe(true);

    await page.goto('/report');
    await page.getByLabel('Photo (optional)').setInputFiles(gpsPhoto);
    await expect(page.getByAltText('Your selected photo')).toBeVisible();
    await fillReport(page, 'Photo Square', 'With a photo');
    await page.getByRole('button', { name: 'Submit report' }).click();

    const image = page.getByAltText('Submitted for Photo Square');
    await expect(image).toBeVisible();
    const bytes = await image.evaluate(async (img) => {
      const response = await fetch((img as HTMLImageElement).src);
      return [...new Uint8Array(await response.arrayBuffer())];
    });
    const output = Buffer.from(bytes);
    expect(output.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8])); // Still a JPEG.
    expect(output.includes('Exif')).toBe(false);
    expect(output.includes('SecretCam')).toBe(false);
  });
});

test('a photo can be removed and chosen again', async ({ page }) => {
  await page.goto('/report');
  const input = page.getByLabel('Photo (optional)');
  const preview = page.getByAltText('Your selected photo');
  await input.setInputFiles(gpsPhoto);
  await expect(preview).toBeVisible();
  await page.getByRole('button', { name: 'Remove photo' }).click();
  await expect(preview).toHaveCount(0);
  await input.setInputFiles(gpsPhoto);
  await expect(preview).toBeVisible();
});

for (const [name, file, message] of [
  ['non-image', { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') }, 'Choose a JPG, PNG or WebP photo.'],
  ['corrupt', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('hi') }, 'could not be read'],
  ['oversized', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) }, 'smaller than 10 MB'],
] as const) {
  test(`${name} file is rejected with a clear message`, async ({ page }) => {
    await page.goto('/report');
    await page.getByLabel('Photo (optional)').setInputFiles(file);
    await expect(page.getByText(message)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Submit report' })).toBeEnabled();
  });
}
