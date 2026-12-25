import { expect, test } from '@playwright/test';

test('choosing Spanish changes every page and is remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Language').selectOption('es');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await page.getByRole('link', { name: 'Probar la demostración' }).click();

  await expect(page).toHaveTitle('Reportar un avistamiento | EyeSeeICE');
  await page.getByRole('button', { name: 'Enviar reporte' }).click();
  await expect(page.getByText('Escribe un lugar.')).toBeVisible();
  // Text already on screen follows the language.
  await page.getByLabel('Idioma').selectOption('en');
  await expect(page.getByText('Enter a location.')).toBeVisible();
  await page.getByLabel('Language').selectOption('es');

  await page.reload();
  await page.getByRole('link', { name: 'Actividad' }).click();
  await expect(page.getByRole('heading', { name: 'Parque Ficticio' })).toBeVisible();
  await expect(page.getByText('Hace 12 min')).toBeVisible();
  await page.getByRole('link', { name: 'Tarjetas rojas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tarjetas rojas' })).toBeVisible();
});

test.describe('for a browser set to Spanish', () => {
  test.use({ locale: 'es-MX' });
  test('the site starts in Spanish', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Conoce tus derechos' })).toBeVisible();
  });
});

test.describe('for a browser set to a language the site does not have', () => {
  test.use({ locale: 'fr-FR' });
  test('the site starts in English', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Know your rights' })).toBeVisible();
  });
});

test('the security policy blocks injected scripts', async ({ page }) => {
  await page.goto('/');
  const ran = await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'window.injected = true';
    document.body.append(script);
    return 'injected' in window;
  });
  expect(ran).toBe(false);
});
