import type { Page } from '@playwright/test';

export const LANGS = ['kk', 'ru', 'en', 'es'] as const;
export const PAGES = ['', 'education', 'teaching', 'code', 'music', 'future', 'contact'] as const;

/** Open a page without the intro and with reduced motion, so checks do not wait for animations. */
export async function open(page: Page, path: string, opts: { motion?: boolean } = {}) {
  if (!opts.motion) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${path}${path.includes('?') ? '&' : '?'}intro=0`);
  await page.locator('main h1').first().waitFor();
}
