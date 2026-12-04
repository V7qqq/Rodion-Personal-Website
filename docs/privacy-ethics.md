# T2 — Privacy and ethical risk assessment

Version 0.2 · 2026-12-03 · Owner: Rodion

## 1. Classification of personal details

| Detail | Class | Reason |
|---|---|---|
| First name, surname initial | public | Needed to identify the author; matches the public Preply profile |
| University, faculty, major, year | public | Required by TSIS |
| Previous school (No. 76, Almaty) | public | Required by TSIS; a school is not a home address |
| City (Almaty) | public | Only as part of the school name |
| Face photos of Rodion | public | His own photos, his decision |
| Tutoring statistics, workplace (Ok-Bolashak) | public | Already public on Preply |
| Music videos (home interior visible) | public | Rodion's decision; no address, documents or windows with landmarks visible — re-check frames before release |
| Phone number, home address | omitted | TSIS forbids |
| Telegram username | public | Rodion's chosen contact channel |
| Email address | public, protected | Rodion chose to publish it (DEC-21); not in plain HTML or in the repo, assembled in the browser on click to reduce spam scraping |
| Patronymic (отчество) | omitted | Not needed; transcript screenshot shows it |
| Grades / GPA, ID numbers, documents, certificates as scans | omitted | TSIS forbids; the transcript screenshot was used only to copy subject names and is not stored or published |
| School average (4) and UNT result (125 of 140, five subject scores) | public (DEC-31) | Rodion's own decision on 2026-12-03, after the AI pointed out the TSIS rule and the risk to the grade. Shown as text; the screenshot of the UNT portal is not stored or published. KBTU grades stay omitted |
| GPS location in photo metadata | omitted | Found in 2 photos (IMG_3875, preply.JPG) → stripped automatically |
| Personal email in git commits | omitted | Replaced with GitHub noreply (DEC-10) |
| Student names (screenshot sidebar, reviews) | omitted / first name only | They are other people (see §2.5) |
| Prices of lessons | omitted | Changes often and is shown on Preply anyway |
| Visitors' accounts: user name (chosen by them) and bcrypt hash of the password (DEC-41) | private (server only) | Needed to open the collection; no email, phone or real name is asked; the user can delete the account |
| Visitors' IP addresses | omitted / hashed | Only as HMAC hashes in the rate-limit table, deleted after a day |
| Photos of Rodion's T-shirt collection | restricted (signed-in users) | Rodion's choice (DEC-41); kept on the server outside git and the build; must not show other people or documents. Checked 2026-12-04 (M-12): only shirts on a blanket, no EXIF; saved without metadata |

## 2. Risk assessment

### 2.1 Oversharing
- **Risk:** photos and metadata reveal where Rodion lives or studies at what time; videos show the home interior.
- **Found:** GPS coordinates in 2 of 7 photos.
- **Controls:** metadata stripped by the asset pipeline; automated check on the build (AC-15); no exact address anywhere;
  video frames reviewed for documents, screens and window views before release.

### 2.2 Copyright
- **Risk:** publishing others' work: textbook pages in the platform screenshot, album covers in the Spotify screenshot,
  student reviews, songs played in videos, fonts/icons/3D assets.
- **Controls:** textbook scans cropped/blurred; Spotify screenshot not published (only a text list of artists);
  reviews quoted briefly with first name, date and a link to the original on Preply; the guitar videos are **covers**:
  song titles are not named (Rodion's decision, DEC-24), clips are short (15–20 s) and labelled "cover", full versions
  live on YouTube where Content ID handles the rights; every external asset listed in `CREDITS.md` with its license.

### 2.3 False claims
- **Risk:** AI-generated text invents achievements, inflates skills, or shows forks as own projects;
  AI-generated image presented as a real photo; outdated statistics.
- **Controls:** AGENTS.md forbids inventing facts (`TODO(rodion)` instead); only non-fork repositories shown as own
  work (DEC-16); the Gemini image is labelled "AI-generated" (DEC-13); Preply numbers shown with "as of 3 Dec 2026"
  and a link to the live profile; Rodion reviews every sentence before release.

### 2.4 Bias in generated text
- **Risk:** the AI writes generic, inflated "marketing" language; translations sound unnatural or use stereotypes
  (e.g. about Russian/Soviet culture, Kazakh language); Kazakh is machine-like because Rodion's Kazakh is A1.
- **Controls:** short factual sentences in Rodion's voice; every language reviewed by Rodion and recorded (TSIS T5), native check if available;
  same terminology across languages via a glossary.

### 2.5 Other people
- **Risk:** publishing someone without consent: the person in photo M-05, students' names in the platform screenshot,
  reviewers.
- **Controls:** M-05 is not published without written consent (message screenshot kept privately); the student name is
  blurred; reviews show first names only, as Preply itself does.

### 2.6 Reputation and appropriateness (owner-accepted risk)
- **Risk:** the Preply banner uses Soviet symbols and a "free vodka" joke; the AI image shows a beer can. The site is
  graded by a university teacher and seen by potential students, some of whom may find this offensive or unprofessional.
- **Decision (Rodion, DEC-12, DEC-13):** keep both. They are part of the "contrast" concept and his real marketing style.
- **Mitigation:** captions give context (humorous ad made for Preply; AI-generated image); no glorification of alcohol
  beyond the joke; Rodion can explain the choice at the demo. Revisit if the teacher objects at a checkpoint.

### 2.7 Account security
- **Risk:** hosting (InfinityFree), GitHub, Preply, YouTube accounts are compromised; passwords leak via the report.
- **Controls:** 2FA on GitHub and Google/YouTube; unique passwords in a password manager; no credentials in the repo,
  report or `04_Demo.txt` (TSIS forbids submitting them); FTP password only in the FTP client, never in files.

### 2.8 Visitors' accounts (DEC-41)
- **Risk:** the site now stores data of other people (user names, password hashes) and can be attacked: password
  guessing, stolen or forged tokens, CSRF, a leaked database or secret. People reuse passwords, so a leaked hash list
  would hurt them elsewhere.
- **Controls:** data minimisation (name + bcrypt hash, nothing else); hashed IPs deleted after a day; account deletion
  by the user; rate limits; JWT HS256 with the secret only on the server; httpOnly + SameSite=Strict cookie; JSON-only
  POST with an `Origin` check; the privacy statement on Contact explains all of it in 4 languages (privacy1, privacy5).
- **Residual risk:** InfinityFree is shared hosting; a breach of the host would expose hashes (bcrypt slows cracking).
  Open sign-up means anyone can see the collection after registering: the photos must be ones Rodion is fine to show
  to strangers.

## 3. Contact method
Telegram (`t.me/V7qq1`), email (revealed on click, not in plain HTML — DEC-21) and the Preply profile. No phone, no home
address. Recommendation to Rodion: a separate address for the site would keep the main inbox free of spam.

## 4. Privacy statement (draft for the Contact page)
Updated 2026-12-04 (DEC-41): the live text is `contact.privacy1…privacy5` in `src/locales/`; it now says that signed-in
users get one sign-in cookie and what an account stores. The draft below is the original version.

> This site has no cookies, analytics or trackers and does not collect any data. Your language choice is saved only in
> your own browser. Videos open on YouTube under YouTube's own privacy policy. Photos are published with metadata
> removed. If you appear on this site and want something removed, contact me through the links above.
