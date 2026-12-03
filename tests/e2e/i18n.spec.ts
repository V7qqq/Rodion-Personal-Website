import { expect, test } from '@playwright/test';
import { LANGS, open, PAGES } from './helpers';

test('AC-03: switching to Kazakh on /en/music keeps the page and translates title and lang', async ({ page }) => {
  await open(page, '/en/music');
  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Қазақша' }).click();
  await expect(page).toHaveURL(/\/kk\/music/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
  await expect(page).toHaveTitle('Музыка | Родион');
});

test('AC-04: the root opens the remembered language', async ({ page }) => {
  await open(page, '/ru/');
  await page.goto('/');
  await expect(page).toHaveURL(/\/ru\/$/);
});

test('FR-04: without a saved choice the browser language is used', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'es-ES' });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/es\/$/);
  await ctx.close();
});

test('FR-02 / FR-13: all 7 pages exist in all 4 languages with their own title', async ({ page }) => {
  for (const l of LANGS) {
    // within one language every page has its own title (ru and kk may share a word like «Код», so not across languages)
    const titles = new Set<string>();
    for (const p of PAGES) {
      await open(page, `/${l}/${p}`);
      await expect(page.locator('html')).toHaveAttribute('lang', l);
      await expect(page.locator('main h1')).toHaveCount(1);
      titles.add(await page.title());
    }
    expect(titles.size, l).toBe(PAGES.length);
  }
});

test('AC-17: unknown route shows a translated 404 with a link home', async ({ page }) => {
  await open(page, '/ru/net-takoy');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Страница не найдена');
  await page.getByRole('link', { name: 'На главную' }).click();
  await expect(page).toHaveURL(/\/ru\/(\?.*)?$/); // the shell keeps ?intro=0 / ?motion=reduce while navigating
});
