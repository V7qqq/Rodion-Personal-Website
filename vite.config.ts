/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static build for InfinityFree (Apache, no Node): everything lands in dist/, deep links work through public/.htaccess.
export default defineConfig({
  plugins: [react()],
  // the accounts API is PHP (public/api, DEC-41): locally it runs under `npm run api` and Vite passes /api to it,
  // keeping the Host header, so the API's same-site Origin check sees the address of the page
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false } } },
  preview: { proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false } } },
  build: { target: 'es2022', assetsInlineLimit: 0, reportCompressedSize: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/unit/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/api/**/*.test.ts'],
  },
});
