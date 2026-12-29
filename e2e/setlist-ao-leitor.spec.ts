import { expect, test, type Page } from '@playwright/test';

/** Nada pode passar da largura do celular. */
async function semRolagemLateral(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

test('entrar, abrir o setlist e ler um hino', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Ana Souza/ }).tap();
  await expect(page.getByRole('heading', { name: /, Ana$/ })).toBeVisible();
  await semRolagemLateral(page);

  await page.getByRole('navigation').getByRole('link', { name: 'Setlist' }).tap();
  await expect(page.getByRole('heading', { name: 'Brilhe a vossa luz' })).toBeVisible();
  await semRolagemLateral(page);

  await page.getByRole('link', { name: /Brilha no Viver/ }).tap();
  await expect(page.getByRole('heading', { name: 'Brilha no Viver' })).toBeVisible();
  await expect(page.locator('[data-acorde="A7"]').first()).toBeVisible();
  await semRolagemLateral(page);

  // Subir um tom muda a cifra na hora.
  await page.getByRole('button', { name: 'Tom', exact: false }).first().tap();
  await page.getByRole('button', { name: 'Meio tom acima' }).tap();
  await page.getByRole('button', { name: 'Meio tom acima' }).tap();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-acorde="B7"]').first()).toBeVisible();

  await page.getByRole('button', { name: 'Letra' }).tap();
  await expect(page.locator('[data-acorde]')).toHaveCount(0);
});

test('recarregar uma tela do app continua nela', async ({ page }) => {
  await page.goto('/escala');
  await page.getByRole('button', { name: /Ana Souza/ }).tap();
  await expect(page.getByRole('heading', { name: 'Escala', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Escala', exact: true })).toBeVisible();
  await semRolagemLateral(page);
});
