# T7 — Agentic review

| | |
|---|---|
| Date | 2026-12-05 |
| Reviewer | Claude Code (desktop), model Claude Opus 5.5, asked by Rodion ("Yes, start") |
| Code reviewed | `main` at `8397446` (the build on https://rodion-t.rf.gd is from `c31d00e`, same app code) |
| Areas | requirements coverage, security, accessibility, maintainability |
| Who decides | Rodion: accept / correct / reject for every finding (AGENTS.md §7.5). The AI only proposes |
| AI log | [ai-log/021-agentic-review.md](ai-log/021-agentic-review.md) |

## How the review was done

1. Read every file of the PHP API (`public/api/*.php`, `_inc/bootstrap.php`, `_inc/shirts.php`) and the three
   `.htaccess` files.
2. Compared `docs/requirements.md` (FR, NFR, AC), `AGENTS.md`, `README.md`, `docs/design/architecture.md` and
   `docs/DECISIONS.md` with the code and `package.json`.
3. Looked at the accessibility code: skip link, menu, focus after a page change, forms, image `alt`.
4. Ran a new check on the live site: every console message (not only JS errors) on 6 pages in 4 languages
   (script `console.mjs`, Playwright, Chrome).

## Findings

| ID | Area | Finding (short) | AI recommendation | Rodion's decision |
|---|---|---|---|---|
| AR-01 | Requirements, maintainability | Docs still describe React Three Fiber, Tailwind and Motion, but the site uses none of them | accept | ✅ accepted |
| AR-02 | Traceability | `DECISIONS.md` table does not match its sections (DEC-29, DEC-30) and misses 15 decisions | accept | ✅ accepted |
| AR-03 | Security headers | `Permissions-Policy` has the dead feature `interest-cohort`: a console warning on every page | accept | ✅ accepted |
| AR-04 | Security | Per-IP limits trust `REMOTE_ADDR`; behind the host's front server it may be one address for everybody | accept (check first) | ✏️ corrected: the check proved the guess wrong, Rodion chose a new fix |
| AR-05 | Security | CSP allows `style-src 'unsafe-inline'` | reject for this release | ❌ rejected |
| AR-06 | Localization | The `<noscript>` text is only in English | accept | ✅ accepted |
| AR-07 | Performance, hosting | A visitor who opens the collection makes a request that always ends in 401 | accept | ✅ accepted |
| AR-08 | Maintainability | `shirts.tsx` is 515 lines with 4 components | reject for this release | ✏️ corrected: Rodion overruled the AI, split all four now |

### AR-01 — the stack in the docs is old

- **Finding.** DEC-30 replaced React Three Fiber, Motion and Tailwind with GSAP, plain CSS and a 2D canvas, and said
  "update AGENTS.md after confirmation". This was never done. `package.json` has only gsap, i18next, react, react-dom,
  react-i18next and react-router.
- **Evidence.** `AGENTS.md:52-54` (3D, Motion, Tailwind), `AGENTS.md:81` (`three/` folder), `AGENTS.md:117-119`
  (3D rules); `README.md:14`, `README.md:20-21`; `docs/design/architecture.md:58`, `:92`, `:217-241`;
  `docs/requirements.md:83` (FR-14 "3D hero"), `:136` (AC-12), `:140` (AC-13), `:173` (B-01 Tailwind), `:180` (B-08).
- **Why it matters.** An AI agent reads `AGENTS.md` first and would add a library the site does not use. The teacher
  reading the README sees a stack that is not there.
- **Proposal.** Rewrite the stack table, the repo map and the 3D rules in `AGENTS.md`; fix the README; mark the 3D
  parts of `architecture.md` as replaced by DEC-30; reword FR-14, AC-12, AC-13 the way DEC-30 already reads them
  ("animated hero with a static version under reduced motion"); note B-01 and B-08 as changed.

### AR-02 — the decision table and the decision sections disagree

- **Finding.** In the table, DEC-29 is "brand colours of the branches" and DEC-30 is "the R logo", but the sections
  DEC-29 and DEC-30 are "page content and clean commit history" and "the T4 stack". Every other file uses the section
  meaning. The table has 34 rows, the file has 49 sections: DEC-31…40 and DEC-42…46 are missing from the table.
- **Evidence.** `docs/DECISIONS.md:36-37` vs `:193`, `:205`; references in `src/components/links.ts:1`,
  `docs/CREDITS.md:14`, `docs/traceability.md:34` all use the section meaning.
- **Proposal.** Make the table one row per section with the same ID, title, who decided and status. The two decisions
  that only exist as table rows (brand colours, R logo) get new IDs DEC-50 and DEC-51 with a short section each.
  Old IDs are not renumbered, so links in logs stay right.

### AR-03 — dead feature in Permissions-Policy

- **Finding.** `interest-cohort` (Google FLoC) was removed from Chrome in 2022. Chrome now prints
  "Error with Permissions-Policy header: Unrecognized feature: 'interest-cohort'" on every page.
- **Evidence.** `public/.htaccess:30`. Live site, 2026-12-05: the warning came 7 times on 7 page loads. Our launch
  check (`live.mjs`) only listened to JS errors, so it did not see this.
- **Proposal.** Remove `interest-cohort=()`, keep camera, microphone and geolocation. Make the live check report
  console warnings too.

### AR-04 — per-IP limits behind the host's front server

- **Finding.** `rt_ip_key()` uses `REMOTE_ADDR` only, which is right when PHP sees the visitor's address. InfinityFree
  has a front layer (the anti-bot check runs before our site). If PHP sees that layer's address instead, all visitors
  share one counter: **5 sign-ups per hour and 10 failed logins per 15 minutes for the whole site**. A teacher could
  then get "too many attempts" on the first try.
- **Evidence.** `public/api/_inc/bootstrap.php:281-284`, limits `:26-29`. Not checked on the live host yet.
- **Proposal.** Check once with a temporary script that prints only "public / private address" and "is there an
  X-Forwarded-For header" (no IP values), then delete it. If the address is shared: raise the two limits in
  `config.php` on the server (the code already reads `limits` from it). `X-Forwarded-For` is not trusted: anyone can
  write it.
- **What the check showed (2026-12-05, live host).** Three temporary scripts printed only yes/no facts, no addresses,
  and were deleted right after:

  | Request | `REMOTE_ADDR` | Meaning |
  |---|---|---|
  | normal | public, not the server's network; `X-Forwarded-For` has 1 entry equal to it | every visitor has their own address: the AI's guess "one address for everybody" was **wrong** |
  | with a made-up `X-Forwarded-For` | **equals the made-up value**, and so does `X-Real-IP` | the front server passes the visitor's own header through; anyone can pick their "address" |
  | with a made-up `X-Real-IP` | the real one | only `X-Forwarded-For` is taken from the visitor |

  So the real problem is the other way round: per-IP limits on this host can be dodged with one header. The limit per
  account name (5 failed sign-ins in 15 minutes) still holds, because it does not use the address.
- **Rodion's decision (correction).** Add one limit for the whole site: at most 20 new accounts an hour, on top of the
  per-IP limit, and write the limitation in `launch.md`. Not done: a site-wide limit on sign-ins (anyone could then lock
  everybody out).

### AR-05 — `'unsafe-inline'` in style-src

- **Finding.** The CSP allows inline styles. Our code has no `<style>` tags and no `dangerouslySetInnerHTML`; React
  and GSAP set styles through the DOM, which CSP does not block. So it might be possible to remove it.
- **Evidence.** `public/.htaccess:33`.
- **Why not now.** The gain is small: scripts are already `'self'` only and the site never puts user text into HTML.
  The risk is a broken look on some page that only shows on the real host (the dev server does not send these
  headers), one day before the deadline.
- **Proposal.** Keep it for v1.0.0, write it in the limitations, try it after the submission.

### AR-06 — `<noscript>` only in English

- **Finding.** Without JavaScript the page shows one English sentence and English links, even on `/kk/…`. AGENTS.md
  hard rule 2: every visible string exists in all four languages.
- **Evidence.** `index.html:13-17`.
- **Proposal.** One short line in each of the four languages ("This site needs JavaScript") and links to the four
  home pages with their own names (Қазақша, Русский, English, Español), each with `lang`.

### AR-07 — a request that always fails for visitors

- **Finding.** The collection page asks `shirts.php` first and goes to sign-in only after the 401. For a visitor who
  never signed in on this device the app already knows the answer (`rt_auth` hint in `auth.tsx`), but it still makes
  the request. On the live site this is a red "401 (Unauthorized)" in the console and one more hit against the free
  host's daily limit.
- **Evidence.** `src/pages/shirts.tsx:458-476`, `src/auth/auth.tsx:5-8`; live console check: 1 error on `/en/shirts`.
- **Proposal.** When the auth state is known and there is no user, go to sign-in with `?next=` at once. The server
  check stays as it is for everyone else.

### AR-08 — `shirts.tsx` is large

- **Finding.** 515 lines with four components: `Vault` (the wall of photos), `Viewer` (one photo), `Account` (sign
  out, delete account), `ShirtsPage`. The account part has nothing to do with photos.
- **Evidence.** `src/pages/shirts.tsx:93`, `:304`, `:380`, `:446`.
- **Why not now.** A pure move of code gives the visitor nothing, and every change before the deadline needs the full
  test run and a new upload.
- **Proposal.** After the submission, move `Account` to its own file first.
- **Rodion's decision (correction).** Split all four now. Done in `src/shirts/`: `vault.tsx` (room and grid),
  `vault-layout.ts` (the two layouts in pixels, no React), `viewer.tsx`, `account.tsx`, `shirt-name.ts` (the name of a
  shirt, which `Vault` and `Viewer` used to compute twice); `src/pages/shirts.tsx` is now 98 lines. The code was moved
  line by line by a script, then only imports and the shared name were changed.

## What was checked and looks fine

| Area | What we saw |
|---|---|
| SQL | Every query is a prepared statement with `?` |
| Passwords | bcrypt (`password_hash`), rehash on login, a dummy check for unknown names so timing does not tell if a name exists |
| JWT | HS256 only, compared with `hash_equals`; `exp`, `iat`, `iss`, `sub` checked; sign-out raises `token_version`, so old tokens die |
| CSRF | POST only, JSON only, `Origin` must be our host, cookie `SameSite=Strict`, path `/api` |
| Private files | `_inc/` and `_private/` closed by `.htaccess`; 403 checked on the live site |
| Photo endpoint | serves only names from the list, image extensions only, no `..` |
| Keyboard | skip link, menu keeps focus inside and closes on Escape, focus moves to `#main` after a page change |
| Forms | labels, `aria-invalid`, `aria-describedby`, errors in `role="alert"`, focus goes to the first wrong field |
| Images | on the wall each photo is inside a button named "Open …" (so the image itself has `alt=""`); the opened photo has its name as `alt` |

## Result

| Decision | Count | Findings |
|---|---|---|
| ✅ accepted as proposed | 5 | AR-01, AR-02, AR-03, AR-06, AR-07 |
| ✏️ corrected | 2 | AR-04 (the live check proved the AI's guess wrong; Rodion chose a different fix), AR-08 (Rodion changed the AI's advice: not later, now; all four parts, not one) |
| ❌ rejected | 1 | AR-05 (risk of a broken look on the live host the day before the deadline, small gain) |

### What was changed

| ID | Change | Files | How it was checked |
|---|---|---|---|
| AR-01 | Stack table, repo map, 3D rules and commands note rewritten; README stack; "what changed after v0.1" note in the architecture; FR-14, AC-12, AC-13, B-01, B-08 reworded as DEC-30 reads them; DEC-02 row notes DEC-30 | `AGENTS.md`, `README.md`, `docs/design/architecture.md`, `docs/requirements.md`, `docs/DECISIONS.md` | `grep` for R3F / Tailwind / `motion/react` in AGENTS.md and README: only "dropped by DEC-30" left |
| AR-02 | One row per section (51 = 51); brand colours and the R logo became DEC-50 and DEC-51 with sections; no old ID renumbered | `docs/DECISIONS.md` | a script compares the IDs of the rows and the sections |
| AR-03 | `interest-cohort=()` removed; the live check now also fails on console warnings | `public/.htaccess` | live site: no console warnings on 56 page loads |
| AR-04 | `register_all`: 20 sign-ups an hour for the whole site; comment on `REMOTE_ADDR` on this host; limitation in `launch.md` | `public/api/_inc/bootstrap.php`, `public/api/register.php`, `docs/launch.md` | new API test: sign-ups with a new `X-Forwarded-For` every time still hit 429 (and it fails when the limit is taken away) |
| AR-06 | One line in each language with a link to its home page; the old Telegram link removed (Rodion took Telegram off the site, DEC-36) | `index.html` | live site: `<noscript>` has `kk`, `ru`, `en`, `es`, no `t.me` |
| AR-07 | A visitor nobody signed in as on this device goes to sign-in without a request | `src/pages/shirts.tsx`, `tests/e2e/auth.spec.ts` | e2e AC-18 now also checks that the page asks the API nothing; live site: 0 API requests, lands on `/en/login?next=%2Fen%2Fshirts` |
| AR-08 | Split into `src/shirts/` (see above) | `src/pages/shirts.tsx`, `src/shirts/*` | type-check, lint, all account e2e tests (AC-19…AC-24, axe, room ⇄ grid) in Chromium, WebKit and mobile |

Test runs after the fixes: lint and type-check clean; unit / API 38 of 38; e2e 141 runs, 131 passed, 10 skipped on
purpose, 0 failed (Firefox does not start on this machine, D-08). The site was uploaded again and checked live:
56 page loads, 0 problems, 0 console warnings.

### Not done, on purpose

- AR-05: `'unsafe-inline'` stays in `style-src` for v1.0.0 (limitation; try after the submission).
- A site-wide limit on failed sign-ins: it would let anyone lock every user out.
