# Traceability: requirement → acceptance criterion → test → result (TSIS T6)

Every acceptance criterion from [`requirements.md`](requirements.md) §7 is linked to the test that checks it and to the
result of the last run. Test IDs are `file:line › name`, as Playwright and Vitest print them.

**Run recorded here:** 2026-12-04, commit `380c5ad` (+ this document), Windows 11, Node 24, Playwright 1.65.2, PHP 8.3.
The log of the run, the full numbers and the defects are in [`test-report.md`](test-report.md).

- **Unit / API** (`npm test`, Vitest): 37 of 37 passed. This includes the 10 integration tests of the PHP API, run
  against real `php -S` with SQLite.
- **E2E** (`RT_API_PORT=8788 npx playwright test --project=chromium --project=webkit --project=mobile`):
  - 141 runs: 131 passed, 10 skipped on purpose (see the report), 0 failed.
  - Engines: Chromium, WebKit (Safari engine) and mobile (Chromium with a Pixel 7 profile).
  - Firefox is in the config but does not start on this machine. CI on GitHub runs Chromium on every push.
- **Scripts:** `npm run check:media` (EXIF/GPS and file size), a Playwright LCP/CLS measurement (see AC-12).
- **Re-run 2026-12-05 after the agentic review fixes** ([agentic-review.md](agentic-review.md), log 021): unit / API
  38 of 38 (one new API test, AR-04); e2e the same 141 runs, 131 passed, 10 skipped, 0 failed. Live site after the
  new upload: 56 page loads, 0 problems, no console warnings.

Legend: ✅ passed · ⚠️ partly covered or passed with a reservation · ❌ failed (defect open) · 👤 needs Rodion or another
person (manual).

| AC | Requirements | Test(s) | Kind | Result |
|---|---|---|---|---|
| AC-01 — the navigation reaches all 7 pages | FR-01, NFR-02 | `e2e/content.spec.ts:4 › AC-01: the navigation reaches all 7 pages`; `unit/routing.test.tsx › AC-01: the menu offers all 7 pages` | auto | ✅ 3 engines |
| AC-02 — Education shows KBTU, SITE, Information Systems, year 3, School No. 76 | FR-06 | `e2e/content.spec.ts:13 › AC-02 …`; `e2e/redesign.spec.ts:7 › DEC-31: … UNT result with every subject` | auto | ✅ |
| AC-03 — `/en/music` → Қазақша keeps the page; title and `lang` are Kazakh | FR-02, FR-03, FR-13 | `e2e/i18n.spec.ts:4 › AC-03 …`; `e2e/i18n.spec.ts:26 › FR-02 / FR-13: all 7 pages exist in all 4 languages with their own title`; `unit/routing.test.tsx › AC-03 …`; `unit/languages.test.ts › FR-03: switching keeps the page` | auto | ✅ |
| AC-04 — `/` opens the remembered language | FR-04 | `e2e/i18n.spec.ts:12 › AC-04 …`; `e2e/i18n.spec.ts:18 › FR-04: without a saved choice the browser language is used`; `unit/languages.test.ts › FR-04 …` (4 cases); `unit/routing.test.tsx › AC-04 …` | auto | ✅ |
| AC-05 — no key missing or empty in kk, ru, en, es | NFR-08, NFR-07 | `unit/translations.test.ts` (key parity, non-empty, no `TODO`, Kazakh letters present, title + description per page) | auto | ✅; 👤 Rodion's own read of every language (TSIS T5) is still open |
| AC-06 — Teaching: lessons, rating, reviews with snapshot date, ≥ 2 reviews with first names | FR-08, NFR-04 | `e2e/content.spec.ts:20 › AC-06 / AC-07 …`; `e2e/redesign.spec.ts:159`, `:180` (reviews with and without motion) | auto | ✅ |
| AC-07 — Preply opens in a new tab with `rel="noopener noreferrer"` | FR-08, NFR-06 | `e2e/content.spec.ts:20 › AC-06 / AC-07 …`; `unit/external-link.test.tsx › NFR-06 / AC-07 …` | auto | ✅ |
| AC-08 — on a phone a clip plays inline with controls; nothing autoplays with sound | FR-09, NFR-03 | `e2e/content.spec.ts:53 › AC-09: YouTube loads only after pressing play` (no player and no sound before a tap; runs in the mobile profile too) | auto + 👤 | ⚠️ automated part ✅; playing on a real phone is a manual check for Rodion |
| AC-09 — "Watch full video" opens the YouTube video | FR-09 | `e2e/content.spec.ts:53 › AC-09 …`; `e2e/redesign.spec.ts:18 › Music: own story, one clip, no song list` | auto | ✅ |
| AC-10 — Code: what the platform does, features, stack, role; no student data | FR-07, NFR-04 | `e2e/content.spec.ts:32 › AC-10 …` | auto | ✅ |
| AC-11 — 360 px: no horizontal scroll, menu usable by touch | NFR-01 | `e2e/a11y.spec.ts:25 › AC-11 / NFR-01: no horizontal scroll from 360 to 1920 px, in English and Kazakh` (all pages × 4 widths × 2 languages); the whole suite in the touch profile `mobile` | auto | ✅ (D-03 found and fixed in this run) |
| AC-12 — mid-range phone on 4G: main content visible in < 2.5 s | NFR-05, FR-14 | Playwright measurement of LCP/CLS on the production build, Pixel 5 profile, Lighthouse "slow 4G" (150 ms, 1.6 Mbit/s), CPU × 4, median of 3 (script in the report) | measured | ❌ Home 4.1 s (D-05, open); ⚠️ Education 2.5 s (at the limit); ✅ Music 2.4 s, Contact 2.0 s; CLS ≤ 0.03 everywhere ✅; initial JS 181.5 KB gzip of 200 ✅ |
| AC-13 — reduced motion: no animated hero, instant transitions | FR-14, NFR-03 | `e2e/a11y.spec.ts:37 › AC-13: with reduced motion the intro does not run`; `e2e/redesign.spec.ts:180 › Teaching with reduced motion …` | auto | ✅ (the 3D hero was replaced by the photo intro, DEC-30; the criterion is checked on that intro) |
| AC-14 — keyboard: skip link first, everything reachable with visible focus | NFR-03 | `e2e/a11y.spec.ts:13 › AC-14 …`; menu focus trap in `e2e/redesign.spec.ts:77`; dialog focus in `e2e/auth.spec.ts:76` | auto + 👤 | ✅ Chromium and mobile; skipped in WebKit (Safari's Tab skips links by default); 👤 a full keyboard walk-through is part of the manual test |
| AC-15 — no GPS or camera metadata in any published image | NFR-04 | `npm run check:media` (`scripts/check-media.mjs`, exifr) on `public/media`; in CI on `dist/` | auto | ✅ 8 files, 0 problems |
| AC-16 — Contact: professional links, privacy statement, no phone or address | FR-11, NFR-04 | `e2e/content.spec.ts:40 › AC-16 / DEC-21 …`; `e2e/redesign.spec.ts:192 › Contact (log 012) …` | auto | ✅ |
| AC-17 — unknown route: translated 404 with a link home | FR-12 | `e2e/i18n.spec.ts:40 › AC-17 …`; `unit/routing.test.tsx › AC-17 …` | auto | ✅ |
| AC-18 — visitor on `/en/shirts` is sent to sign in; list and photos answer 401 | FR-18, NFR-10 | `e2e/auth.spec.ts:22 › AC-18 …`; `api/auth-api.test.ts › a visitor is not signed in and cannot see the collection or its photos` | auto | ✅ |
| AC-19 — sign up with valid data → the collection with the shirts | FR-16, FR-18 | `e2e/auth.spec.ts:36 › AC-19 …`; `api/auth-api.test.ts › sign-up returns an HS256 JWT in an httpOnly, SameSite=Strict cookie limited to /api` | auto | ✅ |
| AC-20 — wrong value: the field says what is wrong in the page language and gets focus | FR-16, NFR-03, NFR-08 | `e2e/auth.spec.ts:62 › AC-20 …`; `api/auth-api.test.ts › sign-up checks the name and the password` | auto | ✅ |
| AC-21 — Enter on a shirt opens it; arrows move, Esc closes, focus returns | FR-18, NFR-03 | `e2e/auth.spec.ts:76 › AC-21 …`; `e2e/auth.spec.ts:132 › the room and the grid …` (also a click on a deep shirt in the room opens that shirt, D-01) | auto | ✅ |
| AC-22 — after sign-out the old token does not open the collection | FR-17, NFR-10 | `e2e/auth.spec.ts:92 › AC-22 …`; `api/auth-api.test.ts › logout revokes the token on the server, not just in the browser` | auto | ✅ |
| AC-23 — account deleted with the password, cannot sign in again | FR-19, NFR-11 | `e2e/auth.spec.ts:102 › AC-23 …`; `api/auth-api.test.ts › an account can be deleted with its password, and is gone` | auto | ✅ |
| AC-24 — the menu links to the collection and to sign in | FR-18, NFR-02 | `e2e/auth.spec.ts:114 › AC-24 …`; `e2e/redesign.spec.ts:109 › log 018: after typing on the sign-up pass the menu still opens …` | auto | ✅ |
| AC-25 — forged, tampered, expired, `alg: none`, `HS512`, wrong-issuer token = signed out | FR-17, NFR-10 | `api/auth-api.test.ts › AC-25 …`; `api/auth-api.test.ts › the token opens the account by cookie and by Bearer header` | auto | ✅ |
| AC-26 — five wrong passwords → 429 with `Retry-After`, the same for unknown names | NFR-10 | `api/auth-api.test.ts › AC-26 …` | auto | ✅ |

## Requirements without their own AC

| Requirement | Evidence | Result |
|---|---|---|
| FR-05 Home: intro, photo, entry points | `e2e/redesign.spec.ts:218 › Home (log 010): … four keys that lead into the site`, `:186 › Home: the round sticker opens Contact` | ✅ |
| FR-10 Future: plans | `e2e/i18n.spec.ts:26` (page exists in 4 languages with its title), axe on `/en/future` | ✅ (content check is Rodion's) |
| FR-15 animated transitions that do not block content | `e2e/redesign.spec.ts:51 › every page has its own transition and each one ends on the new page with the curtain gone`; `:133` Music transition | ✅ |
| NFR-03 accessibility (axe) | `e2e/a11y.spec.ts:6` (7 pages) and `e2e/auth.spec.ts:123` (3 account pages): no serious/critical violations, WCAG 2.1 AA tags | ✅ |
| NFR-05 initial JS < 200 KB gzip | `npm run build`: `index-*.js` 181.5 KB gzip | ✅ |
| NFR-06 HTTPS, headers | `public/.htaccess` (redirect, CSP, nosniff, Referrer-Policy, Permissions-Policy); live site: http → https, headers present, no console warning about them (AR-03, log 021) | ✅ checked on https://rodion-t.rf.gd |
| NFR-07 maintainability | CI: lint → type-check → unit + API → build → media check → e2e (`.github/workflows/ci.yml`) | ✅ CI green on `main` |
| NFR-09 compatibility | Chromium, WebKit, mobile profile in Playwright | ⚠️ Firefox only in the config (not on this machine); 👤 real phone |
| NFR-10 rate limits that hold on the real host | `api/auth-api.test.ts › AR-04: sign-ups have one limit for the whole site, whatever X-Forwarded-For says`; live check of how InfinityFree sets the visitor's address (log 021) | ✅ |
| NFR-12 hosting fit | same PHP code on SQLite (tests) and MySQL (host) | ✅ live: sign-up, sign-in and the collection work on InfinityFree MySQL (launch.md) |

## Still open before release

1. **D-05**: Home LCP on a slow phone (AC-12). Options are in the report; Rodion chooses.
2. **Manual test with another person** (TSIS T6, NFR-02): a session where someone else uses the site; defects and
   fixes go to the report. Owner: Rodion.
3. **Checks on the deployed site** (HTTPS, headers, Kazakh letters, all languages and paths): after the InfinityFree
   upload (T8).
4. **Real phone and Firefox** (NFR-09, AC-08).
