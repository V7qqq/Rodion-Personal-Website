# Design system v0.1 — "Three strings"

Version 0.1 · 2026-12-03 · Owner: Rodion · Made with the `frontend-design` skill (Claude Code)

## 1. Subject, audience, job

- **Subject:** one person with three sides that look unrelated: Information Systems student who codes, professional
  Russian tutor (452 lessons), rock guitarist (grunge, the 90s, 70s Pink Floyd). They meet in one place: he teaches
  language *through music* and built software for his students.
- **Audience:** grader first (must find everything fast), then Preply learners, classmates, music friends.
- **Primary job:** show the contrast and the connection in the first five seconds, then get out of the way of the content.

## 2. Concept

A guitar has strings of different materials that sound like one instrument. The site has **three strings: Code, Teach,
Play**. On the home page they are stretched across the screen as a real-time 3D scene; touching a string makes it
vibrate, and each string is a link to its side of Rodion's life. Everything else on the site is quiet, like liner notes
for that one loud moment.

## 3. Tokens

### Colour (stage lighting on a dark hall, string materials)

| Name | Hex | Role | Contrast on Stage |
|---|---|---|---|
| Stage | `#151B2B` | page background: a dark concert hall, deep blue rather than black | — |
| Riser | `#1F2740` | raised surfaces: header on scroll, menu, figure captions | — |
| Liner | `#ECE5D8` | body text: warm paper of liner notes | 13.70 : 1 |
| Smoke | `#9AA3B5` | secondary text, captions, dates | 6.77 : 1 |
| Tungsten | `#F2A33A` | the only UI accent: links, focus ring, active language, Play string | 8.23 : 1 |
| Steel | `#B8C4DA` | Code string (plain steel string) | 9.76 : 1 |
| Bronze | `#C99A5B` | Teach string (wound bronze string) | 6.75 : 1 |

All text pairs pass WCAG AA (≥ 4.5 : 1) and most pass AAA. Steel and Bronze are used only for the strings and their
labels, never as body text colours. Ratios were calculated with the WCAG relative-luminance formula (script in the AI log).

### Type

| Role | Family | Why this one | License |
|---|---|---|---|
| Display: name, page titles, string labels | **Oswald** (200–700) | condensed grotesque of gig posters and band names; tall letters let long Kazakh words fit | OFL-1.1 |
| Text: everything people read | **Literata** (400, 400 italic, 600) | a serif made for long-form reading: liner notes, not a dashboard | OFL-1.1 |
| Code fragments (Code page only) | **IBM Plex Mono** (400) | only where real code is shown, never for labels | OFL-1.1 |

**Glyph check (done 2026-12-03 with fontTools):** each candidate was downloaded and its character map tested for
Kazakh `әғқңөұүһі` + capitals, Russian `ёйщъ`, Spanish `ñáéíóúü¿¡`, `«»—№`.
Rejected because Kazakh letters are missing: **Unbounded, Alumni Sans, JetBrains Mono, IBM Plex Sans Condensed**,
even though all of them list a "cyrillic-ext" subset. Passed: Oswald, Literata, IBM Plex Mono (also Golos Text, Onest,
Spectral, PT Sans Narrow, PT Mono, Fira Code, Roboto Condensed as fallbacks).

Fonts are self-hosted (`@fontsource/*`), no Google Fonts requests (privacy, CSP).

### Type scale (perfect fourth, 1.333, base 18 px)

| Token | Size | Use |
|---|---|---|
| `--step--1` | 13.5 px | captions, dates |
| `--step-0` | 18 px | body (Literata, line-height 1.65, max 66 ch) |
| `--step-1` | 24 px | lead paragraph |
| `--step-2` | 32 px | section heading (Oswald 500) |
| `--step-3` | 42.6 px | page title, mobile |
| `--step-4` | 56.8 px | page title, desktop |
| `--step-hero` | clamp(72 px, 16vw, 220 px) | the name on Home (Oswald 600, tight tracking −0.01em) |

Sentence case everywhere. No all-caps labels, no eyebrow labels above headings.

### Space and shape

- Spacing: 4 px base, steps 8 / 12 / 16 / 24 / 32 / 48 / 72 / 112.
- Radius: 2 px on media and buttons; content is not chopped into cards.
- Layout: 12-column grid, max width 1200 px, text column 66 ch, **left-aligned**; media can break out to full width.
- Motion: one orchestrated moment (strings on Home). Elsewhere motion only answers actions: menu opens, a string is
  plucked, language changes. Page transition: a 200 ms cross-fade. `prefers-reduced-motion` → strings become a static
  drawing, transitions instant.

## 4. Layout concepts (ASCII)

```
HOME, desktop                                   HOME, mobile (360)
┌──────────────────────────────────────────┐   ┌──────────────────┐
│ Rodion        Education Code Teach Music  │   │ Rodion   [Қаз][≡]│
│               Future Contact   [Қаз Рус…] │   ├──────────────────┤
│                                           │   │ RODION           │
│ RODION            (huge Oswald name)      │   │ ── Code ──────── │
│ Code ════════════════════════════════════ │   │ ── Teach ─────── │
│ Teach ═══════════════════════════════════ │   │ ── Play ──────── │
│ Play ════════════════════════════════════ │   │ [photo]          │
│ (three 3D strings, pluck on hover/tap)    │   │ intro text       │
│ ┌───────┐ intro: who I am in 3 sentences  │   │ ...              │
│ │ photo │                                 │   └──────────────────┘
│ └───────┘                                 │
└──────────────────────────────────────────┘
```

## 5. Review against generic defaults (skill step 2)

| Generic default that the first draft drifted toward | What changed and why |
|---|---|
| Near-black `#0B0B0B` + one bright accent | Background is a deep stage **blue** `#151B2B`; the accent is **tungsten stage light**, not acid green or vermilion; two more colours come from real string materials |
| "Code · Teach · Play" with middle dots as a meta string | Three words stand alone as the labels of three strings, no separators |
| Stats as a big number with a small label (452 / 4.9 / 26) | Teaching numbers are written inside a sentence of the intro, set in Oswald, with the snapshot date |
| Identical rounded cards for subjects and projects | Subjects are a list grouped by theme under a semester timeline (a real sequence, so the timeline is justified); one project is a long-form case study |
| Monospace for small labels | Mono is used only where real code appears |
| Fade-and-slide-up on every section | Content is static; the only autonomous motion is the strings on Home |
| Unbounded (first pick for a "rock" display face) | Rejected after the glyph test: no Kazakh letters |

## 6. Principles

1. **One loud moment, everything else is liner notes.** The strings are the memorable element; pages stay calm.
2. **Every language is first-class.** Kazakh titles are often 30–40 % longer than English: layouts are tested with kk text.
3. **Truth over polish.** Real photos, real numbers with dates, AI-generated image labelled as such.
4. **Works without the show.** No WebGL, reduced motion, slow phone: all content is still there.
