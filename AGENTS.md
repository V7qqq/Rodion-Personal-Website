# AGENTS.md — Rodion Personal Website

Instructions for any AI coding agent (Claude Code, Copilot, Cursor, Bolt…) working in this repository.
`CLAUDE.md` imports this file. Human owner and final decision-maker: **Rodion** (KBTU student).

## 1. Scope

A personal website for the KBTU *Software Engineering — TSIS #01* assignment ("Vibe-Coded Personal Website").
The site presents Rodion's education (KBTU, major, previous high school), completed subjects, interests,
achievements, extracurricular activities, projects, future plans, and contact links with a privacy statement.

The grade depends as much on **traceable engineering evidence** as on the site itself. Every change must be
traceable: requirement → design → code → test → review → deployment.

**In scope:** static multi-route site, four languages (kk / ru / en / es), responsive desktop + mobile, a dark cinematic
look with an animated intro, a starry 2D-canvas sky and scroll/page animations (no WebGL, DEC-30), contact by e-mail
revealed on click (DEC-21), automated tests.
Since DEC-41 (Rodion, 2026-12-04): accounts with JWT (open sign-up) and the page "My T-shirt collection", served only
to signed-in users by a small PHP API (`public/api/`) with the host's MySQL.

**Out of scope (deliberate exclusions):** CMS, server-side Node.js, external databases (Neon is not reachable from
InfinityFree), paid services, analytics that track visitors, any personal data in accounts beyond a user name and a
password hash.

## 2. Hard constraints

1. **Hosting = InfinityFree** (Apache + PHP + MySQL, *no Node runtime*, outgoing connections only on ports 80/443/587).
   The build output (`dist/`) is static files plus the PHP API in `dist/api/`, uploaded to `htdocs/`. Deep links work
   through `public/.htaccess` (SPA fallback + HTTPS redirect + security headers). The API's secrets live only in
   `htdocs/api/_inc/config.php` on the server (git-ignored); the collection photos only in `htdocs/api/_private/`.
2. **Four complete languages: Kazakh (`kk`), Russian (`ru`), English (`en`), Spanish (`es`).** kk/ru/en are required by
   TSIS, es was added by Rodion (DEC-19). Every visible string — content, navigation, buttons, form validation messages,
   page `<title>` and meta description — exists in all four.
   A missing key is a failing test, not a warning.
3. **UTF-8 everywhere** and the correct `lang` attribute on `<html>` for the active language.
   Kazakh letters (ә ғ қ ң ө ұ ү һ і) must render on the deployed site.
4. **No private data.** Never add a phone number, home address, grades/GPA (one exception, decided by Rodion: his
   school average and UNT result on Education, DEC-31), ID numbers, documents, or photos of
   other people without consent. Content is classified in `docs/content-inventory.md`; only items marked `public` ship.
5. **No fabricated claims.** Never invent facts about Rodion (achievements, subjects, dates, certificates, skills).
   If content is missing, insert `TODO(rodion): <what is needed>` and keep going; a release is blocked while any TODO
   remains in `src/locales/`.
6. **No secrets in git.** Use `.env` (ignored) + `.env.example`. Public form keys must be documented as public-by-design.
7. **Nothing paid.** Free tiers only (InfinityFree subdomain, free SSL, free form endpoint if used).

## 3. Stack (DEC-02, changed by DEC-30 on 2026-12-03; see `docs/DECISIONS.md`)

| Layer | Choice |
|---|---|
| UI | React 19 + TypeScript |
| Build | Vite (static output in `dist/`) |
| Routing | React Router, language as first path segment: `/kk/…`, `/ru/…`, `/en/…`, `/es/…` |
| Motion | **GSAP** (`gsap`) for the intro, route transitions and scroll-linked effects; CSS transitions for small states (DEC-30) |
| Graphics | Canvas 2D (the sky on Home) and CSS 3D transforms (rooms on Code and the collection). **No WebGL**: Three.js / React Three Fiber were planned (DEC-02) and dropped by DEC-30 |
| Styling | Plain CSS with custom properties for design tokens (dark theme), one CSS file per area; no Tailwind (DEC-30) |
| i18n | **i18next + react-i18next** (DEC-25): JSON resources `src/locales/{kk,ru,en,es}/translation.json`, typed keys, language taken from the URL |
| Accounts (DEC-41) | PHP 7.4+ API in `public/api/`: PDO (MySQL on the host, SQLite locally), JWT HS256 via `hash_hmac`, bcrypt, httpOnly cookie |
| Tests | Vitest + React Testing Library (unit), Vitest + `php -S` (API integration), Playwright + `@axe-core/playwright` (e2e, a11y), Playwright LCP/CLS measurement with Lighthouse's network profile |
| Quality | ESLint + Prettier, GitHub Actions CI (lint → test → build) |

Adding any dependency requires: a reason, its license, and an entry in `docs/TECH-NOTES.md`.
Prefer no dependency over a small one.

## 4. Repository map

```
AGENTS.md            ← you are here (CLAUDE.md imports it)
README.md            ← project overview for humans
docs/
  PLAN.md            ← phases, schedule, ideas, risks (Russian)
  TSIS-CHECKLIST.md  ← every TSIS requirement → owner → artifact → status
  DECISIONS.md       ← decision log (who decided, trade-offs)
  TECH-NOTES.md      ← running notes on every technology used (Russian)
  ai-log/            ← AI exchanges evidence (Rodion's prompts, edited for language, DEC-47 + outcomes)
  requirements.md, content-inventory.md, privacy-ethics.md, CREDITS.md
  design/            ← design-system.md (tokens), architecture.md, uml/*.mmd, wireframes/
  traceability.md, test-report.md, agentic-review.md, launch.md, screenshots/
  (planned) reflection.md — written by Rodion
src/
  locales/           ← {kk,ru,en,es}/translation.json — all text lives here, never in components
  shell/             ← header, menu, language switch, route transitions, env helpers
  home/              ← Home: intro, hero with the canvas sky, keyword pile
  pages/             ← one file per route (+ its CSS)
  components/        ← parts shared by the inner pages
  shirts/            ← the collection: vault (room / grid), viewer, account
  auth/              ← API client and sign-in state
  motion/            ← reveal and text-scramble helpers
  i18n/              ← i18next init, supported languages, URL ↔ language sync, typed resources
scripts/             ← local PHP API runner, media checks
public/              ← static assets, .htaccess, robots.txt
  api/               ← PHP accounts API (DEC-41); _inc/ (code, config, schema) and _private/ (photos) closed to the web
tests/               ← Playwright e2e; api/ = PHP API integration tests; unit/
.claude/settings.json← project plugins (claude-design-skillstack)
skills-lock.json     ← agent skills; restore with `npx skills install`
```

## 5. Commands

| Command | Purpose |
|---|---|
| `npx skills install` | Restore agent skills from `skills-lock.json` |
| `npm install` | Install dependencies |
| `npm run dev` | Local dev server |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run preview` | Serve `dist/` locally (closest to InfinityFree) |
| `npm run api` | Local PHP API on :8787 with SQLite (needs PHP with pdo_sqlite, or `PHP_BIN`); `dev`/`preview` proxy `/api` to it |
| `npm run lint` | ESLint + Prettier check |
| `npm test` | Vitest unit tests (incl. translation completeness) |
| `npm run test:e2e` | Playwright e2e + axe accessibility checks |

## 6. Conventions

- **Content ≠ presentation.** Components get text via `useTranslation()` → `t('page.key')` (react-i18next);
  no hard-coded user-facing strings. Keys are namespaced by page (`home.title`, `music.clip1.alt`).
  English JSON is the source of truth for key types; other languages must have exactly the same keys.
- **Semantic HTML first:** `header/nav/main/section/article/footer`, one `<h1>` per page, labelled form fields,
  `alt` text for every meaningful image (translated), visible focus, full keyboard navigation, skip-link.
- **Motion rules** (use the `60fps-animation`, `accessible-animation` skills):
  animate only `transform` and `opacity`; respect `prefers-reduced-motion` (tiered: reduce, don't break);
  no content hidden behind an animation that might not run.
- **Canvas and 3D-look rules:** the sky canvas and the CSS 3D rooms are decorative (`aria-hidden`), paused when
  off-screen or when the tab is hidden, and still under reduced motion. Text content never depends on them.
  No WebGL without a new decision (DEC-30).
- **Performance budget (mobile):** LCP < 2.5 s, CLS < 0.1, initial JS < 200 KB gzip.
- **Language switching:** available in the header of every page; switching keeps the same page
  (`/ru/education` → `/en/education`); choice is remembered in `localStorage`; `/` redirects by saved choice,
  then by `navigator.language`, else `/en/`.
- **TypeScript strict**, function components, named exports, files in `kebab-case`, components in `PascalCase`.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`), small and meaningful,
  reference IDs when relevant (`feat(i18n): language switcher (FR-03, US-02)`).
- **Licenses:** every reused asset/component (fonts, icons, models, textures, code snippets) is listed with source and
  license in `docs/CREDITS.md`. Only free-to-use licenses.

## 7. AI workflow rules (TSIS T7 — mandatory)

1. **Log meaningful exchanges** in `docs/ai-log/` (planning, implementation, testing, debugging, refactoring, review):
   Rodion's prompt in edited wording (typos, slang and rude words fixed; meaning, order, links and commands kept,
   DEC-47; prompts to subagents verbatim), tool + model, date, what output was used, problems found, what Rodion changed, how it was verified.
2. **Keep `docs/TECH-NOTES.md` current:** whenever a new technology, library, tool, or technique is introduced,
   add or update its entry in the same commit.
3. **Record decisions** in `docs/DECISIONS.md` with who decided. Rodion decides; the agent proposes with trade-offs.
4. **Human-verification:** the agent never marks a TSIS item done on its own claim. Items that only a human can do
   (user testing with another person, translation review, InfinityFree account, teacher checkpoints, reflection)
   are owned by Rodion in `docs/TSIS-CHECKLIST.md`.
5. **Agentic review** findings go to `docs/agentic-review.md` as accepted / corrected / rejected with reasons.

## 8. Acceptance criteria (Definition of Done, from TSIS)

- [ ] Public site opens over **HTTPS** on the InfinityFree subdomain; no broken essential links or missing assets.
- [ ] Kazakh, Russian, English (and Spanish) content is complete, consistent and usable on desktop and mobile.
- [ ] Language can be switched from every main page without getting lost.
- [ ] Required content present: home + intro + language selector; education (KBTU, major, high school);
      subjects/portfolio; hobbies, achievements, extracurricular; projects/evidence; future plans;
      contact/professional links + privacy statement.
- [ ] Accessible navigation, meaningful page titles, alt text, responsive layout.
- [ ] ≥ 8 FR, ≥ 6 NFR, ≥ 6 user stories with Given/When/Then, stable IDs (FR-xx, NFR-xx, US-xx, AC-xx).
- [ ] Traceability table maps every AC to a test and result; ≥ 12 executed tests; manual test with another person.
- [ ] ≥ 6 logged AI exchanges; agentic review with ≥ 3 accepted, 1 corrected, 1 rejected suggestion.
- [ ] Release tagged; public URL, final commit, launch date, screenshots and limitations recorded.
