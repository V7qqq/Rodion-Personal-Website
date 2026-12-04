import { expect, test } from '@playwright/test';
import { open } from './helpers';

/* Checks for Rodion's change requests of 3–4 Dec 2026 (docs/ai-log/006–008): UNT block, new Music, Teaching without the
   languages block, one composition at any desktop zoom (DEC-32), and the per-page transitions. */

test('DEC-31: Education shows the school average and the UNT result with every subject', async ({ page }) => {
  await open(page, '/en/education');
  const main = page.locator('main');
  await expect(main).toContainText('average grade of 4');
  await expect(main).toContainText('125');
  const rows = main.getByRole('list', { name: 'UNT points by subject' }).getByRole('listitem');
  await expect(rows).toHaveCount(6); // five parts and the total (log 018)
  for (const s of ['10 / 10', '9 / 10', '48 / 50', '11 / 20', '47 / 50', '125 / 140'])
    await expect(main).toContainText(s);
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
    ['Контакты', '/ru/contact', 'burst'],
    ['Главная', '/ru/', 'pieces'],
    ['Будущее', '/ru/future', 'blobs'],
    ['Вход', '/ru/login', 'bands'],
  ] as const) {
    await page.getByRole('button', { name: 'Меню' }).click();
    await page.getByRole('navigation', { name: 'Основное меню' }).getByRole('link', { name, exact: true }).click();
    await expect(page.locator('#curtain')).toHaveAttribute('data-kind', kind);
    await expect(page).toHaveURL(new RegExp(`${path}(\\?.*)?$`));
    await expect(page.locator('#curtain')).toBeHidden({ timeout: 6000 });
    await expect(page.locator('html')).not.toHaveClass(/covering/);
  }
});

test('the menu (DEC-44): the bands of the R sweep in, a loop is drawn round the link under the pointer, Esc sweeps them back', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile || browserName !== 'chromium', 'checked once, on a desktop browser');
  await open(page, '/en/education', { motion: true });
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = page.getByRole('navigation', { name: 'Main' });
  await expect(menu).toBeVisible();
  // the night band ends up covering the screen, then the bands are put away and the night stays as a plain background
  await expect(page.locator('#menu')).toHaveClass(/settled/);
  await expect(page.locator('#menu .mbands')).toBeHidden();
  // opened with the mouse: no loop is drawn round the first link by the focus moved into the menu
  await expect
    .poll(() =>
      menu
        .getByRole('link', { name: 'Home', exact: true })
        .locator('.mloop path')
        .evaluate((e) => getComputedStyle(e).opacity),
    )
    .toBe('0');
  const link = menu.getByRole('link', { name: 'Teaching', exact: true });
  await link.hover();
  await expect
    .poll(() => link.locator('.mloop path').evaluate((e) => getComputedStyle(e).strokeDashoffset))
    .toMatch(/^0(px)?$/);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
});

test('log 018: after typing on the sign-up pass the menu still opens, leads to a page and opens again', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile || browserName !== 'chromium', 'checked once, on a desktop browser');
  await open(page, '/en/register', { motion: true });
  const hang = page.locator('.pass-hang');
  // the pass hangs still until a key is typed on it
  await expect.poll(() => hang.evaluate((e) => getComputedStyle(e).rotate)).toBe('none');
  await page.getByLabel('User name').click();
  await page.keyboard.type('rodion', { delay: 40 });
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = page.getByRole('navigation', { name: 'Main' });
  await expect(page.locator('#menu')).toHaveClass(/settled/);
  await menu.getByRole('link', { name: 'Code', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/code/);
  await expect(page.locator('html')).not.toHaveClass(/covering/, { timeout: 5000 });
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('#menu')).toHaveClass(/settled/);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden({ timeout: 3000 });
});

test('Music transition (log 013): the record is painted once into a canvas, in the colour of Music', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile || browserName !== 'chromium', 'checked once, on a desktop browser');
  await open(page, '/ru/future', { motion: true });
  const disc = page.locator('#curtain canvas.disc');
  // painted ahead while the browser is idle
  await expect.poll(() => disc.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Меню' }).click();
  await page
    .getByRole('navigation', { name: 'Основное меню' })
    .getByRole('link', { name: 'Музыка', exact: true })
    .click();
  await expect(page).toHaveURL(/\/ru\/music(\?.*)?$/);
  // a pixel between the grooves, off the middle, is the orange of Music
  const px = await disc.evaluate((c: HTMLCanvasElement) => {
    const g = c.getContext('2d');
    return g ? [...g.getImageData(Math.round(c.width * 0.3), Math.round(c.width / 2), 1, 1).data] : [];
  });
  expect(px[3]).toBe(255);
  expect(px[0]).toBeGreaterThan(200);
  await expect(page.locator('#curtain')).toBeHidden({ timeout: 6000 });
});

test('Teaching: the reviews ride through the expo room as the page scrolls; Code is back to its articles', async ({
  page,
  isMobile,
}) => {
  await open(page, '/en/teaching', { motion: true });
  const room = page.locator('.reviews-room');
  await expect(room.getByRole('heading', { name: 'What students say' })).toBeVisible();
  // six quotes for screen readers (the wall copy); the ceiling and floor copies are hidden from them
  await expect(room.locator('.ex-wall blockquote')).toHaveCount(6);
  await expect(room.locator('.ex-ceil')).toHaveAttribute('aria-hidden', 'true');
  await room.scrollIntoViewIfNeeded();
  const belt = room.locator('.ex-wall .ex-belt');
  const before = await belt.evaluate((el) => el.style.transform);
  await page.evaluate((y) => window.scrollBy(0, y), isMobile ? 600 : 1200);
  await expect.poll(() => belt.evaluate((el) => el.style.transform)).not.toBe(before);

  await open(page, '/en/code');
  await expect(page.locator('.expo')).toHaveCount(0);
  await expect(page.locator('main h1')).toHaveText('Code');
});

test('Teaching with reduced motion: the reviews are a plain grid', async ({ page }) => {
  await open(page, '/en/teaching');
  await expect(page.locator('.expo')).toHaveCount(0);
  await expect(page.locator('.quotes blockquote')).toHaveCount(6);
});

test('Home: the round sticker opens Contact', async ({ page }) => {
  await open(page, '/en/');
  await page.getByRole('link', { name: 'Write me: open Contacts' }).click();
  await expect(page).toHaveURL(/\/en\/contact(\?.*)?$/);
});

test('Contact (log 012): the email first, in the main sentence; GitHub and Preply; no Telegram', async ({ page }) => {
  await open(page, '/en/contact');
  const main = page.locator('main');
  // the first control of the page is the email, at the end of "…Write to me here."
  await expect(main.locator('a, button').first()).toHaveAccessibleName('here: show email');
  await expect(main.locator('.csay')).toContainText('Write to me here');
  await expect(main.locator('a[href^="https://github.com/"]')).toBeVisible();
  await expect(main.locator('a.clearn[href*="preply.com"]')).toBeVisible();
  await expect(main).not.toContainText('Telegram');
  await expect(main.locator('a[href^="https://t.me/"]')).toHaveCount(0);
  await expect(main).toContainText(/In Kazakhstan it is \d\d:\d\d now/);
  await expect(main.getByRole('heading', { name: 'Privacy' })).toBeVisible();
  await expect(main).toContainText('only the school average and the UNT result');
  // the ring is decoration: hidden from screen readers
  await expect(main.locator('.cring')).toHaveAttribute('aria-hidden', 'true');
});

test('Contact with motion: the rings turn, faster while scrolling, and leave no sideways scroll', async ({ page }) => {
  await open(page, '/en/contact', { motion: true });
  const spin = page.locator('.cring-spin');
  await expect.poll(() => spin.evaluate((el) => el.style.transform), { timeout: 6000 }).toMatch(/rotate/);
  const a = await spin.evaluate((el) => el.style.transform);
  await expect.poll(() => spin.evaluate((el) => el.style.transform)).not.toBe(a);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('Home (log 010): Rodion in eleven keywords, and four keys that lead into the site', async ({ page }) => {
  await open(page, '/en/');
  const pile = page.locator('.pile');
  await expect(pile.getByRole('heading', { name: 'Rodion in eleven words' })).toBeVisible();
  await expect(pile.locator('.pile-kw > li')).toHaveCount(11);
  for (const w of ['KBTU', 'UNT 125', '452 lessons', 'React', 'Guitar']) await expect(pile).toContainText(w);
  const keys = pile.getByRole('navigation', { name: 'Branches' }).getByRole('link');
  await expect(keys).toHaveCount(4);
  await keys.filter({ hasText: 'teach' }).click();
  await expect(page).toHaveURL(/\/en\/teaching(\?.*)?$/);
});

test('Home with motion: the keys rise and the stickers rain down once the block is scrolled to', async ({
  page,
  isMobile,
}) => {
  await open(page, '/en/', { motion: true });
  const pile = page.locator('.pile');
  await expect(pile).not.toHaveClass(/\bon\b/);
  await pile.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.pile')!.getBoundingClientRect().top + scrollY));
  await expect(pile).toHaveClass(/\bon\b/);
  await expect(pile.locator('.stk.live')).toHaveCount(11, { timeout: 6000 });
  // every sticker ends on the stage, above the keys
  await page.waitForTimeout(2500);
  const top = await pile.locator('.keys').evaluate((el) => el.getBoundingClientRect().top);
  // the lowest point of each round sticker: its centre plus its radius (a tilted sticker's box sticks out further)
  const boxes = await pile.locator('.stk').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return r.top + r.height / 2 + (e as HTMLElement).offsetWidth / 2;
    }),
  );
  for (const b of boxes) expect(b).toBeLessThan(top + (isMobile ? 260 : 8));
});
