# 005 — T4: первая версия сайта из требований и дизайна (два агента)

| | |
|---|---|
| Дата | 2026-12-03 |
| Инструмент / модель | Claude Code (desktop app) / Claude Opus 5.5; 2 субагента `general-purpose` (та же модель) |
| Этап | implementation (T4), частично testing |
| Коммиты | `5b9714e` каркас; дальше — коммиты этого лога (см. `git log`) |

## Промпт Родиона

Перед этим (после сдачи черновика) Родион написал «Возьми документ и давай дальше работать по нему» и «Отправь изменения на GitHub».
Промпт, с которого началась генерация сайта:

```text
Убери себя из контрибьюторов, раздели задачу между двумя агентами (как тебе удобнее) и продолжай T4.
```

## Контекст, который получили агенты (context engineering)

`AGENTS.md` (правила проекта), `docs/requirements.md` (FR/NFR/AC), `docs/design/architecture.md`,
`docs/content-inventory.md` (только `public`), `docs/DECISIONS.md`, утверждённый черновик
`docs/design/prototype/draft-1.html` и каркас из коммита `5b9714e`. У каждого агента свой список файлов, которые
можно менять, и список запрещённых: так два агента работали в одной папке одновременно и не мешали друг другу.

## Как ИИ разделил работу

1. **Основная сессия (сама):** каркас — Vite + React 19 + TypeScript strict, React Router `/:lang/…`, i18next с
   4 языками, `RootRedirect` (сохранённый язык → язык браузера → en), `LanguageLayout` (`<html lang>`, заголовок,
   описание, `localStorage`), шрифты и токены из черновика, конвейер картинок (WebP без метаданных), проверка EXIF.
   Пока агенты работали: unit-тесты, e2e (Playwright + axe), `.htaccess`, CI, документы.
2. **Агент 1 «оболочка и главная»:** шапка, меню, переход-шторка, интро, главная, футер RODION, 404.
3. **Агент 2 «страницы и контент»:** Education, Teaching, Code, Music, Future, Contact и все их тексты на kk/ru/en/es.

### Точный промпт агенту 1 (дословно)

```text
You are implementing part of TSIS T4 for Rodion's personal website (KBTU student). Repo: C:\Users\Jla33\Desktop\software website\code (Windows; Bash tool is Git Bash). Read AGENTS.md first (hard constraints, conventions, motion rules). A second agent works IN THE SAME FOLDER at the same time on the inner pages, so stay strictly inside your files.

GOAL: port the approved motion draft's SHELL and HOME page into the React app, faithfully (same look, same motion), as clean React + TypeScript.
- Approved draft (single file, the design Rodion approved prompt by prompt): docs/design/prototype/draft-1.html (~1300 lines: CSS at the top, HTML, then one script). Read the parts you port carefully.
- Requirements: docs/requirements.md (FR-01, FR-03, FR-05, FR-12, FR-15, NFR-01..03, NFR-05, AC-01, AC-03, AC-11..14, AC-17). Architecture: docs/design/architecture.md.
- Scaffold already exists (commit 5b9714e). Read: src/app.tsx, src/i18n/languages.ts, src/shell/*.tsx, src/shell/theme.ts, src/motion/{scramble,use-reduced-motion,use-reveal}.ts, src/media.ts, src/styles/base.css, src/locales/en/translation.json.

YOU OWN (create/edit only these): src/shell/** (header, footer, language-layout, app-link, nav-context, root-redirect, theme, plus new files), src/home/** (new folder for home pieces), src/pages/home.tsx, src/pages/not-found.tsx, and new CSS files you import from your own components (e.g. src/shell/shell.css, src/home/home.css).
DO NOT EDIT: src/locales/** (owned by the other agent), src/pages/{education,teaching,code,music,future,contact}.tsx, src/i18n/**, src/app.tsx, src/styles/base.css, src/motion/**, src/media.ts, package.json (no new dependencies), docs/**. Do not commit, do not push, do not run git commands that change state.

PORT FROM THE DRAFT:
1. Header (#hdr): brand = drawn R mark (three stroke paths: stem study-blue, bowl teach-pink, leg code-teal; shapeR() measures Oswald SemiBold stem/bar thickness on a canvas and reshapes the paths — port it as a hook/util) + "Rodion"; language switcher (4 buttons, aria-pressed, switching keeps the page: navigate(swapLang(pathname, l)); the draft scrambles visible labels on switch — optional); Menu button with the two-line icon; header backdrop when scrolled.
2. Full-screen menu (#menu): circle clip-path open/close from the button (GSAP, expo), staggered link reveal, links to all 7 pages (AppLink), aria-current="page" on the current one, Escape closes, focus moves into the menu and is trapped while open, returns to the button on close; hover dims the others; photo preview (#mprev) on desktop only: two stacked layers crossfading, photos per page cycling every 0.9 s while hovered, tinted with the page colour, preload on first open. Use media('…') with these files in public/media: home [me-classroom.webp, me-park.webp]; education [kbtu-building.webp, school-76.webp, me-laptop.webp]; teaching [preply-banner.webp, platform-lesson.webp]; code [platform-lesson.webp, beebo-board.webp]; music [the draft's amber gradient]; future [me-laptop.webp, violet gradient]; contact [me-park.webp, light gradient].
3. Page transitions: the draft's "curtain" (five columns sweep in with the page title, the page swaps, columns leave) + accent/glow tween per branch (theme.ts). Implement as a provider of NavContext (src/shell/nav-context.tsx): go(path) plays the curtain, navigates in the middle, then reveals; with reduced motion navigate instantly. Scroll to top on page change; move focus to <main> after navigation (a11y). LanguageLayout already sets title/description/lang/accent — you may change it but keep that behaviour.
4. Home page: preloader 0→100 counting real font+image loads (min ~1.1 s, max 4 s), then the intro: roles field in 4 languages sliding together (with the hidden "student please close your laptops" line), the R drawn stroke by stroke, opening as a window onto me-park.webp, widening, then shrinking into the hero name; skip button; ?intro=0 skips. Then hero: blurred photo me-classroom.webp behind (focus pulls in after the intro, slight pointer parallax), star sky canvas (2D, paused off-screen/hidden tab), name "R"+ODION with the drawn R fitted to Oswald cap height and baseline (fitHeroR), tagline (scrambles in), four code lanes (study/teach/code/play → education/teaching/code/music) with hover shrink + caret + typed code and click-finishes-then-navigates (use the NavContext go()), teaser link "Grow as a programmer / and as a teacher." → future, ink footer: giant RODION whose letters change ink on hover with the SVG displacement filter wobble (#inkF, scale 48→0) and idle changes every 1.5 s (not while scrolling), width per letter and word height LOCKED after measuring in the plain font (the page must not change height — this was a bug Rodion reported), only the letters are the link to contact (pointer-events), the orange Telegram sticker above the word (not overlapping letters), rotating text from i18n, magnet to cursor, opens https://t.me/V7qq1 in a new tab (rel noopener noreferrer). Run the intro only once per page load on Home (not when navigating back to Home); offer "Replay intro" in the footer only on Home.
5. Footer (every page): footerNote, privacy link (AppLink to contact), repo link (ExternalLink) — keys exist.
6. 404 page (not-found.tsx): style it in the draft's language (big title in accent, text, link home).
Drop the draft-only "Эффекты (черновик)" panel and its flags; keep every effect on.

RULES: TypeScript strict, function components, named exports, kebab-case files. All visible text via useTranslation() t('…') with keys that ALREADY exist in src/locales/en/translation.json (common.*, home.*, notFound.*, meta.*). The intro role words and the lane code strings may stay as data constants (they are decorative / code; mark decorative parts aria-hidden). If you truly need a new key, DO NOT edit locales: list it in your final report with en/ru/kk/es text. GSAP: import { gsap } from 'gsap'. Clean up every listener, timeline, interval, observer and rAF on unmount (React StrictMode mounts twice in dev). Animate transform/opacity (the ink filter is the approved exception). Reduced motion (prefersReducedMotion / useReducedMotion, also ?motion=reduce): no intro, no curtain, no idle letter changes, static sky; small/touch (isSmallOrTouch): no cursor effects, lanes open on tap then navigate. Semantic HTML: header/nav/main/footer, exactly one h1 per page (home h1 = the name with aria-label), skip link first in tab order, visible focus, keyboard reachable menu. No horizontal scroll from 360 px to 1920 px. Kazakh labels are long: check kk.

VERIFY before you finish: `npx tsc -p tsconfig.json`, `npx eslint src`, `npm run build` all pass (the other agent's files may be mid-edit; if their file breaks tsc, say so, don't fix it). If you can, run `npx vite --port 5173 --strictPort` in the background and check in a browser tab you create yourself (do not close or navigate tabs you did not create) at 1440×900 and 375×812: /en/, /kk/, menu, a transition, ink footer, 404 at /en/nope; stop the server afterwards.

FINAL REPORT (short, plain): files created/changed; what from the draft is ported and anything left out or changed and why; new i18n keys needed (with 4 languages); how you verified; known issues.
```

### Точный промпт агенту 2 (дословно)

```text
You are implementing part of TSIS T4 for Rodion's personal website (KBTU student). Repo: C:\Users\Jla33\Desktop\software website\code (Windows; Bash tool is Git Bash). Read AGENTS.md first (hard constraints: no fabricated facts, no private data, 4 complete languages, UTF-8). A second agent works IN THE SAME FOLDER at the same time on the shell/home, so stay strictly inside your files.

GOAL: build the six inner pages — Education, Teaching, Code, Music, Future, Contact — from the approved motion draft, with all their text in Kazakh, Russian, English and Spanish.
- Approved draft (the design Rodion approved prompt by prompt, incl. content he gave in prompt 18): docs/design/prototype/draft-1.html — the <section class="page" data-page="…"> blocks, their CSS (search "inner pages", "subjects", "code", "music", "odometer", "reading line", "tilt", "future / contact") and their scripts (wheel, odo, reader, tilt, inkPrime/inkReveal, velo, project scramble, typeTerm, video facade, MAIL/email reveal, KBTU fill).
- Facts: docs/content-inventory.md (ONLY items classed public; never invent anything — if a fact is missing, leave it out; do not add TODO text to locales), docs/requirements.md (FR-06..FR-11, AC-02, AC-06, AC-07, AC-08/09 adapted, AC-10, AC-16), docs/DECISIONS.md (DEC-20, DEC-21, DEC-24, DEC-29), docs/privacy-ethics.md.
- Scaffold (commit 5b9714e): read src/app.tsx, src/i18n/languages.ts, src/shell/app-link.tsx, src/shell/external-link.tsx, src/motion/{scramble,use-reduced-motion,use-reveal}.ts, src/media.ts, src/styles/base.css (shared classes .inner .ptitle .ln .rv .fx .lede .two .facts .shot figure already there), src/locales/*/translation.json, src/pages/education.tsx (placeholder pattern).

YOU OWN (create/edit only these): src/pages/{education,teaching,code,music,future,contact}.tsx, src/components/** (reusable pieces: Figure/InkReveal photo, Tilt, Odometer, SubjectsWheel, VideoFacade, EmailReveal, ReviewQuote, Marquee, etc.) with their CSS files (e.g. src/components/*.css, src/pages/pages.css imported by your components), and src/locales/{en,ru,kk,es}/translation.json — but ONLY add new top-level namespaces education, teaching, code, music, future, contact (and a small "ui" namespace if needed for shared labels like Copy/Copied/Show email/Wheel/Grid). Never change or remove the existing namespaces common, meta, home, notFound. Keep JSON valid, 2-space indent, UTF-8, identical key sets in all four files.
DO NOT EDIT: src/shell/**, src/home/**, src/pages/home.tsx, src/pages/not-found.tsx, src/i18n/**, src/app.tsx, src/styles/base.css, src/motion/**, package.json (no new dependencies), docs/**. Do not commit or push.

CONTENT PER PAGE (port the draft; all text via t()):
- Education: KBTU, SITE (School of IT and Engineering), Information Systems, 3rd year, English-taught; before: secondary school No. 76, Almaty; photos school-76.webp and kbtu-building.webp (width/height attributes, translated alt + captions); the big KBTU outline that fills with blue on scroll; Subjects: wheel (scroll-driven, sticky, pulled up 40vh so there is no gap under the heading, pointer-events none) with a Wheel/Grid toggle (choice remembered), grid grouped by semester (Fall 2024 … Fall 2026 marked current) — subject names from content-inventory §1a translated into all 4 languages; the grid stays in the DOM for screen readers when the wheel shows.
- Teaching: I teach Russian on Preply, A0 to B2; Ok-Bolashak educational centre (Tutor 2022–2025, Professional Tutor 2025–2026) and Preply Professional Tutor (C-11); method C-13 (Russian through music, literature and culture; mostly speaking); languages C-15; Preply banner preply-banner.webp with a caption that it is his own humorous ad (DEC-12); stats 4.9 rating / 26 reviews / 452 lessons / 3 years "as of 3 December 2026" with the odometer roll; link to the live profile https://preply.com/en/tutor/7504828 via ExternalLink (AC-07); the six review quotes exactly as in the draft (English originals stay English in every language — they are quotes; translate only the caption "Name, Month Year" and the source line).
- Code: "Russian with Rodion" big title with letter scramble on hover; text as in the draft (A1 textbook "Privet, Rossiya!", exercises checked on the page, flashcards, trainer, dictionary, grammar, reading rules, student file, homework; React + Vite on Vercel; students sign in, code and lessons not public — no link to the platform); platform-lesson.webp; Beebo Board as a CONTRIBUTION (C-10a: open-source whiteboard, up to eight people, no accounts/tracking, 15 of the commits in the main repository are his, Apache-2.0, link https://github.com/V7qqq/beebo-board) with beebo-board.webp; "Learning now" terminal typing this semester's subjects (translated subject names; the "$ semester --now" prompt can stay as code).
- Music: guitar and a little piano, loves rock; velocity marquee (Rock / Grunge / The 90s / Pink Floyd, the 70s — translate); "On repeat in 2026" top-10 list exactly as in the draft (song titles and artists stay in original language) + the sentence about the top 18; two YouTube facades (IDs 2HGgISub-ZE short 9:16, MWhLyFWUPOE 16:9): nothing loads until click, then youtube-nocookie iframe with title; "Open on YouTube" links via ExternalLink; the note that the player loads only after you press play. Songs he covers are never named (DEC-24).
- Future: three big statements with the reading-line effect (words light up as they pass 60 % of the viewport; all lit at the bottom).
- Contact: Telegram @V7qq1 (https://t.me/V7qq1), GitHub @V7qqq (https://github.com/V7qqq), Preply profile link, email reveal: the address is NEVER in plain text — use exactly const MAIL = 't92YuwWah12ZAF3N29GdpRnLu9Wak9mc' (reversed base64), decode on click with atob([...MAIL].reverse().join('')), turn the button into a mailto link with scramble, show a Copy button (clipboard, "Copied"); privacy statement (no tracking, only the language choice kept in the browser, no phone/address/grades on purpose).
- Effects to port, each with reduced-motion and touch tiers: line reveals via useReveal (.rv/.fx), ink-blot photo reveal (clip-path circle + noise filter on the figure; skip on reduced motion), 3D tilt with glare on Education/Teaching photos (mouse only), odometer, wheel, KBTU fill, velocity marquee (pause off-screen), reading line, project scramble, terminal typing when visible. Use rAF throttling for scroll handlers; clean up everything on unmount (StrictMode mounts twice in dev). Each page sets data-page on its section; accent colour comes from CSS var(--accent) (set by the shell).

RULES: TypeScript strict, function components, named exports, kebab-case files. One <h1> per page; semantic sections, lists, figure/figcaption, dl for facts; translated alt text for every meaningful image; decorative layers aria-hidden; all external links via ExternalLink (new tab, noopener noreferrer); internal links via AppLink. No horizontal scroll from 360 px to 1920 px; long Kazakh words must wrap (overflow-wrap). Translations: write natural kk/ru/es (Rodion reviews them later for TSIS T5); Kazakh with proper letters ә ғ қ ң ө ұ ү һ і; Spanish with proper accents.

VERIFY before you finish: a quick Node check that the four translation.json files have identical key sets and no empty strings; `npx tsc -p tsconfig.json`, `npx eslint src`, `npm run build` pass (if the other agent's files break tsc, report it, don't fix it). If you can, run `npx vite --port 5174 --strictPort` in the background and check your pages in a browser tab you create yourself (do not close or navigate tabs you did not create) at 1440×900 and 375×812 in en and kk; stop the server afterwards.

FINAL REPORT (short, plain): files created/changed; what is ported, what is left out or changed and why; any fact you could not confirm and left out; how you verified; known issues.
```

## Первый пригодный результат (first usable output)

- Сайт собирается (`npm run build`), 7 страниц × 4 языка, 404, смена языка с сохранением страницы, всё из черновика
  перенесено: интро с R, небо, лейблы с кодом, меню с фото, шторка, «чернильный» RODION, колесо предметов,
  счётчики, наклон фото, бегущая строка, линия чтения, YouTube по клику, почта по клику.
- Первая версия зафиксирована тегом `t4-first-output` (TSIS T4: «save the first usable output»).
- Начальный JS 160 КБ gzip при бюджете 200 КБ (NFR-05).

## Что сделали агенты (по их отчётам, проверено основной сессией)

- **Агент 1:** 7 файлов изменено, 17 новых (`src/shell/*`, `src/home/*`). Изменения против черновика: кнопки языков
  показывают «Қаз / Рус / Eng / Esp», а доступное имя — полное («Қазақша»); интро только при заходе на главную и один раз
  за загрузку; появление блоков ждёт, пока уйдёт шторка. Нашёл и исправил ошибку: смена языка в момент рендера
  давала предупреждение React «Cannot update a component while rendering» → смена в `useLayoutEffect` до отрисовки.
- **Агент 2:** 6 страниц, 15 компонентов, 211 ключей в каждом из 4 языков. Добавил из инвентаря: где преподаю (C-11),
  метод (C-13), языки (C-15), ссылку на Preply с датой снимка. Цитаты отзывов и названия песен оставлены в оригинале
  с атрибутом `lang`. Отказался от IntersectionObserver для фото и счётчиков: при быстрой прокрутке фото оставалось
  обрезанным навсегда → проверка по прокрутке.
- **Агент 2 нашёл несоответствие:** на баннере Preply написано «2 years of true Soviet experience», а на странице
  «3 years on Preply». Это картинка Родиона → вопрос Родиону.

## Проблемы, которые нашли и исправили

| Проблема | Исправление |
|---|---|
| Оба агента: 3 unit-теста падали — в jsdom нет `window.matchMedia`, а `prefersReducedMotion()` его вызывал | основная сессия: проверка `typeof matchMedia` в `use-reduced-motion.ts` + заглушка в `tests/unit/setup.ts` |
| Тест AC-01 искал ссылки в меню, а меню теперь закрыто по умолчанию (как в черновике) | тест сначала нажимает «Menu», потом ищет 7 ссылок в навигации «Main» |
| e2e: требовал разные заголовки страниц во всех языках, но в ru и kk «Код | Родион» и «Музыка | Родион» совпадают | уникальность заголовков проверяется внутри каждого языка |
| e2e: после перехода из 404 адрес `/ru/?intro=0` — оболочка сохраняет параметры `?intro=0` / `?motion=reduce` | регулярное выражение допускает параметры |
| Агенты оставили запущенными два dev-сервера (порты 5173 и 5174) | остановлены основной сессией |
| WebKit: Tab не доходит до skip-link (поведение Safari по умолчанию) | в WebKit этот тест пропускается с объяснением; проверка клавиатуры в Chromium и на телефоне |

## Что решил Родион 👤

- Попросил убрать Claude из контрибьюторов, **разбить T4 на два агента** и продолжать T4. Как делить, доверил ИИ.
- **Ждёт решения Родиона:** DEC-30 (GSAP и обычный CSS вместо Motion/Tailwind, без 3D — как в утверждённом черновике);
  «2 года» на баннере против «3 лет» на странице; эффекты 7–9 (счётчик, линия чтения, наклон) ещё не утверждены.

## Как проверили

- `npm run lint` (ESLint + Prettier) — чисто; `tsc` — без ошибок; `npm test` — 23 unit-теста прошли;
  `npm run build` — собрано; `node scripts/check-media.mjs dist` — 23 файла, 0 проблем (нет GPS/камеры, всё < 10 МБ).
- `npx playwright test --project=chromium --project=mobile` — 42 теста прошли (после правки двух ожиданий в тестах):
  смена языка /en/music → /kk/music, `/` по сохранённому языку и по языку браузера, 28 страниц с одним `<h1>` и своим
  заголовком, 404, контент по AC-02/06/07/09/10/16, axe без serious/critical на 7 страницах, skip-link,
  нет горизонтальной прокрутки на 360/768/1280/1920 px в en и kk, reduced motion без интро.
- Встроенный браузер, `npm run dev`: главная 1440×900 (совпадает с черновиком), Teaching, Education на 375×812 по-казахски
  (буквы ә ғ қ ң ө ұ ү і видны), ошибок в консоли нет.
- WebKit (движок Safari): 20 из 21 теста прошли; тест клавиатуры (AC-14) в WebKit пропущен с причиной: Safari по
  умолчанию не переводит Tab на ссылки (нужен Option+Tab, его WebKit от Playwright под Windows не эмулирует). Итого
  Chromium + телефон + WebKit: 62 прошли, 1 пропущен.
- Firefox на этой машине не запустился (`browserType.launch: spawn UNKNOWN`, похоже, Windows блокирует бинарник) —
  проверить в CI или на другой машине.
- Не проверено: Lighthouse, настоящий телефон, проверка с другим человеком (T6, делает Родион).

## Оценка Родиона

_(заполняет Родион)_
