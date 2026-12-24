# PageCraft

[![Live on Vercel](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://pagecraft-beige.vercel.app)

**Live Site:** https://pagecraft-beige.vercel.app

A zero-backend, client-side **personal webpage studio** — part Canva, part PowerPoint, part animated website builder. Create expressive digital resumes, love letters, mini portfolios, invites, or blank canvases, toggle between **Scroll Story** and **Interactive Slide Deck**, and export a lean, hardcoded static `.zip` ready to double-click locally or drop straight onto Vercel.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL Vite prints (typically `http://localhost:5173`).

## Common Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm test` | Run Vitest unit, component, and security regression tests |
| `npm run typecheck` | Run `tsc --noEmit` strict TypeScript check |
| `npm run build` | Build production static bundle to `dist/` |
| `npm run preview` | Preview the built `dist/` bundle locally |

## Deploying PageCraft Itself to Vercel

PageCraft is a pure static Vite + React app (no backend, no database, no env vars):
- Push this folder to a GitHub repo and import it in Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).

## How Users Save & Re-Edit Designs

There is intentionally **no browser auto-save / `localStorage` / `IndexedDB`**.
- Click **Export ZIP** to download a flat-root `.zip` containing `index.html`, `styles.css`, `app.js`, `assets/*`, `project.json`, `vercel.json`, and `README.md`.
- Click **Open** in PageCraft and pick that `.zip` (or a bare `project.json` — missing images show clickable replace placeholders) to resume editing anytime.
- Closing the tab with unexported edits triggers the browser's native unsaved-changes confirmation.

## For Future Developers & AI Agents

Start with [ARCHITECTURE.md](./ARCHITECTURE.md) — it maps every module, data schema contract, security invariant, parity rule, and step-by-step recipe for adding new themes, templates, layouts, animations, or element types.

Other docs:
- [Design Spec](docs/superpowers/specs/2026-12-24-pagecraft-design.md)
- [Implementation Plan](docs/superpowers/plans/2026-12-24-pagecraft.md)
