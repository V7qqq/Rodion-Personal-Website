import { expect, test } from '@playwright/test';
import { open } from './helpers';

/* Checks for Rodion's change request of 3 Dec 2026 (docs/ai-log/006): UNT block, new Music, Teaching without the
   languages block, one composition at any desktop zoom (DEC-32), and the per-page transitions. */

test('DEC-31: Education shows the school average and the UNT result with every subject', async ({ page }) => {
  await open(page, '/en/education');
  const main = page.locator('main');
  await expect(main).toContainText('average grade of 4');
  await expect(main).toContainText('125');
  const rows = main.getByRole('list', { name: 'UNT points by subject' }).getByRole('listitem');
  await expect(rows).toHaveCount(5);
  for (const s of ['10 / 10', '9 / 10', '48 / 50', '11 / 20', '47 / 50']) await expect(main).toContainText(s);
});

test('Music: own story, one clip, no song list', async ({ page }) => {
  await open(page, '/en/music');
  const main = page.locator('main');
  await expect(main).toContainText('I started on the piano at 12');
  await expect(main.getByRole('button', { name: /play/i })).toHaveCount(1);
  await expect(main).not.toContainText('blink-182');
  await expect(main.locator('h1')).toHaveCount(1);
});

test('Teaching: no languages block', async ({ page }) => {
  await open(page, '/en/teaching');
  await expect(page.locator('main')).not.toContainText('Kazakh');
  await expect(page.getByRole('heading', { name: 'Languages' })).toHaveCount(0);
});

test('DEC-32: zooming out keeps the same composition (title width scales with the window)', async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'one engine is enough for a layout ratio');
  const width = async (w: number) => {
    const page = await browser.newPage({ viewport: { width: w, height: Math.round((w * 9) / 16) } });
    await open(page, '/en/teaching');
    const box = await page.locator('main h1').boundingBox();
    await page.close();
    return box?.width ?? 0;
  };
  const a = await width(1440);
  const b = await width(2880); // what a 1440 screen shows at 50 % zoom
  expect(b / a).toBeGreaterThan(1.95);
  expect(b / a).toBeLessThan(2.05);
});

test('every page has its own transition and each one ends on the new page with the curtain gone', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile || browserName !== 'chromium', 'checked once, on a desktop browser');
  await open(page, '/ru/future', { motion: true });
  for (const [name, path, kind] of [
    ['Образование', '/ru/education', 'tiles'],
    ['Преподавание', '/ru/teaching', 'sheets'],
    ['Код', '/ru/code', 'crt'],
    ['Музыка', '/ru/music', 'vinyl'],
    ['Контакты', '/ru/contact', 'columns'],
  ] as const) {
    await page.getByRole('button', { name: 'Меню' }).click();
    await page.getByRole('navigation', { name: 'Основное меню' }).getByRole('link', { name, exact: true }).click();
    await expect(page.locator('#curtain')).toHaveAttribute('data-kind', kind);
    await expect(page).toHaveURL(new RegExp(`${path}(\\?.*)?$`));
    await expect(page.locator('#curtain')).toBeHidden({ timeout: 6000 });
    await expect(page.locator('html')).not.toHaveClass(/covering/);
  }
});
