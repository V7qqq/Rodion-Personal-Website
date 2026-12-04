# T2 — Content inventory

Version 0.2 · 2026-12-03 · Owner: Rodion · Status: **draft for Checkpoint #01**

Every item on the site: where it comes from, who owns it, whether it is published, and its state in each language.
**Class:** `public` (published) · `private` (kept, not published) · `omitted` (not used at all) · `pending` (Rodion decides).
**Lang status:** ⬜ not written · ✍️ draft · ✅ reviewed (every language is reviewed by Rodion — TSIS T5).

## 1. Text content

| ID | Item | Page | Source | Class | en | ru | kk | es |
|---|---|---|---|---|---|---|---|---|
| C-01 | Name "Rodion" (surname as initial "T." like on Preply) | all | Rodion | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-02 | Short intro + "Code · Teach · Play" concept | Home | Rodion's brief | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-03 | KBTU, SITE (School of IT and Engineering), Information Systems, 3rd year, English-taught | Education | Rodion | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-04 | Previous school: КГУ «Общеобразовательная школа №76», Almaty | Education | Rodion | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-05 | Completed subjects (names only — no codes, no grades) + current semester | Education | Rodion's KBTU transcript (screenshot, **not published**: contains grades and full name) | public — list in §1a | ⬜ | ⬜ | ⬜ | ⬜ |
| C-06 | Project: "Russian with Rodion" — learning platform for his students (textbook «Привет, Россия!» A1: textbook, flashcards, trainer, dictionary, grammar, reading rules, homework), login-protected, on Vercel | Code, Teaching | Rodion; repo `websiterodion` (private) | public (description + screenshot), code private | ⬜ | ⬜ | ⬜ | ⬜ |
| C-07 | Project: KBTU 1:1 (Blender + Minecraft) | — | repo `kbtu-minecraft` | omitted — Rodion: "only the Russian site" (DEC-20) | — | — | — | — |
| C-08 | Course projects (Smart Campus, Task Tracker, Cybersite) | — | public repos | omitted (DEC-20) | — | — | — | — |
| C-09 | VocalGame | — | repo (private) | omitted (DEC-20) | — | — | — | — |
| C-10 | Forks (allkaraoke, beebo-board, dpgsim, online-shop) | — | forks of others' repos | omitted unless Rodion contributed (then "contribution", not "my project") | — | — | — | — |
| C-10a | Beebo Board: Rodion **contributes** (15 commits in `DTravkov/beebo-board`, GitHub API 2026-12-03); screenshot from Rodion | Code | GitHub, README, Rodion | public, as a contribution (DEC-29) | ⬜ | ⬜ | ⬜ | ⬜ |
| C-11 | Tutoring: Russian tutor 3 years, levels A0–B2; Ok-Bolashak educational centre (Tutor 2022–2025, Professional Tutor 2025–2026); Preply "Professional Tutor" with verified certificate | Teaching | public Preply profile, Rodion | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-12 | Preply stats snapshot **as of 2026-12-03**: rating 4.9 · 26 reviews · 452 lessons | Teaching | public Preply profile | public (with date + link) | ⬜ | ⬜ | ⬜ | ⬜ |
| C-13 | Teaching method: Russian through music, literature and culture; 80/20 speaking | Teaching | Preply "About me" (Rodion's own text, rewritten for the site) | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-14 | 2–3 student reviews (first name, date) — candidates: Hugo (2026-06-02, 51 lessons), Sue (2026-10-18), Sydney (2026-10-15) | Teaching | Preply reviews; authors = students | public, **first names only**; Rodion picks and copies the text himself | ⬜ | ⬜ | ⬜ | ⬜ |
| C-15 | Languages: Russian native, English C1, Kazakh A1 | — | Preply profile | omitted — removed from Teaching by Rodion on 2026-12-03 | — | — | — | — |
| C-16 | Music: guitar (main), some piano; taste: rock, grunge, the 90s, 70s Pink Floyd | — | Rodion | replaced by C-25 on 2026-12-03 (genres no longer shown) | ⬜ | ⬜ | ⬜ | ⬜ |
| C-17 | Favourite artists / top songs (from his Spotify) | — | Rodion's Spotify (screenshot) | omitted — removed by Rodion on 2026-12-03 ("Убери информацию о песнях") | — | — | — | — |
| C-18 | Future plans: grow as a programmer and as a teacher; become an authority in both | Future | Rodion | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-19 | Achievements | Home/Teaching | 452 lessons, 4.9 rating, Professional Tutor badge; **TODO(rodion)**: others (olympiads, hackathons, certificates)? | pending | ⬜ | ⬜ | ⬜ | ⬜ |
| C-20 | Extracurricular | Education | tutoring at Ok-Bolashak, music; **TODO(rodion)**: clubs / events at KBTU? | pending | ⬜ | ⬜ | ⬜ | ⬜ |
| C-21 | Contact: email (kept out of plain HTML/repo, revealed on click — DEC-21); Telegram removed by Rodion 2026-12-04 (DEC-36) | Contact | Rodion | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-22 | Privacy statement | Contact | written for the site; 2026-12-04: the line about grades now matches DEC-31 | public | ⬜ | ⬜ | ⬜ | ⬜ |
| C-24 | School average 4 (5-point scale) and UNT 125 of 140: reading literacy 10/10, mathematical literacy 9/10, mathematics 48/50, history of Kazakhstan 11/20, informatics 47/50 | Education | Rodion (chat 2026-12-03, screenshot of the UNT result — **not published**) | public (DEC-31) | ✍️ | ✍️ | ✍️ | ✍️ |
| C-25 | Music story: guitar, sometimes piano, loves singing; started on piano at 12, then guitar; self-taught; "music keeps me going, can't live without it" | Music | Rodion (chat 2026-12-03) | public | ✍️ | ✍️ | ✍️ | ✍️ |
| C-26 | Local time in Kazakhstan (UTC+5), computed in the visitor's browser | Contact | written for the site (DEC-34) | public, pending Rodion's OK | ✍️ | ✍️ | ✍️ | ✍️ |
| C-23 | UI strings: navigation, buttons, language names, 404, video controls, alt texts, `<title>`, meta descriptions | all | written for the site | public | ⬜ | ⬜ | ⬜ | ⬜ |

## 1a. Subjects (from transcript, names only)

Grades, scores and course codes are **omitted** (TSIS forbids publishing grades). Descriptions are written later and
checked by Rodion (TSIS: "accurate descriptions").

| Year · term | Subjects |
|---|---|
| 2024–25 Fall | Programming Principles I · Calculus 1 · Linear Algebra for Engineers · Information and Communication Technologies · History of Kazakhstan · English (Upper-Intermediate B2) |
| 2024–25 Spring | Programming Principles II · Discrete Structures · Calculus 2 · Socio-political module (political science, sociology, cultural studies, psychology) · English (B2) |
| 2025–26 Fall | Algorithms and Data Structures · Computer Systems Architecture · Databases · Statistics · Kazakh language 1 (A1) · Physical Education |
| 2025–26 Spring | Web Development · Object-Oriented Programming and Design · IT Infrastructure and Computer Networks · Polygonal 3D Modeling in Blender I · Kazakh language 2 (A2) · Physical Education |
| 2026–27 Fall (**in progress**) | Software Development Tools · Introduction to Open Source · Fundamentals of Information Systems · Cybersecurity Fundamentals · Business Fundamentals for Information Systems · Business Negotiations and Correspondence |

Shown on the site grouped by theme (Programming · Math · Systems & Data · Design & 3D · Languages & Humanities),
with in-progress courses marked as current.

## 2. Images and video

All originals stay **outside the repo** in `Desktop/software website/`. Published versions are produced by the asset
pipeline (resize, WebP, metadata stripped) into `public/media/`.

| ID | File | What it shows | Owner / source | GPS in EXIF | Class | Use |
|---|---|---|---|---|---|---|
| M-01 | park selfie (sent in chat, 1020×1020; saved as `main-photo-candidate (park selfie).webp`) | Rodion, outdoors | Rodion | no | public — **main photo** (confirmed by Rodion) | Home hero |
| M-02 | `IMG_3875.JPG` | Rodion in a university classroom with a laptop | Rodion (iPhone) | **YES → strip** | public | Education |
| M-03 | `photo_2026-05-13_18-51-40.jpg` | Rodion, selfie at home | Rodion | no | public | Future / About |
| M-04 | `photo_2026-01-29_01-06-58.jpg` | Rodion, selfie outdoors | Rodion | no | pending | contrast collage |
| M-05 | `photo_2026-04-08_13-10-26.jpg` | Rodion **with another person**, others in background | Rodion | no | **pending** — needs that person's consent, else omitted | — |
| M-06 | `Gemini_Generated_Image_…jpg` | AI-generated image: "cybersecurity" scene, laptop, beer can | generated with Google Gemini by Rodion | no | public (DEC-13) — **must be labelled "AI-generated image"**; not presented as a real photo | Code |
| M-07 | `preply.JPG` | Rodion in costume (ushanka, striped shirt), Soviet flag, guitar on the wall; image stored upside down | Rodion (iPhone) | **YES → strip** | public (DEC-12) | Teaching |
| M-08 | `preply 2.jpg` | Rodion's Preply promo banner "BOSS RODION" (Soviet symbols, "free vodka" joke) | Rodion's own design | no | public (DEC-12), with caption explaining it is a humorous ad | Teaching |
| M-09 | screenshot of `websiterodion.vercel.app/lesson/2` | Rodion's learning platform | Rodion | no | public **after edits**: blur the student's name in the sidebar; textbook page scans belong to the textbook's publisher → crop or blur. **Done 2026-12-03:** student name and address bar cropped out, no blur (Rodion: nothing confidential, DEC-29) → `platform-lesson.jpg` | Code / Teaching / menu |
| M-11 | Beebo Board screenshot (1280×800) → `beebo-board.jpg` | the whiteboard app with sample sticky notes | Rodion | no | public (DEC-29) | Code / menu |
| M-12 | five photos of T-shirts (sent in chat 2026-12-04, 2000×1500 each) | Rodion's T-shirts on hangers on a blanket; no people, no documents, no text but the prints | Rodion | no | **restricted** (signed-in visitors only, DEC-41): rotated upright, cropped 3:4, WebP without metadata; kept only in `htdocs/api/_private/shirts/` on the server, not in git or the build; titles say only the colour and the print (DEC-42) | My T-shirt collection |
| M-10 | Spotify screenshot | his playlist | Rodion; album covers © labels | no | omitted (used only as a source for C-17) | — |
| V-01 | `1 video.MOV` (38 s, 720×1280, 15 MB) | Rodion playing electric guitar at home | Rodion | — | public as clip ≤ 4 MB + full on YouTube | Music |
| V-02 | `2 video.MOV` (72 s, 720×1280, 27 MB) | Rodion playing electric guitar standing | Rodion | — | public as clip ≤ 4 MB + full on YouTube | Music |

**2026-12-03:** the second (16:9) YouTube video was taken off the Music page by Rodion; one vertical clip stays.
| V-03 | `3 video.mp4` (181 s, 720×1280, 73 MB) | Rodion playing guitar, close-up | Rodion | — | public as clip ≤ 4 MB + full on YouTube | Music |

**Videos are covers.** Song titles are **not** named on the site (Rodion's decision, DEC-24); captions say "guitar cover".
**TODO(rodion):** YouTube links after upload.

## 3. External items (fonts, icons, libraries, 3D)

Filled in during design (T3) in `docs/CREDITS.md`: every font, icon set, 3D model/texture and code library with source and license.
