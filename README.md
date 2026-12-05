# Rodion Personal Website

A multilingual (Қазақша · Русский · English · Español) personal website built through a documented, AI-assisted
("vibe-coding") engineering process for the KBTU **Software Engineering — TSIS #01** assignment.

> **Live:** https://rodion-t.rf.gd (launched 2026-12-05, see [`docs/launch.md`](docs/launch.md)).
> **Status:** 🟡 T1–T7 and the launch done (agentic review: [`docs/agentic-review.md`](docs/agentic-review.md)); next:
> manual test with another person, translation review, report.
> Deadline: 2026-12-06.

## What this is

- A personal site about education (KBTU), studies, interests, achievements, projects and future plans
- Fully available in **Kazakh, Russian, English and Spanish**, desktop and mobile
- Dark, cinematic look: an animated intro, a starry canvas sky and motion (GSAP) that respects `prefers-reduced-motion`
- Deployed to **InfinityFree** over HTTPS: static files plus a small PHP API for accounts
- Every step is traceable: requirements → design → code → tests → AI review → launch

## Stack

React 19 · TypeScript · Vite · React Router · i18next · GSAP · plain CSS · PHP 7.4 + MySQL (accounts) · Vitest ·
Playwright · axe-core · GitHub Actions. Hosting: InfinityFree (Apache). Three.js and Tailwind were planned and dropped
(DEC-30).
Rationale and trade-offs: [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Documentation

| Document | Purpose |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Instructions for AI agents: scope, constraints, commands, conventions, acceptance criteria |
| [`docs/PLAN.md`](docs/PLAN.md) | Phases, day-by-day schedule, architecture draft, ideas, risks (RU) |
| [`docs/TSIS-CHECKLIST.md`](docs/TSIS-CHECKLIST.md) | Every assignment requirement → owner → evidence → status (RU) |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Decision log with who decided and trade-offs (RU) |
| [`docs/TECH-NOTES.md`](docs/TECH-NOTES.md) | Running notes on every technology used (RU) |
| [`docs/ai-log/`](docs/ai-log/) | Evidence of AI exchanges: exact prompts, outcomes, human evaluation |

## Getting started

```bash
# 1. AI tooling (optional, for working with Claude Code)
npx skills install          # restores agent skills pinned in skills-lock.json
# Claude Code picks up project plugins from .claude/settings.json automatically

# 2. App (available after the scaffold in Phase 3)
npm install
npm run dev
npm run build               # static output in dist/ → upload to InfinityFree htdocs/
```

## AI tooling used

- **Claude Code** (desktop app) with **Claude Opus 5.5**
- Agent skills: [`iart-ai/web-animation-skills`](https://github.com/iart-ai/web-animation-skills) (MIT),
  [`Harmitx7/tribunal-kit`](https://github.com/Harmitx7/tribunal-kit) → `60fps-animation` (MIT)
- Claude Code plugins: [`freshtechbro/claudedesignskills`](https://github.com/freshtechbro/claudedesignskills) (MIT)

## Author

**Rodion**, KBTU student. The author owns every decision, content choice, translation review, user test and the deployment;
the AI assistant proposes and generates, and each exchange is logged in [`docs/ai-log/`](docs/ai-log/).

## License

To be decided (see `docs/PLAN.md` → open questions). Personal content (texts, photos) is not licensed for reuse.
