# T3 — Software design: architecture, navigation, multilingual plan

Version 0.1 · 2026-12-03 · Owner: Rodion · Status: **draft for Checkpoint #02**
Related: [requirements](../requirements.md) · [design system](design-system.md) · [wireframes](wireframes/) · [decisions](../DECISIONS.md)

> **What changed after v0.1** (agentic review AR-01, 2026-12-05). DEC-30 replaced the 3D hero (`HeroStrings`,
> `StringsScene` on React Three Fiber, `StringsPoster`) with the R intro and a starry 2D-canvas sky
> (`src/home/hero.tsx`, `intro.tsx`, `sky.ts`), Motion with GSAP and Tailwind with plain CSS. Telegram was taken off
> the site (DEC-36). The tables and diagrams below keep the v0.1 design so the T3 → T4 trace stays readable; rows
> that changed are marked.

## 1. Architecture overview

A **static single-page application**. Vite builds React + TypeScript into plain files; InfinityFree (Apache) only serves
them. Since DEC-41 one part is dynamic: a small PHP API (`/api/*.php`) with the host's MySQL serves accounts and the
T-shirt collection (§9). Everything else is still static, and visitors who do not sign in get no cookies.

```
Developer machine                         InfinityFree (Apache)                 Visitor browser
─────────────────                         ─────────────────────                 ───────────────
src/ + locales/ + media ──npm run build──► htdocs/                  ──HTTPS──►  index.html
                         (Vite)            ├─ index.html                        ├─ React app (router, i18n)
scripts/assets  ──resize, strip EXIF──►    ├─ assets/*.js|css (hashed)          ├─ one JS + one CSS file (DEC-48)
GitHub Actions: lint → test → build        ├─ media/*.webp|mp4                   └─ localStorage: "lang"
manual upload: File Manager / FTP ───────► └─ .htaccess (HTTPS, SPA fallback, headers, gzip)
External links only: YouTube (full videos) · Preply (profile) · Telegram
```

## 2. Sitemap and navigation

```
/                      → RootRedirect (saved language → browser language → en)
/:lang/                Home         Code / Teach / Play strings, intro, main photo
/:lang/education       Education    KBTU, SITE, Information Systems, year 3; School No. 76 Almaty; subjects
/:lang/code            Code         "Russian with Rodion" platform case study; AI-generated image (labelled)
/:lang/teaching        Teaching     Preply experience, numbers (as of 3 Dec 2026), reviews, promo banner
/:lang/music           Music        guitar covers (3 clips + YouTube), taste: rock, grunge, 90s, 70s Pink Floyd
/:lang/future          Future       plans: programming + teaching, authority in both
/:lang/contact         Contact      email (reveal), GitHub, Preply; privacy statement
/:lang/login           Sign in      user name + password (DEC-41)
/:lang/register        Sign up      open sign-up (DEC-41)
/:lang/shirts          Collection   "My T-shirt collection", signed-in users only (DEC-41)
/:lang/*               NotFound     translated 404 with a link home
:lang ∈ { kk, ru, en, es }
```

- **Primary navigation** (header, every page): Home (name/logo), Education, Code, Teaching, Music, Future, Contact.
  Desktop: inline links. Mobile (< 768 px): a menu button opens a full-screen list; focus is trapped inside, Esc closes.
- **Language switcher** (header, every page, always visible, also on mobile): Қазақша, Русский, English, Español.
  It keeps the current page and swaps only the language segment.
- **Current location** is marked with `aria-current="page"` and a tungsten underline; the active language likewise.
- **Footer** (every page): privacy statement link, link to the GitHub repository, "AI-assisted, author-verified" note.
- Every page is reachable from every other in one click (NFR-02).

## 3. Component structure

| Layer | Components | Responsibility |
|---|---|---|
| Bootstrap | `main.tsx` | init i18next, mount router |
| Routing | `AppRouter`, `RootRedirect`, `LanguageLayout` | routes, language validation and sync, `<html lang>`, document title |
| Shell | `Header`, `Nav`, `LanguageSwitcher`, `Footer`, `SkipLink` | same on every page |
| Pages | `Home`, `Education`, `Code`, `Teaching`, `Music`, `Future`, `Contact`, `NotFound` | page content via `t()` only |
| UI | `PageMeta`, `Figure`, `VideoClip`, `ReviewQuote`, `EmailReveal` | reusable pieces |
| 3D | `HeroStrings` (lazy), `StringsScene` (R3F), `StringsPoster` (SVG) — **replaced by DEC-30**: `Intro`, `Hero` with the canvas sky | the one animated moment; fallback without WebGL / with reduced motion |

## 4. Language-switching mechanism (i18next, DEC-25)

1. **Resources:** `src/locales/{kk,ru,en,es}/translation.json`, keys namespaced by page (`teaching.stats.lessons`).
   All four are bundled (total text is small, ~20 KB), so switching is instant and works offline after first load.
2. **Source of truth is the URL.** `LanguageLayout` reads `:lang`, rejects unknown values (redirect to `en`), calls
   `i18n.changeLanguage(lang)`.
3. **Side effects on change:** `document.documentElement.lang = lang`; `PageMeta` sets the translated `<title>` and
   meta description; `localStorage.setItem('lang', lang)`.
4. **Root `/`:** `localStorage.lang` → first supported `navigator.languages` entry → `en`.
5. **Fallback:** `fallbackLng: 'en'` in i18next; but the key-parity unit test makes a fallback impossible in a release.
6. **Plural rules** come from i18next (`_one`, `_few`, `_many`, `_other` for ru; kk and es have their own).
7. **Fonts** cover all four alphabets (glyph test in the design system).

## 5. Storage approach

| Data | Where | Why |
|---|---|---|
| All text in 4 languages | JSON files in the bundle | content separate from code; reviewable by Rodion |
| Images | `public/media/*.webp` (+ JPEG fallback), produced by `scripts/assets` without EXIF | privacy (no GPS), size |
| Video clips | `public/media/*.mp4`, 15–20 s, ≤ 4 MB each | 10 MB file limit on InfinityFree |
| Full videos | YouTube (link out) | hosting rules, bandwidth |
| Language preference | `localStorage` key `lang` | no cookies → no consent banner |
| Accounts (DEC-41) | MySQL on InfinityFree: `users` (name, bcrypt hash, token version), `attempts` (HMAC-hashed keys, 1 day) | server-side access control; minimum data |
| Session | cookie `rt_jwt` (JWT HS256, httpOnly, 7 days) + `localStorage` flag `rt_auth` (no personal data) | the token is out of reach of page scripts; the flag spares visitors an API call |
| Collection photos | `htdocs/api/_private/shirts/` on the server only | not in git or the build; served by PHP after the JWT check |
| Email address | encoded in the bundle, assembled on click | not scrapable from HTML or the repo |
| Source code backup | GitHub repository + release tag | TSIS T6 "backup of source files" |

## 6. Design decisions and trade-offs

| ID | Decision | Alternatives | Trade-off accepted |
|---|---|---|---|
| DD-1 (DEC-02, changed by DEC-30) | React + Vite + React Three Fiber SPA (built without R3F: GSAP + canvas 2D) | vanilla JS + GSAP; plain HTML | bigger JS and SPA fallback needed, in exchange for declarative 3D and components |
| DD-2 (DEC-08) | Language in the URL path | localStorage only; separate copies of the site | slightly more routing logic, in exchange for shareable links per language and correct `lang` per page |
| DD-3 (DEC-25) | i18next + react-i18next | own typed dictionaries | +~15 KB gzip, in exchange for a standard, plurals, fallback, JSON that non-developers can review |
| DD-4 | SPA with `.htaccess` fallback, no pre-rendering | pre-render every route × language to static HTML (SSG) | without JS the page is empty (a `<noscript>` message with plain links is shown) and crawlers see less; in exchange for a simpler build in a 4-day project. SSG is the first "next improvement" |
| DD-5 (changed by DEC-30) | 3D only on Home, lazy-loaded, poster fallback (built as the R intro + canvas sky, still on reduced motion) | 3D background on every page | less spectacle, in exchange for speed on phones (NFR-05) and accessibility |
| DD-6 (DEC-11) | Short clips on site + full videos on YouTube | all video self-hosted | depends on YouTube, in exchange for staying inside hosting limits |

## 7. Reuse and licenses

Every reused component is listed with its license in [`docs/CREDITS.md`](../CREDITS.md).

## 8. UML (editable Mermaid sources in [`uml/`](uml/))

### Use-case diagram

Source: [`uml/use-case.mmd`](uml/use-case.mmd) · Rendered: [`uml/use-case.png`](uml/use-case.png)

```mermaid
%% Use-case diagram (Mermaid has no native UML use-case type: actors = stadium nodes, use cases = ellipses)
flowchart LR
  grader([Course teacher / TA])
  learner([Prospective Russian learner])
  visitor([Any visitor<br/>desktop or phone])
  owner([Rodion, site owner])

  subgraph site["Rodion Personal Website"]
    uc1((Browse the 7 pages))
    uc2((Switch language<br/>kk / ru / en / es))
    uc3((Read education<br/>and subjects))
    uc4((Check tutoring stats<br/>and reviews))
    uc5((Watch guitar clips))
    uc6((Open full video<br/>on YouTube))
    uc7((Contact Rodion<br/>Telegram / email))
    uc8((Reveal email))
    uc9((Publish a release<br/>to InfinityFree))
  end

  visitor --- uc1
  visitor --- uc2
  visitor --- uc5
  visitor --- uc7
  grader --- uc1
  grader --- uc3
  learner --- uc4
  learner --- uc7
  owner --- uc9

  uc5 -. extends .-> uc6
  uc7 -. includes .-> uc8
  uc1 -. includes .-> uc2
```

### Sequence diagram: language switching

Source: [`uml/sequence-language-switch.mmd`](uml/sequence-language-switch.mmd) · Rendered: [`uml/sequence-language-switch.png`](uml/sequence-language-switch.png)

```mermaid
%% Sequence: visitor switches language on /en/music → /kk/music (FR-03, AC-03, AC-04)
sequenceDiagram
  autonumber
  actor V as Visitor
  participant LS as LanguageSwitcher
  participant R as React Router
  participant LL as LanguageLayout
  participant I as i18next
  participant ST as localStorage
  participant D as document

  V->>LS: chooses "Қазақша" on /en/music
  LS->>R: navigate("/kk/music") (same page, new language)
  R->>LL: render with params {lang: "kk"}
  LL->>LL: validate lang ∈ {kk, ru, en, es}
  alt unsupported language
    LL->>R: redirect to /en/music (fallback)
  else supported
    LL->>I: changeLanguage("kk")
    I-->>LL: resources loaded (bundled JSON)
    LL->>ST: setItem("lang", "kk")
    LL->>D: <html lang="kk">, <title>, meta description
    I-->>V: page re-renders in Kazakh
  end

  Note over V,D: Next visit to "/": RootRedirect reads localStorage("lang") → navigator.language → "en"
```

### Component diagram

Source: [`uml/components.mmd`](uml/components.mmd) · Rendered: [`uml/components.png`](uml/components.png)

```mermaid
%% Component diagram: front-end modules and their dependencies
flowchart TB
  subgraph browser["Browser (static SPA built by Vite)"]
    main["main.tsx<br/>bootstraps i18n + router"]
    router["AppRouter<br/>React Router routes"]
    root["RootRedirect<br/>/ → saved / browser / en"]
    layout["LanguageLayout<br/>/:lang — validates, syncs i18n,<br/>sets html lang + title"]

    subgraph shell["Shell"]
      header["Header"]
      nav["Nav"]
      switcher["LanguageSwitcher"]
      footer["Footer<br/>privacy + repo link"]
      skip["SkipLink"]
    end

    subgraph pages["Pages (one per route)"]
      home["Home"]
      edu["Education"]
      code["Code"]
      teach["Teaching"]
      music["Music"]
      future["Future"]
      contact["Contact"]
      nf["NotFound"]
    end

    subgraph ui["Reusable UI"]
      seo["PageMeta<br/>title + description"]
      clip["VideoClip<br/>poster, controls, playsinline"]
      quote["ReviewQuote"]
      fig["Figure<br/>image + caption + AI label"]
      email["EmailReveal<br/>assembles address on click"]
    end

    subgraph three["3D (lazy chunk)"]
      hero["HeroStrings<br/>React.lazy + Suspense"]
      scene["StringsScene<br/>R3F Canvas, 3 strings"]
      poster["StringsPoster<br/>static SVG fallback"]
    end

    i18n["i18n module<br/>i18next + react-i18next"]
    locales[("locales/{kk,ru,en,es}<br/>translation.json")]
    media[("public/media<br/>WebP images, MP4 clips")]
  end

  ext1["YouTube"]
  ext2["Preply profile"]
  ext3["Telegram"]

  main --> i18n --> locales
  main --> router --> root
  router --> layout --> shell
  layout --> pages
  header --> nav
  header --> switcher
  pages --> seo
  home --> hero
  hero -->|WebGL ok, motion allowed| scene
  hero -->|no WebGL / reduced motion| poster
  music --> clip --> media
  teach --> quote
  teach --> fig
  code --> fig --> media
  contact --> email
  music -.link.-> ext1
  teach -.link.-> ext2
  contact -.link.-> ext3
```

### Component diagram v1.0 (as built, 2026-12-05)

The diagram above is the v0.1 design. This one shows the site as it was launched: the R intro and the canvas sky
instead of the 3D hero (DEC-30), no Telegram (DEC-36), accounts and the PHP API on InfinityFree (DEC-41).
Source: [`uml/components-v1.mmd`](uml/components-v1.mmd) · Rendered: [`uml/components-v1.png`](uml/components-v1.png)

## 9. Accounts API (DEC-41)

```
Browser (React)                        InfinityFree: /api/*.php (PHP + PDO)                 MySQL (host)
───────────────                        ────────────────────────────────────                 ────────────
/register  POST {username,password} ─► validate → rate limit → password_hash ────────────► users
                                   ◄── 201 {user} + Set-Cookie rt_jwt (HttpOnly, Secure, SameSite=Strict, Path=/api)
/login     POST {username,password} ─► rate limit → password_verify (dummy verify if no user) ► users / attempts
/shirts    GET (cookie sent by the browser) ─► verify HS256, iss, exp → user.token_version == tv ─► users
                                   ◄── {items:[{src:/api/shirt-photo.php?f=…}]}       files: api/_private/shirts/
<img src=/api/shirt-photo.php?f=…> ─► same check → whitelist file name → readfile (Cache-Control: private)
/logout    POST {} ─► token_version + 1 (every older token dies) → clear cookie
```

- **Token:** header `{"alg":"HS256","typ":"JWT"}`; claims `iss`, `sub`, `name`, `tv`, `iat`, `exp` (7 days), `jti`.
  Signature `hash_hmac('sha256')` with a 32+ character secret from `config.php`; compared with `hash_equals`.
- **Threat model (main points):** password guessing → bcrypt + 5 failures per name / 10 per IP in 15 min; token theft
  by XSS → httpOnly cookie, CSP `script-src 'self'`; forged tokens → only HS256, signature, issuer and expiry checked;
  CSRF → SameSite=Strict, JSON only, `Origin` must be this host; user enumeration → same answer and same bcrypt work
  for unknown names (sign-up does say "taken", the usual trade-off); path traversal → file names matched against a
  whitelist regex and the manifest; secrets → `config.php` git-ignored and closed by `.htaccess`; errors → short codes.
- **Local and CI:** the same PHP files run under `php -S` with SQLite (`RT_API_DEV=1`, only possible with the built-in
  server); `scripts/php-dev-router.php` closes `_inc/` and `_private/` like `.htaccess` does on Apache.
- **Setup on the host:** [`docs/accounts-setup.md`](../accounts-setup.md).

