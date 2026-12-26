import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from './fixtures';

// Checks the settled page rather than a frame of its entrance animation.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((n) => n.target) }))).toEqual([]);
}

for (const locale of ['en-US', 'es-MX']) {
  test.describe(locale, () => {
    test.use({ locale });
    for (const path of ['/', '/report', '/activity', '/red-cards', '/moderate', '/nope']) {
      test(`${path} has no known accessibility problems`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectAccessible(page);
        // Longer Spanish text must not push the page sideways on a phone.
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        ).toBe(0);
      });
    }
  });
}

test('the form stays accessible with errors, a photo and the map open', async ({ page }) => {
  await page.goto('/report');
  await page.getByRole('button', { name: 'Submit report' }).click();
  await page.getByLabel('Photo (optional)').setInputFiles('tests/e2e/fixtures/gps.jpg');
  await page.getByRole('button', { name: 'Choose on map' }).click();
  await page.getByRole('button', { name: 'Put the pin' }).click();
  await expect(page.getByAltText('Your selected photo')).toBeVisible();
  await expectAccessible(page);
});

test('the sign-in form is accessible', async ({ page }) => {
  await page.goto('http://localhost:4174/moderate');
  await expect(page.getByLabel('Password')).toBeVisible();
  await expectAccessible(page);
});

test('a report can be sent with only the keyboard', async ({ page }) => {
  await page.goto('/report');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Location', { exact: true })).toBeFocused();
  await page.keyboard.type('Keyboard Square');
  await page.keyboard.press('Tab'); // Map button
  await page.keyboard.press('Tab');
  await page.keyboard.type('Sent without a mouse');
  await page.keyboard.press('Tab'); // Photo
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Keyboard Square' })).toBeVisible();
  // Focus moves to the new page's content.
  await expect(page.getByRole('main')).toBeFocused();
});
