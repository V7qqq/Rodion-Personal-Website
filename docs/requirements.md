# T1 — Requirements baseline and Agile plan

Version 0.3 · 2026-12-04 · Owner: Rodion · Status: **draft for Checkpoint #01**
Sources: Rodion's brief (`docs/ai-log/002-requirements-content.md`), TSIS #01 slides, public Preply profile, Rodion's GitHub.

## 1. Product vision

A dark, cinematic personal website that shows **the contrast of Rodion's life**: a 3rd-year Information Systems
student who writes code, a professional Russian tutor with hundreds of lessons, and a rock guitarist. These three
sides look different but are connected: he teaches Russian *through music*, and he built a learning platform for
his own students with code.

Working concept: **Code · Teach · Play** (три стороны одного человека).

## 2. Target audience and user goals

| ID | Audience | What they want | Primary pages |
|---|---|---|---|
| AUD-1 | Course teacher & TAs (graders) | Verify required content, kk/ru/en languages, quality, engineering evidence quickly | all, footer → repo link |
| AUD-2 | Prospective Russian learners (Preply) | Trust: who is the tutor, how he teaches, what students say, how to book | Teaching, Home |
| AUD-3 | Classmates, recruiters, collaborators | See projects and skills, get in touch | Code, Education, Contact |
| AUD-4 | Friends / music people | Hear him play, see his taste | Music |

## 3. Scope

**In scope:** 7 pages × 4 languages (kk, ru, en required by TSIS + es added by Rodion); responsive desktop/mobile; language switcher on every page;
lazy-loaded 3D hero; scroll and page-transition animations with reduced-motion fallback; short guitar clips with
links to full videos on YouTube; Preply statistics with a link to the live profile; project cards linking to public
repositories; contact links and a privacy statement.
Added on 2026-12-04 by Rodion's decision (DEC-41): accounts (open sign-up, JWT) and the page "My T-shirt collection",
served only to signed-in visitors by a PHP API with a MySQL database on InfinityFree.

**Exclusions (Won't, with reason):**
- ~~Authentication / private area (DEC-09)~~: reversed by Rodion on 2026-12-04 (DEC-41); now in scope with real, server-side access control.
- Neon PostgreSQL: not reachable from InfinityFree (only ports 80/443/587 go out); MySQL of the host is used instead (DEC-41).
- Self-hosted full-length videos: InfinityFree 10 MB/file limit and ban on media hosting (DEC-11).
- Booking or payments: handled by Preply; the site links out.
- Visitor analytics / cookies: not needed, avoids a consent banner and tracking.
- Blog / CMS: out of time budget.

## 4. Constraints

| ID | Constraint |
|---|---|
| CON-1 | Deadline 2026-12-06 23:59:59 (4 days) |
| CON-2 | InfinityFree free hosting + free subdomain; static files + PHP for the accounts API, MySQL of the host (no Node runtime, no outgoing database connections); 10 MB per file; nothing paid |
| CON-3 | Kazakh, Russian, English (required) and Spanish (added) must be complete; translations are drafted with AI and **reviewed by Rodion himself** as TSIS T5 requires (a native speaker's check is a bonus, not a dependency) |
| CON-4 | Truthful content only; no phone, home address, grades, documents, IDs (exception by Rodion: school average and UNT result, DEC-31) |
| CON-5 | Individual work; every reused asset licensed and credited |

## 5. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| RSK-1 | Not finishing by the deadline | High | High | MVP first (iteration 1), polish second; daily plan in PLAN.md |
| RSK-2 | Kazakh/Spanish translation is wrong or unnatural | High | High | Rodion reviews every language (recorded in test report); glossary of fixed terms; native check if someone is available |
| RSK-3 | 3D/video slow on phones | Medium | Medium | Lazy loading, poster fallback, compressed clips, performance budget (NFR-05) |
| RSK-4 | Hosting outage / slow SSL activation | Medium | High | First deploy on day 2, not the last night |
| RSK-5 | Location leak via photo EXIF (GPS found in 2 photos) | High | High | Strip all metadata in the asset pipeline; automated check (AC-15) |
| RSK-6 | Reputational risk: humorous Preply banner (Soviet symbols, vodka) and AI image with beer | Medium | Medium | Owner accepted (DEC-12, DEC-13); shown with explanatory caption; AI image labelled |
| RSK-7 | Other people's data: student names in screenshots, review authors, people in photos | Medium | High | Blur names, first names only for reviews, no photos of others without consent |
| RSK-9 | Spanish adds ~25% translation work | High | Medium | All languages live in i18next JSON files generated together; key-parity test catches gaps |
| RSK-8 | Overclaiming: forks shown as own work | Medium | High | Only non-fork repos; forks labelled as contributions (DEC-16) |
| RSK-10 | Accounts are attacked: password guessing, stolen or forged tokens, CSRF, leaked secrets | Medium | High | bcrypt, rate limits, HS256 pinned, httpOnly SameSite=Strict cookie, revocation, secrets only in `config.php` outside git (NFR-10) |

## 6. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The site provides 7 pages: Home, Education, Code, Teaching, Music, Future, Contact. | Must |
| FR-02 | Every page is available in Kazakh, Russian, English and Spanish under `/kk/…`, `/ru/…`, `/en/…`, `/es/…`. | Must |
| FR-03 | A language switcher in the header of every page changes the language and keeps the current page. | Must |
| FR-04 | The chosen language is remembered; the root `/` opens the remembered language, else the browser language, else English. | Should |
| FR-05 | Home shows a short introduction, the main photo, and three entry points to Code, Teaching and Music. | Must |
| FR-06 | Education shows KBTU, faculty (SITE), major (Information Systems), year of study, previous school (School No. 76, Almaty) and completed subjects with accurate descriptions. | Must |
| FR-07 | Code shows Rodion's learning platform "Russian with Rodion" (what it does, features, stack, his role, screenshot without student data); other repositories are not shown (DEC-20). | Must |
| FR-08 | Teaching shows tutoring experience, statistics with the date they were taken, selected student reviews (first name only) and a link to the live Preply profile. | Must |
| FR-09 | Music shows guitar clips playable in-page (muted by default, with controls) and links to full videos on YouTube, plus his music taste. | Must |
| FR-10 | Future shows study and career plans. | Must |
| FR-11 | Contact shows professional links and a privacy statement; no phone number or home address. | Must |
| FR-12 | Unknown routes show a translated 404 page with links back to Home. | Should |
| FR-13 | Every page has its own translated `<title>` and meta description. | Must |
| FR-14 | The Home page has an animated hero (intro and canvas sky); with reduced motion it is shown still. _Was "3D hero with WebGL"; changed by DEC-30, no WebGL._ | Should |
| FR-15 | Navigation between pages uses animated transitions that do not block content. | Could |
| FR-16 | A visitor can create an account with a user name and a password (open sign-up); the server checks the rules again. | Must (DEC-41) |
| FR-17 | A user can sign in and out; the session is a JWT (HS256) in an httpOnly cookie, and signing out revokes it on the server. | Must (DEC-41) |
| FR-18 | "My T-shirt collection" and its photos are served only to signed-in users; a visitor is sent to sign in and then back. | Must (DEC-41) |
| FR-19 | A signed-in user can delete their account with their password. | Should (DEC-41) |

## 7. Non-functional requirements

| ID | Category | Requirement | How measured |
|---|---|---|---|
| NFR-01 | Responsiveness | Layout works without horizontal scroll from 360 px to 1920 px wide. | Playwright at 360, 768, 1280, 1920 |
| NFR-02 | Usability | Any page is reachable from any other in ≤ 2 clicks; current page and language are visibly marked. | Manual test with another person |
| NFR-03 | Accessibility | WCAG 2.1 AA: no axe critical/serious violations; text contrast ≥ 4.5:1; full keyboard navigation; alt text on every meaningful image; `prefers-reduced-motion` respected. | axe-core in Playwright, Lighthouse a11y ≥ 95, keyboard walk-through |
| NFR-04 | Privacy | No phone, address, grades (except DEC-31: school average and UNT result, published by Rodion's decision), documents, IDs, or GPS metadata in any published file; other people only with consent. | Checklist + automated EXIF scan of `dist/` |
| NFR-05 | Performance | Mobile Lighthouse performance ≥ 85; LCP < 2.5 s; CLS < 0.1; initial JS < 200 KB gzip (3D excluded); every file < 10 MB. | Lighthouse, build size report |
| NFR-06 | Security | HTTPS only (HTTP redirects); security headers (CSP, nosniff, Referrer-Policy); no secrets in the repo; external links use `rel="noopener noreferrer"`. | curl header check, secret scan |
| NFR-07 | Maintainability | All text in i18next resources `src/locales/{kk,ru,en,es}/translation.json`; TypeScript strict; lint passes; adding a page needs no change to the language system. | CI: lint + type-check + tests |
| NFR-08 | Localization quality | 100% of keys translated in all 4 languages; every language reviewed by Rodion (TSIS T5); UTF-8 and correct `lang`. | Unit test for key parity + review record |
| NFR-09 | Compatibility | Works in latest Chrome, Firefox, Safari (WebKit) and on a real phone. | Playwright 3 engines + manual phone check |
| NFR-10 | Security (accounts) | Passwords stored only as bcrypt hashes; JWT signed with HS256 and any other `alg` refused; cookie `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api`; POST only as JSON from this site; failed sign-ins rate-limited; DB password and JWT secret never in git; errors reveal no details. | API integration tests (`tests/api`), secret scan |
| NFR-11 | Privacy (accounts) | An account holds only a user name and a password hash; IPs in the rate-limit table only as HMAC hashes, deleted after a day; the user can delete the account; the privacy statement says all this in 4 languages. | Review of schema + API test + Contact page |
| NFR-12 | Hosting fit | The accounts API runs on InfinityFree as it is: PHP 7.4+, PDO MySQL, no Composer, no Node, no outgoing connections. | Same code tested with SQLite locally and in CI; setup guide `docs/accounts-setup.md` |

## 8. User stories and acceptance criteria

**US-01 — Grader checks required content.** As a course teacher, I want to find education, subjects, interests,
achievements, projects, plans and contact quickly, so that I can grade the site against TSIS.
- **AC-01** Given I am on any page, when I open the navigation, then I see links to all 7 pages. *(FR-01, NFR-02)*
- **AC-02** Given I open Education, when the page loads, then KBTU, SITE, Information Systems, year 3 and School No. 76 Almaty are shown. *(FR-06)*

**US-02 — Visitor switches language.** As a visitor who reads Kazakh, I want to switch the site to Kazakh on any page
without losing my place, so that I can read everything in my language.
- **AC-03** Given I am on `/en/music`, when I choose Қазақша, then I am on `/kk/music` and all visible text, the `<title>` and `<html lang>` are Kazakh. *(FR-02, FR-03, FR-13)*
- **AC-04** Given I chose Russian before, when I open `/` later, then I land on `/ru/`. *(FR-04)*
- **AC-05** Given any page in any language, when the translation test runs, then no key is missing or empty in kk, ru, en or es. *(NFR-08)*

**US-03 — Learner evaluates the tutor.** As a prospective Russian learner, I want to see Rodion's teaching
experience and what students say, so that I can decide whether to book a lesson.
- **AC-06** Given I open Teaching, when the page loads, then I see lessons taught, rating, number of reviews with the date of the snapshot, and at least 2 reviews with first names only. *(FR-08, NFR-04)*
- **AC-07** Given I click the Preply link, when it opens, then it opens the public profile in a new tab with `rel="noopener noreferrer"`. *(FR-08, NFR-06)*

**US-04 — Music fan listens.** As a visitor interested in music, I want to watch Rodion play guitar, so that I get a
feel for his style.
- **AC-08** Given I open Music on a phone, when I press play on a clip, then it plays inline with visible controls and nothing autoplays with sound. *(FR-09, NFR-03)*
- **AC-09** Given I want the full performance, when I click “Watch full video”, then the YouTube video opens. *(FR-09)*

**US-05 — Recruiter checks skills.** As a classmate or recruiter, I want to see real projects and the technologies
used, so that I can judge Rodion's skills.
- **AC-10** Given I open Code, when the page loads, then the learning platform shows what it does, its features, its stack and Rodion's role, and no student data is visible. *(FR-07, NFR-04)*

**US-06 — Mobile visitor.** As a visitor on a phone, I want the site to be fast and readable, so that I do not leave.
- **AC-11** Given a 360 px wide screen, when I scroll any page, then there is no horizontal scroll and the menu is usable by touch. *(NFR-01)*
- **AC-12** Given a mid-range phone on 4G, when I open Home, then the main content is visible in under 2.5 s even before the hero animation runs. *(NFR-05, FR-14)*

**US-07 — Visitor with motion sensitivity / keyboard user.** As a visitor who uses a keyboard and has reduced motion
enabled, I want to use the whole site without animations getting in the way, so that it is comfortable.
- **AC-13** Given reduced motion is on, when I open Home, then the intro does not run, the hero stays still and transitions are instant. *(FR-14, NFR-03)*
- **AC-14** Given I use only the keyboard, when I press Tab from the top, then a skip-link appears first and every link and control is reachable with a visible focus. *(NFR-03)*

**US-08 — Rodion protects his privacy.** As the site owner, I want no hidden personal data to be published, so that
my location and other people's data stay private.
- **AC-15** Given the production build, when the EXIF scan runs on every image, then no file contains GPS or camera metadata. *(NFR-04)*
- **AC-16** Given the Contact page, when I read it, then I see professional links and a privacy statement, and no phone number or home address. *(FR-11, NFR-04)*

**US-09 — Visitor follows a broken link.** As a visitor who mistyped an address, I want a helpful page, so that I can get back.
- **AC-17** Given I open `/en/does-not-exist`, when the page loads, then a translated 404 page with a link to Home is shown. *(FR-12)*

**US-10 — Visitor gets into the collection.** As a visitor, I want to create an account and sign in, so that I can see
Rodion's T-shirt collection.
- **AC-18** Given I am not signed in, when I open `/en/shirts`, then I am sent to sign in and the list and photos answer 401. *(FR-18, NFR-10)*
- **AC-19** Given the sign-up form, when I enter a valid name and password twice, then I land on the collection and see the shirts. *(FR-16, FR-18)*
- **AC-20** Given a wrong or missing value, when I submit, then the field shows what is wrong in the page language and gets focus. *(FR-16, NFR-03, NFR-08)*

**US-11 — Signed-in user looks at a shirt.** As a signed-in user, I want to open any shirt large and move between them
with the keyboard, so that I can see the details.
- **AC-21** Given the collection, when I press Enter on a shirt, then it opens in a dialog; arrows move, Esc closes and focus returns. *(FR-18, NFR-03)*

**US-12 — User controls the account.** As a user, I want to sign out and delete my account, so that my session and data
are under my control.
- **AC-22** Given I am signed in, when I sign out, then my old token no longer opens the collection. *(FR-17, NFR-10)*
- **AC-23** Given I am signed in, when I delete the account with my password, then it is gone and cannot sign in. *(FR-19, NFR-11)*
- **AC-24** Given any page, when I open the menu, then I see links to the collection and to sign in. *(FR-18, NFR-02)*
- **AC-25** Given a forged, tampered, expired, `alg: none`, `HS512` or wrong-issuer token, when it is sent, then the API treats me as signed out. *(FR-17, NFR-10)*
- **AC-26** Given five wrong passwords for one name, when I try again, then the API answers 429 with `Retry-After`, the same way for unknown names. *(NFR-10)*

## 9. Prioritised backlog (MoSCoW) and iterations

| # | Item | Covers | Priority | Iteration |
|---|---|---|---|---|
| B-01 | Scaffold: Vite + React + TS + Router + plain CSS (Tailwind dropped, DEC-30), CI | NFR-07 | Must | 1 |
| B-02 | i18n core with i18next + react-i18next: `/:lang` routes, switcher, remembered language, `lang` + `<title>` | FR-02/03/04/13 | Must | 1 |
| B-03 | Content files kk/ru/en/es for all pages + key-parity test | FR-05…11, NFR-08 | Must | 1 |
| B-04 | Layout, navigation, footer, skip-link, 404 | FR-01/12, NFR-02/03 | Must | 1 |
| B-05 | Pages: Home, Education, Code, Teaching, Music, Future, Contact | FR-05…11 | Must | 1 |
| B-06 | Asset pipeline: resize, WebP/AVIF, strip EXIF; video clips ≤ 4 MB | NFR-04/05 | Must | 1 |
| B-07 | `.htaccess` (HTTPS, SPA fallback, headers) + first InfinityFree deploy | NFR-06, CON-2 | Must | 1 |
| B-08 | Animated hero: R intro + canvas sky, still on reduced motion (was "3D hero (R3F)", DEC-30) | FR-14 | Should | 2 |
| B-09 | Scroll + page-transition animations, reduced-motion tiers | FR-15, NFR-03 | Should | 2 |
| B-10 | Playwright e2e + axe + Lighthouse; traceability table | T6 | Must | 2 |
| B-11 | Rodion reviews all translations + manual test with another person | NFR-08, T6 | Must | 2 |
| B-12 | Agentic review and fixes | T7 | Must | 2 |
| B-13 | Final deploy, tag `v1.0.0`, launch evidence | T8 | Must | 2 |
| B-14 | Spanish (`es`) as 4th language: content + review | FR-02, NFR-08 | Should (Rodion's request, DEC-19) | 1 (text), 2 (review) |

**Iteration 1 (Dec 4):** B-01…B-07, a working multilingual site deployed. **Iteration 2 (Dec 5):** B-08…B-13.

## 10. Change log after supervision checkpoints

| Checkpoint | Date | Feedback | What changed |
|---|---|---|---|
| #01 Requirements | | | |
| #02 Design | | | |
| #03 Prototype | | | |
| #04 Quality | | | |
| #05 Launch | | | |
