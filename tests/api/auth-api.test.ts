// @vitest-environment node
/* Integration tests of the accounts API (FR-16…FR-19, NFR-10…NFR-12, DEC-41): the real PHP files run under
   `php -S` with SQLite and a known test secret, the same code that runs on InfinityFree with MySQL.
   Needs PHP 7.4+ with pdo_sqlite (PHP_BIN or `php` on PATH); without it the suite is skipped. */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PHP = process.env.PHP_BIN || 'php';
const hasPhp = spawnSync(PHP, ['-r', 'exit(extension_loaded("pdo_sqlite") ? 0 : 1);']).status === 0;
const SECRET = 'test-secret-'.padEnd(48, 'x');
// a 1×1 PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const b64u = (s: string | Buffer) => Buffer.from(s).toString('base64url');
const sign = (h: object, p: object, secret = SECRET) => {
  const body = `${b64u(JSON.stringify(h))}.${b64u(JSON.stringify(p))}`;
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
};
const claims = (jwt: string) => JSON.parse(Buffer.from(jwt.split('.')[1]!, 'base64url').toString()) as Record<string, unknown>;

let php: ChildProcess | undefined;
let dir = '';
let base = '';

const freePort = () =>
  new Promise<number>((ok) => {
    const s = createServer();
    s.listen(0, () => {
      const a = s.address();
      s.close(() => ok(typeof a === 'object' && a ? a.port : 8799));
    });
  });

type Res = { status: number; body: Record<string, unknown>; headers: Headers; jwt: string };
async function call(path: string, opts: { body?: unknown; jwt?: string; bearer?: string; headers?: Record<string, string> } = {}): Promise<Res> {
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.body !== undefined) headers['Content-Type'] ??= 'application/json';
  if (opts.jwt) headers.Cookie = `rt_jwt=${opts.jwt}`;
  if (opts.bearer) headers.Authorization = `Bearer ${opts.bearer}`;
  const r = await fetch(base + path, {
    method: opts.body === undefined ? 'GET' : 'POST',
    headers,
    body: opts.body === undefined ? undefined : typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body),
  });
  const text = (r.headers.get('content-type') ?? '').includes('json') ? await r.text() : '';
  const cookie = r.headers.getSetCookie().find((c) => c.startsWith('rt_jwt=')) ?? '';
  return { status: r.status, body: text ? JSON.parse(text) : {}, headers: r.headers, jwt: /^rt_jwt=([^;]*)/.exec(cookie)?.[1] ?? '' };
}

describe.skipIf(!hasPhp)('accounts API (PHP + JWT)', () => {
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'rt-api-'));
    const shirts = join(dir, 'shirts');
    mkdirSync(shirts);
    writeFileSync(join(shirts, 'b-second.png'), PNG);
    writeFileSync(join(shirts, 'a-first.png'), PNG);
    writeFileSync(join(shirts, 'notes.txt'), 'not an image');
    writeFileSync(
      join(shirts, 'shirts.json'),
      JSON.stringify({ items: [{ file: 'b-second.png', title: { en: 'Second' } }, { file: 'a-first.png' }, { file: '../x.png' }] }),
    );
    const port = await freePort();
    base = `http://127.0.0.1:${port}/api/`;
    php = spawn(PHP, ['-S', `127.0.0.1:${port}`, '-t', resolve('public'), resolve('scripts/php-dev-router.php')], {
      env: {
        ...process.env,
        RT_API_DEV: '1',
        RT_API_DB: join(dir, 'test.sqlite'),
        RT_API_SECRET: SECRET,
        RT_API_SHIRTS: shirts,
        // register_all is low on purpose: the last test fills it (AR-04)
        RT_API_LIMITS: JSON.stringify({ register_ip: [100, 3600], register_all: [12, 3600], login_ip: [100, 900] }),
      },
      stdio: 'ignore',
    });
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(base + 'me.php');
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    throw new Error('php -S did not start');
  }, 15_000);

  afterAll(() => {
    php?.kill();
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Windows may still hold the SQLite file for a moment */
    }
  });

  it('a visitor is not signed in and cannot see the collection or its photos', async () => {
    expect((await call('me.php')).body).toEqual({ user: null });
    expect((await call('shirts.php')).status).toBe(401);
    expect((await call('shirt-photo.php?f=a-first.png')).status).toBe(401);
  });

  it('sign-up checks the name and the password', async () => {
    expect((await call('register.php', { body: { username: 'ab', password: 'long enough' } })).body.error).toBe('invalid_username');
    expect((await call('register.php', { body: { username: 'bad name!', password: 'long enough' } })).body.error).toBe('invalid_username');
    expect((await call('register.php', { body: { username: 'anna', password: 'short' } })).body.error).toBe('weak_password');
    expect((await call('register.php', { body: { username: 'annaanna', password: 'AnnaAnna' } })).body.error).toBe('weak_password');
    expect((await call('register.php', { body: { username: 'anna', password: 'x'.repeat(73) } })).body.error).toBe('weak_password');
  });

  it('sign-up returns an HS256 JWT in an httpOnly, SameSite=Strict cookie limited to /api', async () => {
    const r = await call('register.php', { body: { username: 'Anna_K', password: 'correct horse' } });
    expect(r.status).toBe(201);
    expect(r.body).toEqual({ user: { name: 'Anna_K' } });
    const cookie = r.headers.getSetCookie().join(';');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/path=\/api/i);
    expect(JSON.parse(Buffer.from(r.jwt.split('.')[0]!, 'base64url').toString())).toEqual({ alg: 'HS256', typ: 'JWT' });
    const c = claims(r.jwt);
    expect(c).toMatchObject({ iss: 'rodion-site', name: 'Anna_K', tv: 0 });
    expect(Number(c.exp) - Number(c.iat)).toBe(604800);
    expect(JSON.stringify(c)).not.toContain('horse');
    // the name is unique whatever the case
    expect((await call('register.php', { body: { username: 'anna_k', password: 'correct horse' } })).status).toBe(409);
  });

  it('the token opens the account by cookie and by Bearer header', async () => {
    const { jwt } = await call('login.php', { body: { username: 'anna_k', password: 'correct horse' } });
    expect((await call('me.php', { jwt })).body).toEqual({ user: { name: 'Anna_K' } });
    expect((await call('me.php', { bearer: jwt })).body).toEqual({ user: { name: 'Anna_K' } });
  });

  it('AC-25: forged, tampered, expired and non-HS256 tokens are refused', async () => {
    const { jwt } = await call('login.php', { body: { username: 'Anna_K', password: 'correct horse' } });
    const c = claims(jwt);
    const now = Math.floor(Date.now() / 1000);
    const [h, , s] = jwt.split('.');
    const tampered = `${h}.${b64u(JSON.stringify({ ...c, sub: 999 }))}.${s}`;
    const wrongKey = sign({ alg: 'HS256', typ: 'JWT' }, c, 'another-secret-another-secret-another-secret');
    const expired = sign({ alg: 'HS256', typ: 'JWT' }, { ...c, iat: now - 100, exp: now - 1 });
    const algNone = `${b64u(JSON.stringify({ alg: 'none', typ: 'JWT' }))}.${b64u(JSON.stringify(c))}.`;
    const hs512 = sign({ alg: 'HS512', typ: 'JWT' }, c);
    const wrongIss = sign({ alg: 'HS256', typ: 'JWT' }, { ...c, iss: 'someone-else' });
    for (const bad of [tampered, wrongKey, expired, algNone, hs512, wrongIss, 'not.a.jwt', 'abc']) {
      expect((await call('me.php', { jwt: bad })).body, bad).toEqual({ user: null });
      expect((await call('shirts.php', { bearer: bad })).status, bad).toBe(401);
    }
    // the control: the same claims signed with the right key pass
    expect((await call('me.php', { jwt: sign({ alg: 'HS256', typ: 'JWT' }, c) })).body).toEqual({ user: { name: 'Anna_K' } });
  });

  it('a signed-in user gets the collection, in the order of shirts.json, and its photos', async () => {
    const { jwt } = await call('login.php', { body: { username: 'Anna_K', password: 'correct horse' } });
    const r = await call('shirts.php', { jwt });
    expect(r.status).toBe(200);
    const items = r.body.items as { src: string; w: number; h: number; title: unknown }[];
    expect(items.map((i) => i.src.split('?f=')[1]?.split('&')[0])).toEqual(['b-second.png', 'a-first.png']);
    expect(items[0]).toMatchObject({ w: 1, h: 1, title: { en: 'Second' } });
    const photo = await fetch(new URL(items[0]!.src, base), { headers: { Cookie: `rt_jwt=${jwt}` } });
    expect(photo.status).toBe(200);
    expect(photo.headers.get('content-type')).toBe('image/png');
    expect(photo.headers.get('cache-control')).toMatch(/^private/);
    expect(Buffer.from(await photo.arrayBuffer()).equals(PNG)).toBe(true);
    // only listed images: no paths, no other files
    for (const f of ['../x.png', '..%2Fx.png', 'notes.txt', 'shirts.json', 'missing.png'])
      expect((await call(`shirt-photo.php?f=${f}`, { jwt })).status, f).toBe(404);
  });

  it('AC-26: wrong passwords fail the same way as unknown names, then the account is locked for a while', async () => {
    await call('register.php', { body: { username: 'boris', password: 'correct horse' } });
    expect((await call('login.php', { body: { username: 'nobody_here', password: 'whatever1' } })).body.error).toBe('bad_credentials');
    for (let i = 0; i < 5; i++)
      expect((await call('login.php', { body: { username: 'boris', password: 'wrong password' } })).status).toBe(401);
    const r = await call('login.php', { body: { username: 'boris', password: 'correct horse' } });
    expect(r.status).toBe(429);
    expect(r.body.error).toBe('too_many');
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('logout revokes the token on the server, not just in the browser', async () => {
    await call('register.php', { body: { username: 'vera', password: 'correct horse' } });
    const { jwt } = await call('login.php', { body: { username: 'vera', password: 'correct horse' } });
    const out = await call('logout.php', { body: {}, jwt });
    expect(out.status).toBe(200);
    expect(out.headers.getSetCookie().join(';')).toMatch(/rt_jwt=(deleted)?;/);
    expect((await call('me.php', { jwt })).body).toEqual({ user: null });
    expect((await call('shirts.php', { bearer: jwt })).status).toBe(401);
  });

  it('POSTs need JSON from this site (CSRF)', async () => {
    const creds = { username: 'vera', password: 'correct horse' };
    expect((await call('login.php', { body: JSON.stringify(creds), headers: { 'Content-Type': 'text/plain' } })).status).toBe(415);
    expect((await call('login.php', { body: creds, headers: { Origin: 'https://evil.example' } })).status).toBe(403);
    expect((await call('login.php', { body: '{not json' })).status).toBe(400);
    expect((await call('login.php')).status).toBe(405);
  });

  it('an account can be deleted with its password, and is gone', async () => {
    await call('register.php', { body: { username: 'gleb', password: 'correct horse' } });
    const { jwt } = await call('login.php', { body: { username: 'gleb', password: 'correct horse' } });
    expect((await call('account-delete.php', { body: { password: 'nope nope' }, jwt })).status).toBe(401);
    expect((await call('account-delete.php', { body: { password: 'correct horse' }, jwt })).status).toBe(200);
    expect((await call('me.php', { jwt })).body).toEqual({ user: null });
    expect((await call('login.php', { body: { username: 'gleb', password: 'correct horse' } })).status).toBe(401);
  });

  // last on purpose: it fills the site-wide sign-up limit (12 here, 20 an hour on the host)
  it('AR-04: sign-ups have one limit for the whole site, whatever X-Forwarded-For says', async () => {
    let status = 0;
    for (let i = 0; i < 13 && status !== 429; i++) {
      const fake = `203.0.113.${i + 1}`; // a new "address" every time, as a script on InfinityFree could send
      const r = await call('register.php', {
        body: { username: `bulk_${i}`, password: 'correct horse' },
        headers: { 'X-Forwarded-For': fake },
      });
      status = r.status;
      if (status === 429) expect(r.body.error).toBe('too_many');
    }
    // register_ip (100) is far away, so the 429 can only come from register_all
    expect(status).toBe(429);
  });
});
