import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, PAGES } from './helpers';

for (const p of PAGES)
  test(`NFR-03: no serious axe violations on /en/${p}`, async ({ page }) => {
    await open(page, `/en/${p}`);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });

test('AC-14: the skip link comes first and moves focus to main', async ({ page, browserName }) => {
  // Safari/WebKit moves Tab only through form controls by default (links need Option+Tab, which Playwright's
  // Windows WebKit does not emulate), so keyboard order is checked in Chromium, Firefox and on the phone profile
  test.skip(browserName === 'webkit', 'WebKit: Tab skips links by default (Safari setting)');
  await open(page, '/en/education');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('AC-11 / NFR-01: no horizontal scroll from 360 to 1920 px, in English and Kazakh', async ({ page }) => {
  for (const w of [360, 768, 1280, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const l of ['en', 'kk'])
      for (const p of PAGES) {
        await open(page, `/${l}/${p}`);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect(over, `${w}px /${l}/${p}`).toBeLessThanOrEqual(0);
      }
  }
});

test('AC-13: with reduced motion the intro does not run', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/locked/);
});
