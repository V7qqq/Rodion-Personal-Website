import { spawnSync } from 'node:child_process';
import { defineConfig, devices } from '@playwright/test';

// The accounts API (PHP, DEC-41) runs next to the preview when PHP with pdo_sqlite is here (CI installs it);
// without it the account tests skip themselves (tests/e2e/auth.spec.ts).
const php = process.env.PHP_BIN || 'php';
export const HAS_PHP = spawnSync(php, ['-r', 'exit(extension_loaded("pdo_sqlite") ? 0 : 1);']).status === 0;
process.env.RT_E2E_PHP = HAS_PHP ? '1' : '';
// RT_API_PORT=8788 runs the tests' own API (and the preview's proxy to it) beside a dev API on 8787; the servers
// started below inherit it (log 018)
const API_PORT = process.env.RT_API_PORT || '8787';

// E2E runs against the production build served by `vite preview` (closest to InfinityFree's static hosting).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npm run build && npm run preview',
      url: 'http://localhost:4173/en/',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    ...(HAS_PHP
      ? [
          {
            command: 'node scripts/api-dev.mjs',
            url: `http://127.0.0.1:${API_PORT}/api/me.php`,
            reuseExistingServer: !process.env.CI,
            timeout: 30_000,
            // a fresh database per run, one sign-up per test, so the sign-up limit is raised
            env: {
              RT_API_DB: `${process.cwd()}/.data/e2e-${Date.now()}.sqlite`,
              RT_API_SHIRTS: `${process.cwd()}/tests/e2e/fixtures/shirts`,
              RT_API_LIMITS: JSON.stringify({ register_ip: [1000, 3600], register_all: [1000, 3600], login_ip: [1000, 900] }),
            },
          },
        ]
      : []),
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
