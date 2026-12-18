<div align="center">

<img src="docs/bench-mark.svg" width="56" height="56" alt="" />

# Bench

**Notes, snippets, dev utilities and a focus timer — in one quiet, keyboard-first tab.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-6EE7B7?style=flat-square&logo=githubpages&logoColor=052E1F)](https://ritsukasu.github.io/bench/)
![React](https://img.shields.io/badge/React_18-0A0A0B?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_5-0A0A0B?style=flat-square&logo=vite&logoColor=FFD62E)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0A0A0B?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Local-First](https://img.shields.io/badge/Local--First-0A0A0B?style=flat-square&logo=databricks&logoColor=6EE7B7)

</div>

<br />

![Bench — command palette over the Smart Scratchpad](docs/screenshots/hero-dashboard.png)

## Why

Quick dev chores usually mean ten open tabs: a JSON formatter, a contrast checker, a Base64 decoder, a timer, a notes app. Bench puts them in one fast, offline-capable page with no account, no backend and no tracking.

## Features

- **Command palette** — `Ctrl K` / `⌘ K` fuzzy-searches tools, notes, snippets and actions. Type anything that doesn’t match and press `↵` to turn it into a note.
- **Smart Scratchpad** — autosaving Markdown notes with live preview (`Ctrl E`), task lists, syntax-highlighted code fences, pin-to-top, word/character counts and one-click `.md` export.
- **Snippet Vault** — tagged snippets for JavaScript, Python, C#, SQL, HTML and CSS with syntax highlighting, language/tag filters, full-text search and one-key copy (`C`).
- **Dev Utilities**
  - JSON formatter and validator: beautify (2/4/tab) or minify, with exact line/column errors and a jump-to-error button
  - Color converter (HEX ↔ RGB ↔ HSL, alpha supported) and WCAG contrast checker with live AA/AAA badges
  - Base64 (UTF-8 safe, URL-safe alphabet) and URL encoder/decoder with clear error messages
- **Focus Timer** — adjustable Pomodoro intervals, long-break cycles, a progress ring, daily stats and a gentle chime synthesized with the Web Audio API (no audio files). The timer survives reloads and shows in the tab title.
- **Undo, everywhere it matters** — deleting a note or snippet shows a toast with **Undo**.
- **Accessible by default** — full keyboard navigation, visible focus rings, labelled icon buttons, and text tokens that meet WCAG AA in both themes.

## Gallery

| Snippet Vault | JSON Formatter |
| :---: | :---: |
| ![Snippet Vault with SQL snippet and tags](docs/screenshots/snippet-vault.png) | ![JSON formatter with validation stats](docs/screenshots/dev-utilities.png) |
| **WCAG Contrast Checker** | **Focus Timer** |
| ![Color converter and WCAG contrast checker](docs/screenshots/contrast-checker.png) | ![Focus timer mid-session](docs/screenshots/focus-timer.png) |

<details>
<summary>Mobile (390 × 844)</summary>
<br />

| Palette | Snippets | Utilities | Focus |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/hero-dashboard-mobile.png" width="200" alt="Command palette on mobile" /> | <img src="docs/screenshots/snippet-vault-mobile.png" width="200" alt="Snippet on mobile" /> | <img src="docs/screenshots/contrast-checker-mobile.png" width="200" alt="Color tools on mobile" /> | <img src="docs/screenshots/focus-timer-mobile.png" width="200" alt="Focus timer on mobile" /> |

</details>

## Keyboard shortcuts

Single-key shortcuts work whenever focus isn’t in a text field.

| Shortcut | Action |
| --- | --- |
| `Ctrl K` / `⌘ K` | Open / close the command palette |
| `N` | New note |
| `1` – `5` | Scratchpad · Snippets · Utilities · Focus · Settings |
| `/` | Search notes or snippets |
| `Ctrl E` / `⌘ E` | Toggle Markdown preview |
| `C` / `E` | Copy / edit the selected snippet |
| `Ctrl ↵` / `⌘ ↵` | Save snippet |
| `Space` · `R` · `S` | Start/pause · reset · skip the focus timer |
| `↑` `↓` `↵` | Move through and run palette results |
| `Esc` | Close the palette, cancel editing, clear a search |

## Local development

Requires Node 18+.

```bash
git clone https://github.com/ritsukasu/bench.git
cd bench
npm install
npm run dev          # http://localhost:5173
npm run build        # production build in dist/
npm run preview      # serve the build locally
```

Refresh the README screenshots from a fresh build:

```bash
npx playwright install chromium   # once
npm run build && npm run capture  # writes docs/screenshots/*.png
```

`npm run build:single` produces a single self-contained `dist-single/index.html` (fonts and scripts inlined) that works straight from the file system.

## Deploy to GitHub Pages

1. Push the repository to GitHub with `main` as the default branch.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main`. [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds the app and publishes `dist/`.
4. The site goes live at `https://ritsukasu.github.io/bench/`.

`vite.config.js` uses `base: './'`, so the build works under any repository name or custom domain without changes.

## Project structure

```
src/
├── lib/          Pure logic: storage schema, seed data, fuzzy search, JSON,
│                 color/contrast math, encoders, Markdown, tokenizer, Web Audio chime
├── state/        BenchStore (persisted state + actions), FocusTimer, Toasts
├── components/   Sidebar, CommandPalette, CodeBlock, UI primitives
└── views/        Scratchpad, Snippets, Utilities, Focus, Settings
```

## Privacy & data

Bench is 100% client-side. Notes, snippets, timer settings and stats live in your browser’s `localStorage` under one versioned key (`bench:v1`), and nothing is sent to a server. Because that data belongs to one browser profile, use **Settings → Backup → Export** to download a JSON backup and **Import** to restore it on another device. Imports are validated and you confirm them before anything is replaced.

<br />

<div align="center">

[![MIT License](https://img.shields.io/badge/License-MIT-6EE7B7?style=flat-square)](LICENSE)

</div>
