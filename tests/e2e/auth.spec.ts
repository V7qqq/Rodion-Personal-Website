import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

/* Accounts and the T-shirt collection (FR-16…FR-19, DEC-41) through the real PHP API (`npm run api`, SQLite,
   synthetic test photos from tests/e2e/fixtures/shirts). Skipped where PHP is not installed. */
test.skip(!process.env.RT_E2E_PHP, 'PHP with pdo_sqlite is needed for the accounts API');

const uniq = () => `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const PASS = 'e2e-pass-123';

async function signUpByApi(page: Page) {
  const name = uniq();
  const r = await page.request.post('/api/register.php', { data: { username: name, password: PASS } });
  expect(r.status()).toBe(201);
  return name;
}

test('AC-18: a visitor is sent from the collection to sign in, and the photos stay closed', async ({ page }) => {
  await open(page, '/en/shirts');
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fshirts/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in');
  expect((await page.request.get('/api/shirts.php')).status()).toBe(401);
  expect((await page.request.get('/api/shirt-photo.php?f=test-1.webp')).status()).toBe(401);
  // the private folder and the API code are not files of the site
  expect((await page.request.get('/api/_private/shirts/test-1.webp')).status()).toBe(404);
});

test('AC-19: sign up with the form, land on the collection, see the shirts', async ({ page }) => {
  await open(page, '/en/register');
  const name = uniq();
  await page.getByLabel('User name').fill(name);
  await page.getByLabel('Password', { exact: true }).fill(PASS);
  await page.getByLabel('Repeat the password').fill(PASS);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/en\/shirts/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('My T-shirt');
  const shirts = page.getByRole('button', { name: /^Open: / });
  await expect(shirts).toHaveCount(4);
  await expect(shirts.first()).toHaveAccessibleName('Open: Test shirt one');
  await expect(page.getByText(`You are signed in as ${name}.`)).toBeVisible();
  // the photo really comes from the API, for this session only
  const src = await page.locator('.tee img').first().getAttribute('src');
  expect(src).toMatch(/^\/api\/shirt-photo\.php\?f=test-1\.webp/);
  await expect.poll(() => page.locator('.tee img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(600);
});

test('AC-20: the form explains what is wrong, in the language of the page', async ({ page }) => {
  await open(page, '/ru/register');
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();
  await expect(page.getByText('Нужно 3–24 латинские буквы, цифры или _ . -')).toBeVisible();
  await expect(page.getByLabel('Имя пользователя')).toBeFocused();
  await expect(page.getByLabel('Имя пользователя')).toHaveAttribute('aria-invalid', 'true');

  await open(page, '/ru/login');
  await page.getByLabel('Имя пользователя').fill(`nobody_${uniq()}`);
  await page.getByLabel('Пароль', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Неверное имя пользователя или пароль.' })).toBeVisible();
});

test('AC-21: a shirt opens large; arrows move, Esc closes and focus comes back', async ({ page }) => {
  await signUpByApi(page);
  await open(page, '/en/shirts');
  const first = page.getByRole('button', { name: 'Open: Test shirt one' });
  await first.focus();
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('figcaption')).toContainText('01 / 04');
  await page.keyboard.press('ArrowRight');
  await expect(dlg.locator('figcaption')).toContainText('02 / 04');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(first).toBeFocused();
});

test('AC-22: sign out ends the session on the server', async ({ page }) => {
  await signUpByApi(page);
  await open(page, '/en/shirts');
  await expect(page.getByRole('button', { name: /^Open: / })).toHaveCount(4);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/en\/login/);
  expect((await page.request.get('/api/shirts.php')).status()).toBe(401);
  expect((await (await page.request.get('/api/me.php')).json()).user).toBeNull();
});

test('AC-23: an account can be deleted from the collection page', async ({ page }) => {
  const name = await signUpByApi(page);
  await open(page, '/en/shirts');
  await page.getByText('Delete my account').click();
  await page.locator('.acc-del').getByLabel('Password').fill(PASS);
  await page.getByRole('button', { name: 'Delete for good' }).click();
  await expect(page).toHaveURL(/\/en\/register\?deleted=1/);
  await expect(page.getByRole('status').filter({ hasText: 'Your account has been deleted.' })).toBeVisible();
  const again = await page.request.post('/api/login.php', { data: { username: name, password: PASS } });
  expect(again.status()).toBe(401);
});

test('AC-24: the menu leads to the collection and to sign-in', async ({ page }) => {
  await open(page, '/en/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('link', { name: 'My T-shirt collection' })).toBeVisible();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/en\/login(\?|$)/);
});

for (const p of ['login', 'register', 'shirts'])
  test(`NFR-03: no serious axe violations on /en/${p}`, async ({ page }) => {
    if (p === 'shirts') await signUpByApi(page);
    await open(page, `/en/${p}`);
    if (p === 'shirts') await expect(page.getByRole('button', { name: /^Open: / })).toHaveCount(4);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });

test('the rail: on a desktop the page scroll slides it sideways and the shirts swing', async ({ page, browserName }, info) => {
  test.skip(info.project.name === 'mobile', 'phones swipe the rail instead');
  test.skip(browserName !== 'chromium', 'one engine is enough for the motion check');
  await page.setViewportSize({ width: 1440, height: 900 });
  await signUpByApi(page);
  await open(page, '/en/shirts', { motion: true });
  const track = page.locator('.rail-track');
  await expect(page.locator('.rail.pinned')).toHaveCount(1);
  const before = await track.evaluate((t) => new DOMMatrix(getComputedStyle(t).transform).m41);
  await page.mouse.wheel(0, 1600);
  await page.waitForTimeout(150);
  const swing = await page.locator('.swing').first().evaluate((e) => e.style.transform);
  await page.waitForTimeout(700);
  const after = await track.evaluate((t) => new DOMMatrix(getComputedStyle(t).transform).m41);
  expect(after).toBeLessThan(before - 50);
  expect(swing).toMatch(/rotate/);
  await page.screenshot({ path: info.outputPath('rail.png') });
});
