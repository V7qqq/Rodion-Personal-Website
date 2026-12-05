# Test report (TSIS T6)

What was tested, how, with what result, and which defects were found and fixed. Each criterion is mapped to its
test in [`traceability.md`](traceability.md).

## 1. Test run of 2026-12-04

| | |
|---|---|
| Commit | `380c5ad` (pushed to `main`) |
| Machine | Windows 11, Node 24, PHP 8.3 (`PHP_BIN`), Playwright 1.65.2 |
| Who ran it | Claude Code (Opus 5.5) on Rodion's machine; Rodion reviews this report |

| Suite | Command | Tests | Result |
|---|---|---|---|
| Lint + format | `npm run lint` | ESLint + Prettier | ✅ clean |
| Type-check + build | `npm run build` | `tsc` strict + Vite | ✅; initial JS 181.5 KB gzip (budget 200) |
| Unit | `npm test` | 27: languages and routing, translations (key parity, no TODO, Kazakh letters, title + description per page), external links, sticker physics | ✅ 27/27 |
| API integration | `npm test` (`tests/api`, real `php -S` + SQLite) | 10: 401 for visitors, sign-up rules, JWT cookie flags, cookie and Bearer, forged/expired/`alg` tokens, the collection in order, rate limit, logout revokes, CSRF (JSON only, same site), delete account | ✅ 10/10 |
| E2E | `RT_API_PORT=8788 npx playwright test --project=chromium --project=webkit --project=mobile` | 47 tests × 3 engines = 141 runs | ✅ 131 passed, 10 skipped, 0 failed |
| Media | `npm run check:media` | every published image: no GPS/camera metadata, < 10 MB | ✅ 8 files, 0 problems |
| Performance | Playwright LCP/CLS script (§4) | 4 pages × 3 runs on a throttled phone | ❌ Home LCP 4.1 s (D-05); others ✅/⚠️ |
| CI | GitHub Actions on every push | lint → test → build → media → e2e (Chromium) | ✅ green on `main` |

**The 10 skipped runs are on purpose:**
- WebKit skips the Tab walk test: in Safari, Tab skips links unless a system setting is on.
- Four checks run only in desktop Chromium and are skipped in WebKit and mobile (8 runs): the transitions, the menu,
  the menu after sign-up and the Music canvas.
- The zoom-ratio check runs only in Chromium engines and is skipped in WebKit (1 run).

**Coverage by TSIS area** (TSIS asks for ≥ 12 executed tests): navigation (AC-01, AC-24); languages (AC-03…05,
FR-02/13, 4 languages); responsive (AC-11 at 360/768/1280/1920 in en and kk, mobile profile); links (AC-07, AC-09,
AC-17); forms (AC-19, AC-20, sign-up rules in the API); accessibility (axe on 10 pages, AC-13, AC-14); browsers
(Chromium, WebKit, mobile); errors (404, 401, 429, wrong token, network error message); security (AC-22…26, CSRF,
cookie flags); privacy (AC-15, AC-16). Still open: the deployed site (T8) and the manual test with another person.

## 2. Defects found and fixed in this round (log 018)

| # | Found by | Defect | Cause | Fix | Regression test |
|---|---|---|---|---|---|
| D-01 | Rodion (manual) | In the room view a click on a shirt opened a different shirt | The list `.vlist` is a flat plane at depth 0 in the 3D scene; it caught every click meant for shirts hanging deeper, and the click reached the nearest shirt | `pointer-events: none` on the 3D containers, `auto` on the shirt buttons | `e2e/auth.spec.ts:132` clicks the deepest shirt and expects "04 / 04" |
| D-02 | Rodion (manual) | After sign-up the menu "breaks", later interactions lag; the loop was drawn round Home; the preview froze | Not reproducible headless. Likely load: five 125 × 160 vmax band layers kept on the GPU, the page under the menu still animating, a never-ending SVG animation on the pass; focus moved to the first link drew the loop | Bands hidden once the menu covers the screen; page under the menu hidden; SVG waves removed; with a mouse, focus goes to the menu itself | `e2e/redesign.spec.ts:77` and `:109` (menu after typing on the sign-up pass, navigation, menu again) |
| D-03 | Automated (AC-11) | The new UNT answer sheet was 55 px wider than a 360 px screen and 31 px wider at 768 px | 25 bubbles in a row with fixed size | Bubbles go under the subject name below 1024 px; their size follows the screen width | `e2e/a11y.spec.ts:25` |
| D-04 | Rodion (manual) | The tail of "g" in "Sign up" was cut | Title lines clip at 0.86em + 0.26em, the tail of Oswald's g reaches ~1.1em: 0.02em to spare, lost in Chrome on Windows | Room under each line 0.36em | measured with Playwright (line box vs glyph); visual check by Rodion |
| D-06 | AI (Rodion's screenshot) | `?next=/en/shirts` of the sign-in page followed the visitor to every next page | The page transition kept the whole query string | Only the review switches `?motion=` and `?intro=` are kept | covered by the auth tests that pass through `?next=` |
| D-07 | Automated (DEC-31 test) | The UNT test expected 5 rows | The sheet has a "Total" row | Test updated to 6 rows and "125 / 140" | `e2e/redesign.spec.ts:7` |

## 3. Defects open

| # | Defect | Evidence | Options (Rodion decides) |
|---|---|---|---|
| D-05 | Home LCP 4.1 s on a throttled phone, criterion AC-12 < 2.5 s | §4. The LCP element is the park photo inside the R of the intro (`me-park.webp`, 140 KB, 1020 px). The script draws it only after the main JS (181.5 KB gzip) is loaded and run, and the slow CPU needs about a second just for that | (a) a 640 px copy of the photo for phones (~50 KB); (b) start loading the photo from the HTML on Home only; (c) show the static photo first and let the intro animate over it, so the photo counts as the first paint. The first two do not change the look; (c) changes the start of the intro |
| D-08 | Firefox is not tested | the Firefox build does not start on this machine | run Firefox in CI, or Rodion checks it by hand |

## 4. Performance measurement (AC-12, NFR-05)

The production build (`vite preview`) was opened in Playwright Chromium:
- Pixel 5 profile;
- network like Lighthouse's "slow 4G": 150 ms round trip, 1.6 Mbit/s down;
- CPU slowed down 4×.

LCP and CLS were read with `PerformanceObserver`. Each page was loaded three times; the table shows the median run.

| Page | LCP | LCP element | CLS |
|---|---|---|---|
| `/en/` | 4108 ms ❌ | the park photo in the R of the intro | 0.010 ✅ |
| `/kk/education` | 2512 ms ⚠️ | the lede paragraph | 0.029 ✅ |
| `/ru/music` | 2380 ms ✅ | the story paragraph | 0.006 ✅ |
| `/en/contact` | 1960 ms ✅ | the turning text of the rings | 0.004 ✅ |

This is a lab measurement with Lighthouse's network numbers. An ordinary 4G connection is faster, so a real phone
will usually do better. Lighthouse itself was not run: adding it means a new dependency, which needs Rodion's
approval (AGENTS.md §3).

## 5. Lessons for running the tests

- Playwright **reuses** a server already on port 4173 or 8787. If a dev API with real photos is running on 8787, run
  the e2e with `RT_API_PORT=8788`: the tests then start their own API with a fresh database. Also stop any
  `vite preview` that was started by hand: its proxy still points to 8787. In this run, a preview left running by
  hand caused 18 false failures before it was stopped.
- After editing many files at once, the dev server once served an empty module. A restart fixed it.

## 6. Still to do (owners)

| What | Owner |
|---|---|
| Manual test with at least one other person: tasks, notes, defects, fixes (TSIS T6) | 👤 Rodion |
| Read every language himself (TSIS T5) | 👤 Rodion |
| Decide D-05 | 👤 Rodion, then 🤖 implements |
| Test the deployed site: HTTPS, headers, all languages and paths, Kazakh letters, sign-up with MySQL | 👤+🤖 after the upload (T8) |
