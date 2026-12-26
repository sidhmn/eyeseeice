import { test as base } from '@playwright/test';

export { expect, type Page, type Route } from '@playwright/test';

export const TILE_HOST = 'https://tile.openstreetmap.org/';

export const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** Every test gets fake map images, so the suite never contacts the map provider. */
export const test = base.extend({
  page: async ({ page }, runTest) => {
    await page.route(`${TILE_HOST}**`, (route) =>
      route.fulfill({ contentType: 'image/png', body: pixel }),
    );
    await runTest(page);
  },
});
