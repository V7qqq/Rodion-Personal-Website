// Local accounts API (DEC-41): the PHP files of public/api under `php -S` on 127.0.0.1:8787, with SQLite instead of
// MySQL and a throw-away JWT secret (RT_API_DEV, never set on the real host). `npm run dev` / `npm run preview` pass
// /api to it. PHP: PHP_BIN, else `php` on PATH. Photos of the collection for local runs: public/api/_private/shirts/
// (ignored by git), or RT_API_SHIRTS.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const php = process.env.PHP_BIN || 'php';
const port = process.env.RT_API_PORT || '8787';
mkdirSync(resolve('.data'), { recursive: true });
const child = spawn(php, ['-S', `127.0.0.1:${port}`, '-t', 'public', 'scripts/php-dev-router.php'], {
  stdio: 'inherit',
  env: {
    RT_API_DB: resolve('.data/dev.sqlite'),
    RT_API_SHIRTS: resolve('public/api/_private/shirts'),
    ...process.env,
    RT_API_DEV: '1',
  },
});
child.on('error', (e) => {
  console.error(`Could not start PHP (${php}): ${e.message}. Install PHP 7.4+ with pdo_sqlite or set PHP_BIN.`);
  process.exit(1);
});
child.on('exit', (code) => process.exit(code ?? 0));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => child.kill());
