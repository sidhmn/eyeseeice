import { expect, type Page, pixel, test, TILE_HOST } from './fixtures';

const map = (page: Page) => page.getByRole('region', { name: 'Map' });

/** Lists the map images the page asks for. */
function watchTiles(page: Page) {
  const tiles: string[] = [];
  page.on('request', (r) => r.url().startsWith(TILE_HOST) && tiles.push(r.url()));
  return tiles;
}

test('the activity map is open from the start, with the sample pins', async ({ page }) => {
  const tiles = watchTiles(page);
  await page.goto('/activity');
  await expect(map(page).locator('.map-pin')).toHaveCount(3);
  await expect.poll(() => tiles.length).toBeGreaterThan(0);
  await expect(page.getByText('which can see your IP address')).toBeVisible();
  await expect(map(page).getByRole('link', { name: 'OpenStreetMap' })).toBeVisible();

  await map(page).getByTitle('Sample: Placeholder Park').press('Enter');
  await expect(map(page).getByText('Sample: Placeholder Park')).toBeVisible();

  await page.getByRole('button', { name: 'Close map' }).click();
  await expect(map(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Open map' }).click();
  await expect(map(page).locator('.map-pin')).toHaveCount(3);
});

test('the report map loads only when opened', async ({ page }) => {
  const tiles = watchTiles(page);
  await page.goto('/report', { waitUntil: 'networkidle' });
  expect(tiles).toEqual([]);
  await page.getByRole('button', { name: 'Choose on map' }).click();
  await expect.poll(() => tiles.length).toBeGreaterThan(0);
});

test('scrolling the page over the activity map does not zoom it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no mouse wheel.');
  await page.setViewportSize({ width: 800, height: 500 });
  await page.goto('/activity');
  await expect(map(page).locator('.map-pin')).toHaveCount(3);
  await map(page).hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('a pin is rounded, can be removed, and follows the report to the map', async ({ page }) => {
  const attack = '<img src=x onerror="window.hacked=true">';
  await page.goto('/report');
  await page.getByRole('button', { name: 'Choose on map' }).click();

  await map(page).click({ position: { x: 100, y: 100 } });
  await expect(page.getByText(/Pin set at -?\d+(\.\d{1,3})?, -?\d+(\.\d{1,3})?,/)).toBeVisible();
  await expect(map(page).locator('.map-pin')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove pin' }).click();
  await expect(map(page).locator('.map-pin')).toHaveCount(0);

  await page.getByRole('button', { name: 'Put the pin at the map’s center' }).click();
  await expect(page.getByText('Pin set at 42.355, -71.06,')).toBeVisible();

  await page.getByLabel('Location', { exact: true }).fill(attack);
  await page.getByLabel('What did you see?').fill('x');
  await page.getByRole('button', { name: 'Submit report' }).click();
  await map(page).getByTitle(`Your report: ${attack}`).press('Enter');
  await expect(map(page).getByText(`Your report: ${attack}`)).toBeVisible();
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});

test.describe('with a server', () => {
  test.use({ baseURL: 'http://localhost:4174' });

  const published = {
    id: 'live-1',
    location: 'Live Plaza',
    description: 'Seen live',
    created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    photo_path: 'live-1.jpg',
    latitude: 40.71,
    longitude: -74.006,
  };

  test('the feed shows published reports with photos and pins', async ({ page }) => {
      await page.route('http://supabase.test/rest/v1/reports?*', (route) => {
      expect(route.request().headers().authorization).toBeUndefined();
      return route.fulfill({ json: [published] });
    });
    await page.route('http://supabase.test/storage/v1/object/sign/report-photos', (route) =>
      route.fulfill({
        json: [{ path: 'live-1.jpg', signedURL: '/object/sign/report-photos/live-1.jpg?token=t' }],
      }),
    );
    await page.route('http://supabase.test/storage/v1/object/sign/report-photos/*', (route) =>
      route.fulfill({ contentType: 'image/png', body: pixel }),
    );

    await page.goto('/activity');
    const recent = page.getByRole('region', { name: 'Recent sightings' });
    await expect(recent.getByRole('listitem')).toContainText(['Live Plaza']);
    await expect(recent.getByText('5 min ago')).toBeVisible();
    await expect
      .poll(() =>
        recent.getByRole('img').evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBe(1);
    // The map opens before the feed arrives, so it has to move to include the new pin.
    await expect(map(page).getByTitle('Live Plaza', { exact: true })).toBeInViewport();
  });

  test('the feed explains a failure and recovers on refresh', async ({ page }) => {
    let working = false;
    await page.route('http://supabase.test/rest/v1/reports?*', (route) =>
      working ? route.fulfill({ json: [] }) : route.fulfill({ status: 500, json: {} }),
    );
    await page.goto('/activity');
    await expect(page.getByText('We couldn’t load recent sightings')).toBeVisible();
    working = true;
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect(page.getByText('No sightings in the last six hours.')).toBeVisible();
    await expect(page.getByText('We couldn’t load recent sightings')).toHaveCount(0);
  });
});
