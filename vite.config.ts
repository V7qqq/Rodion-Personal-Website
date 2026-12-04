/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// the port of the local PHP API: 8787, or RT_API_PORT (e2e can run beside a dev API that is already running, log 018)
const api = `http://127.0.0.1:${process.env.RT_API_PORT || '8787'}`;

// Static build for InfinityFree (Apache, no Node): everything lands in dist/, deep links work through public/.htaccess.
export default defineConfig({
  plugins: [react()],
  // the accounts API is PHP (public/api, DEC-41): locally it runs under `npm run api` and Vite passes /api to it,
  // keeping the Host header, so the API's same-site Origin check sees the address of the page
  server: { proxy: { '/api': { target: api, changeOrigin: false } } },
  preview: { proxy: { '/api': { target: api, changeOrigin: false } } },
  build: { target: 'es2022', assetsInlineLimit: 0, reportCompressedSize: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/unit/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/api/**/*.test.ts'],
  },
});
