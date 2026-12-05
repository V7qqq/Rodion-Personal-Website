# T8 — Launch

| | |
|---|---|
| Public URL | **https://rodion-t.rf.gd** (redirects to `/en/`, or to the language saved before) |
| Hosting | InfinityFree, free plan, free subdomain `rf.gd`, free SSL. Nothing paid |
| Launch date | 2026-12-05 |
| Build | `npm run build` from commit `c31d00e` (main); uploaded again on 2026-12-05 with the agentic review fixes (log 021) |
| Release tag | `v1.0.0`: not set yet, after the agentic review fixes (T7) |
| AI log | [ai-log/020-deploy-infinityfree.md](ai-log/020-deploy-infinityfree.md) |

## How it was deployed

Rodion asked the AI to do the hosting steps in his own Chrome (Claude in Chrome). Rodion signed in to GitHub himself,
chose the options and typed the two secrets himself. The AI did the clicks.

| Step | Who | How |
|---|---|---|
| InfinityFree account | Rodion (GitHub sign-in) | "Sign up with GitHub", scope `user:email` only |
| Hosting account + subdomain `rodion-t.rf.gd` | AI, name approved by Rodion | Hosting Accounts → Create Account → free plan. No surname in the address (only "Rodion T." is public, C-01) |
| Email alerts from the host | Rodion | declined ("I Disapprove") |
| Upload | AI | **File Manager** → `htdocs/` → "Upload & Unzip": a zip of `dist/` (42 files, 1.9 MB), extracted in place |
| MySQL database `…_site` | AI | MySQL Databases → Create Database; phpMyAdmin → Import `api/_inc/schema.mysql.sql` (tables `users`, `attempts`) |
| `htdocs/api/_inc/config.php` | AI uploaded a template, **Rodion typed the DB password and the JWT secret** | the secrets never left the server, they are not in git and not in this log |
| Collection photos | AI | came with the build in `api/_private/shirts/` (5 WebP, no EXIF, checked), closed to the web |

## Checks on the public site (2026-12-05)

Script: Playwright, fresh browser without a session, desktop 1440×900 and phone (Pixel 5).

| Check | Result |
|---|---|
| 11 routes × 4 languages on desktop (home, education, teaching, code, music, future, contact, login, register, shirts, 404) | 44 / 44 open, right `<html lang>`, translated `<title>`, one `<h1>` |
| 3 routes × 4 languages on the phone | 12 / 12, no horizontal scroll |
| Failed requests or JS errors on our host | none (only the expected 401 below) |
| `/xx/shirts` without a session | API answers 401, the page sends to sign-in with `?next=` |
| `http://…/kk/education` | redirects to `https://…/kk/education`, Kazakh letters render ("Білім") |
| Deep links, unknown path `/en/nope` | the app opens on that page / shows the translated 404 |
| `/api/me.php` without a session | `{"user":null}` |
| API with the real config (sign-up with a bad name) | 422 `invalid_username`: config read, database connected |
| Sign-up, sign-in and the collection | worked in Rodion's Chrome: `me.php` returned his user and `shirts.php` 5 photos |
| `/api/_inc/config.php`, `_inc/schema.mysql.sql`, `_private/shirts/*.webp` | 403 Forbidden |
| Compression of JS and HTML | `Content-Encoding: br` (the host compresses with Brotli itself; our `mod_deflate` is only a fallback) |
| Security headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` present |
| After the review fixes (log 021) | 56 / 56 page loads again, 0 problems, **no console warnings** (the old `interest-cohort` warning is gone); `<noscript>` in 4 languages; a visitor on `/en/shirts` makes no API request |

Not checked yet: a real phone (Rodion), Firefox (D-08), the manual test with another person (T6), Lighthouse on the
public URL.

## Screenshots

| Desktop | Phone |
|---|---|
| ![Home, English](screenshots/launch/desktop-en-home.jpg) | ![Home, Kazakh](screenshots/launch/phone-kk-home.jpg) |
| ![Education, Kazakh](screenshots/launch/desktop-kk-education.jpg) | ![Education, Russian](screenshots/launch/phone-ru-education.jpg) |
| ![Music, Russian](screenshots/launch/desktop-ru-music.jpg) | ![Contact, English](screenshots/launch/phone-en-contact.jpg) |
| ![Contact, Spanish](screenshots/launch/desktop-es-contact.jpg) | |
| ![Collection without a session goes to sign-in](screenshots/launch/desktop-en-shirts-closed.jpg) | |

## Hosting limitations

- **Anti-bot check.** The first visit runs a small JS check, sets a cookie and reloads with `?i=1`. Clients without
  JavaScript (curl, some link previews) get the check page, not the site.
- **Error pages of the host.** 403/404 for real files and closed folders redirect to `errors.infinityfree.net`. Pages
  of the app (`/en/nope`) show our own translated 404, but with HTTP 200 (a single-page app).
- **No Node.js.** Only static files, PHP and MySQL. Daily limits on hits and CPU, 10 MB per file.
- **New domain.** DNS can take up to 72 hours to reach every network.
- **No email alerts.** Rodion declined them; warnings about the account are only in the InfinityFree panel.
- **Ads** are only in the InfinityFree panel, not on the site.
- **Visitor address comes from a header.** The host's front server copies the visitor's own `X-Forwarded-For` into
  `REMOTE_ADDR` (checked on 2026-12-05 with a temporary script that printed no addresses, then deleted). So the
  per-address limits can be dodged. What still holds: 5 failed sign-ins per account name in 15 minutes, and at most
  20 new accounts an hour for the whole site (AR-04). The price: someone could fill those 20 and stop new sign-ups
  for an hour; signing in still works.

## How to update the site

1. `npm run build`
2. Zip the contents of `dist/` (with the `.htaccess` files).
3. File Manager → `htdocs/` → "Upload & Unzip". Files are replaced; `api/_inc/config.php` is not in the build, so it
   stays.
