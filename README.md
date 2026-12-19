<div align="center">

<img src="docs/bench-mark.svg" width="56" height="56" alt="" />

# Bench

**Notes, snippets, dev tools, and a focus timer in one quiet, keyboard-first tab.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-6EE7B7?style=flat-square&logo=githubpages&logoColor=052E1F)](https://ritsukasu.github.io/Bench/)
![React](https://img.shields.io/badge/React_18-0A0A0B?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_5-0A0A0B?style=flat-square&logo=vite&logoColor=FFD62E)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0A0A0B?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Local-First](https://img.shields.io/badge/Local--First-0A0A0B?style=flat-square&logo=databricks&logoColor=6EE7B7)

</div>

<br />

![Bench command palette over the Smart Scratchpad](docs/screenshots/hero-dashboard.png)

## Why

Replace ten open tabs with one offline-ready page. No account, no backend, and no tracking.

## Features

- **Command palette**: `Ctrl K` / `⌘ K` searches tools, notes, snippets, and actions. Press `↵` on a non-match to save it as a note.
- **Smart Scratchpad**: Autosaving Markdown notes with live preview (`Ctrl E`), task lists, code fences, pinning, word counts, and `.md` export.
- **Snippet Vault**: Tagged snippets for JS, Python, C#, SQL, HTML, and CSS with search, filters, and one-key copy (`C`).
- **Dev Utilities**:
  - JSON formatter/validator (2/4/tab or minify, line/column errors, jump-to-error)
  - Color converter (HEX ↔ RGB ↔ HSL, alpha) and WCAG AA/AAA contrast checker
  - UTF-8/URL-safe Base64 and URL encoder/decoder
- **Focus Timer**: Pomodoro cycles, progress ring, daily stats, Web Audio chime, tab-title countdown, and reload persistence.
- **Undo & accessibility**: Toast undo for deletes, keyboard navigation, focus rings, and WCAG AA text contrast.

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

## Shortcuts

Active outside text inputs.

| Key | Action |
| --- | --- |
| `Ctrl K` / `⌘ K` | Toggle command palette |
| `N` | New note |
| `1`–`5` | Switch views (Scratchpad, Snippets, Utilities, Focus, Settings) |
| `/` | Search notes or snippets |
| `Ctrl E` / `⌘ E` | Toggle Markdown preview |
| `C` / `E` | Copy or edit selected snippet |
| `Ctrl ↵` / `⌘ ↵` | Save snippet |
| `Space` · `R` · `S` | Start/pause, reset, or skip timer |
| `↑` `↓` `↵` | Navigate and run palette results |
| `Esc` | Close palette, cancel edit, or clear search |

## Run locally

Requires Node 18+.

```bash
git clone [https://github.com/ritsukasu/bench.git](https://github.com/ritsukasu/bench.git)
cd bench
npm install
npm run dev           # http://localhost:5173
npm run build         # dist/
npm run build:single  # single-file build in dist-single/index.html
