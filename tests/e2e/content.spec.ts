import { expect, test } from '@playwright/test';
import { open } from './helpers';

test('AC-01: the navigation reaches all 7 pages', async ({ page }) => {
  await open(page, '/en/');
  for (const name of ['Education', 'Teaching', 'Code', 'Music', 'Future', 'Contact']) {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
    await expect(page.locator('main h1')).toContainText(name);
  }
});

test('AC-02: Education shows KBTU, SITE, Information Systems, year 3 and School No. 76', async ({ page }) => {
  await open(page, '/en/education');
  const main = page.locator('main');
  for (const s of [/KBTU/, /SITE|School of IT and Engineering/, /Information Systems/, /3rd year|year 3/i, /No\. 76/])
    await expect(main).toContainText(s);
});

test('AC-06 / AC-07: Teaching shows dated numbers, reviews and a safe Preply link', async ({ page }) => {
  await open(page, '/en/teaching');
  const main = page.locator('main');
  await expect(main).toContainText('452');
  await expect(main).toContainText('4.9');
  await expect(main).toContainText(/December 2026/);
  expect(await main.locator('blockquote').count()).toBeGreaterThanOrEqual(2);
  const preply = main.locator('a[href*="preply.com"]').first();
  await expect(preply).toHaveAttribute('target', '_blank');
  await expect(preply).toHaveAttribute('rel', /noopener/);
});

test('AC-10: Code describes the platform and shows no student name', async ({ page }) => {
  await open(page, '/en/code');
  const main = page.locator('main');
  await expect(main).toContainText('Russian with Rodion');
  await expect(main).toContainText(/React/);
  await expect(main).not.toContainText('Niki');
});

test('AC-16 / DEC-21: Contact has links, privacy text, no phone, and the email only after a click', async ({
  page,
}) => {
  await open(page, '/en/contact');
  const html = await page.content();
  expect(html).not.toMatch(/@gmail\.com/);
  expect(html).not.toMatch(/\+7[\s(]*\d{3}/);
  await expect(page.locator('main a[href^="https://github.com/"]')).toBeVisible();
  await expect(page.locator('main a[href^="https://t.me/"]')).toHaveCount(0); // Telegram taken off the site (log 011)
  await page.getByRole('button', { name: /email/i }).click();
  await expect(page.locator('main a[href^="mailto:"]')).toBeVisible();
});

test('AC-09: YouTube loads only after pressing play', async ({ page }) => {
  await open(page, '/en/music');
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('main button[data-yt], main button[aria-label*="Play" i]').first().click();
  await expect(page.locator('iframe[src*="youtube-nocookie.com"]')).toHaveCount(1);
});
