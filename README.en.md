<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce Avatar">
</p>

# StarsofDeduce.github.io

**Personal Operations Directory & Dual-Mode Virtual Workstation — Vanilla static site with strict CSP, SHA-256 vendored dependencies, and Sveltia CMS**

<sub>Zero-bundler dual-mode frontend · 5-panel Classic with 0ms continuous-audio PJAX · Desk OS virtual workstation · 3 themes &amp; 3 original audio tracks · Strict CSP &amp; SHA-256 vendored assets</sub>

<p>
  <a href="./README.md">简体中文</a>
  &nbsp;·&nbsp;
  <strong>English</strong>
  &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a>
  &nbsp;·&nbsp;
  <a href="./README.fr.md">Français</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/">Classic Site</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/desk.html">Desk OS</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/mobile.html">Mobile Stage</a>
  &nbsp;·&nbsp;
  <a href="#site-architecture">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#dual-mode-experience--shortcuts">Shortcuts</a>
  &nbsp;·&nbsp;
  <a href="#features--security-design">Security</a>
  &nbsp;·&nbsp;
  <a href="#publishing--cms-workflow">CMS Workflow</a>
  &nbsp;·&nbsp;
  <a href="#local-preview--maintenance">Local Preview</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/"><img src="https://img.shields.io/badge/Live-starsofdeduce.github.io-1267b5?style=flat-square" alt="Live Site"></a>
  <a href="https://starsofdeduce.github.io/desk.html"><img src="https://img.shields.io/badge/Desk%20OS-Virtual%20Workstation-0ea5e9?style=flat-square" alt="Desk OS"></a>
  <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%20%7C%20CSS%20%7C%20JS-1f6feb?style=flat-square" alt="Vanilla Stack">
  <img src="https://img.shields.io/badge/Security-Strict%20CSP%20%2B%20SHA--256%20Vendored-10b981?style=flat-square" alt="Strict CSP">
  <img src="https://img.shields.io/badge/CMS-Sveltia%20CMS%20%2B%20CF%20Worker-2782d5?style=flat-square" alt="Sveltia CMS">
</p>

</div>

---

## Overview

This repository hosts [starsofdeduce.github.io](https://starsofdeduce.github.io/) — **S/DEDUCE · Personal Operations Directory**. Built around *"Building order at the intersection of code, systems, and interfaces,"* it is a zero-bundler vanilla static frontend delivering three entry points — the **Classic Archive Site**, the **Desk OS Virtual Workstation**, and the **same-origin Mobile Stage** — with Blueprint Light / Obsidian Dark / Titanium Dark themes, a 3-track original audio engine, and a serverless GitHub + Sveltia CMS publishing pipeline.

---

## Site Architecture

```mermaid
flowchart LR
    A["GitHub Pages<br/>Vanilla Static Site (.nojekyll)"] --> B["Security &amp; Font Layer<br/>Strict CSP · DOMPurify · LinkPolicy · Local Fonts"]
    B --> C1["Classic Site (index.html)<br/>5 Panels · 0ms PJAX Audio · Command Palette"]
    B --> C2["Desk OS (desk.html)<br/>Persistent Windows · Tar V · Aplomb · Studio"]
    B --> C3["Mobile &amp; Direct Reader<br/>Bottom Tab Bar · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>Vendored Local Assets"] --> E["CF Worker OAuth<br/>public_repo · CSRF State"]
    E --> F["posts/*.md &amp; data/*.json<br/>YAML Frontmatter Commits"]
```

---

## Dual-Mode Experience & Shortcuts

| Entry Point | Purpose & Interaction |
| :--- | :--- |
| **Classic Archive Site** ([index.html](https://starsofdeduce.github.io/)) | Five core views (Overview / Articles / Systems / Lab / Identity). Archive supports *Newest / Oldest* sorting and clean word counts (no reading-duration UI). Same-origin PJAX article reading delivers zero flash, 1-click topbar navigation without interrupting audio, plus `CAPABILITY MATRIX` (7 domains / 25 skills) and a `BUILD LOG` timeline. |
| **Desk OS Workstation** ([desk.html](https://starsofdeduce.github.io/desk.html)) | Multi-window web desktop with **Aplomb Window Centering**, **Terminal** (Criterion / SKILL interactive CLI), **3-pane Archive Reader**, **Systems Matrix**, and a 3-chamber **Audio & Appearance Studio**. Features borderless layered elevation, true fullscreen maximization with an anchored floating rounded Dock (optically centered indicators and bottom scroll clearance), free-drag/grid-snapping desktop icons, context menu, and dual-layer layout persistence. |
| **Mobile & Direct Reader** ([mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`) | Responsive 5-tab bottom navigation, TOC drawer, font size, and focus mode on mobile. `mobile.html` hosts a same-origin device preview stage; `post.html` keeps standalone article URLs directly accessible. |

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Global | Open command palette (jump across panels, search posts & systems) |
| `Alt + V` | Desk OS | Toggle **Tar V** launcher (drag-to-reorder, auto-dismiss on blur) |
| `Alt + C` | Desk OS | **Aplomb** 0px visible-frame center on active window |
| `Alt + D` | Desk OS | Dual-pane split layout |
| `Alt + G` | Desk OS | Smart grid tiling for open windows |
| `Alt + Arrow Keys` | Desk OS | Nudge selected desktop icon along grid |
| `Esc` | Global | Skip intro assembly animation / close active overlay or drawer |

---

## Features & Security Design

| Area | Implementation |
| :--- | :--- |
| **Zero-Bundler Dual-Mode Frontend** | Pure HTML5 / CSS3 / vanilla JS deployed directly to GitHub Pages via `.nojekyll`; shared data model driven by `data/{posts-index,projects,skills}.json`. |
| **0ms PJAX & Continuous Audio** | `js/site.js` + `js/post.js` handle same-origin PJAX transitions (topbar links and brand jump directly in 1 click while keeping the same `<audio>` instance playing; `.back-link` returns to origin). `js/theme.js` initializes view state synchronously in `<head>` to prevent FOUC. Includes `Interface Drift` original 3-track BGM (`tools/generate_original_bgm.py`), unified 12-band equalizer, and cross-page fade. |
| **Three Themes & Bespoke Visuals** | Full support for **Blueprint Light**, **Obsidian Dark**, and **Titanium Dark** (including pseudo-3D signal polyhedron `js/signal.js`, equalizer, and audio deck). Desk OS ships 4 borderless faceted SVG app icons (`assets/visuals/icons/`) switching live between **Cobalt** (Blueprint Light / Obsidian Dark) and **Steel-Slate** (Titanium Dark) across all 6 surfaces (Desktop, Dock, Titlebars, Tar V, Alt+Tab, Minimap), plus CSS coordinate grid, Light/Dark Aurora & Void WebP wallpapers (zero metadata), and character art with theme-aware Studio thumbnails. |
| **Strict Content Security Policy** | Enforces `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` — zero inline scripts, inline styles, or unauthorized external origins. |
| **HTML Sanitization & Zero `innerHTML` Sandbox** | Rendered Markdown passes through vendored `DOMPurify 3.4.17` (`ALLOW_DATA_ATTR: false`, `SANITIZE_NAMED_PROPS: true`, dangerous tags/attrs stripped). `js/desk.js` and `js/mobile-stage.js` build DOM strictly without `innerHTML`, and `localStorage` state enforces schema validation (prototype-pollution safety, non-array progress map, finite bounds). `js/link-policy.js` applies `noopener noreferrer` to external links and strips non-HTTP(S) schemes via `MutationObserver`. |
| **Local Fonts & SHA-256 Vendoring** | Security-sensitive dependencies (`DOMPurify`, `Marked`, `Sveltia CMS`) and three font families (`IBM Plex Sans`, `JetBrains Mono`, 224-shard `MiSans` unicode-range) are vendored locally with SHA-256 hashes documented in [VENDORING.md](./VENDORING.md). |
| **Least-Privilege OAuth Gateway** | `cms-oauth-worker/` runs on a single Cloudflare Worker enforcing exact `ORIGINS` allowlisting, fixed `public_repo` scope, CSRF `state` cookies, and `Cache-Control: no-store` — secrets never enter this repository. |

---

## Publishing & CMS Workflow

1. **Web Admin (`/admin/`)**: Sign in with GitHub via the Cloudflare Worker OAuth gateway to edit `posts/*.md` visually in **Sveltia CMS** and commit directly to `main`.
2. **Manual Markdown Post**: Add `posts/<slug>.md` using the frontmatter schema defined in `admin/config.yml` and register it in `data/posts-index.json`:

```markdown
---
title: "Post Title"
description: "Short summary for archive cards and social previews"
date: "2026-10-20"
tags: ["Windows", "Systems"]
---

Article body...
```

> [!TIP]
> For Cloudflare Worker deployment, OAuth secrets, and domain migration instructions, see [cms-oauth-worker/README.md](./cms-oauth-worker/README.md).

---

## Local Preview & Maintenance

### Local Static Preview

Serve the repository over HTTP locally (required so `fetch('./posts/...')` and `fetch('./data/...')` work without `file://` restrictions):

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io

# Python built-in static server
python -m http.server 8080
```

Then open:
- Classic Archive Site: `http://127.0.0.1:8080/`
- Desk OS Workstation: `http://127.0.0.1:8080/desk.html`
- Mobile Preview Stage: `http://127.0.0.1:8080/mobile.html`

### Vendoring & Security Policy

- When updating files under `js/vendor/`, `admin/vendor/`, or `assets/fonts/`, verify and update their pinned SHA-256 hashes in [VENDORING.md](./VENDORING.md).
- Report security issues privately following [SECURITY.md](./SECURITY.md) rather than opening public issues.

---

<details>
<summary><strong>Repository Structure</strong></summary>

```text
StarsofDeduce.github.io/
├── index.html                  # Classic 5-panel site (0ms PJAX reader + command palette)
├── desk.html                   # Desk OS virtual workstation
├── mobile.html                 # Same-origin mobile preview stage
├── post.html                   # Standalone article reader
├── 404.html                    # Custom 404 page
├── styles/
│   ├── site.css                # Core layout, 3-theme tokens & identity visual system
│   ├── modules.css             # Systems matrix, lab terminal, palette & audio styles
│   ├── desk.css                # Desk OS borderless elevation, fullscreen Dock, Tar V & Studio
│   └── mobile-stage.css        # Mobile stage shell styles
├── js/
│   ├── theme.js                # Synchronous <head> theme/variant & view boot
│   ├── intro.js                # Wireframe assembly intro animation
│   ├── site.js                 # 5-panel nav, PJAX router, capability matrix & build log
│   ├── post.js                 # Frontmatter parser, DOMPurify sanitizer, TOC & progress
│   ├── desk.js                 # Zero-innerHTML Desk OS window manager, persistence & icons
│   ├── systems.js              # Architecture topology map & detail drawer
│   ├── lab.js                  # Interactive lab terminal (Criterion / SKILL)
│   ├── palette.js              # Global Ctrl+K command palette
│   ├── audio.js                # Original 3-track audio, 12-band equalizer & cross-page fade
│   ├── signal.js               # Pseudo-3D polyhedron signal telemetry canvas
│   ├── link-policy.js          # MutationObserver link scope & protocol guard
│   ├── mobile-stage.js         # Mobile preview stage controller
│   ├── marked.min.js           # Vendored Markdown parser (v15.0.12)
│   └── vendor/                 # SHA-256 pinned DOMPurify 3.4.17
├── data/
│   ├── posts-index.json        # Article index & metadata (also drives build log)
│   ├── projects.json           # 06 core systems matrix & topology config
│   └── skills.json             # 7 AI Agent domains & 25 skills catalog
├── posts/                      # Markdown technical articles (6 posts)
├── admin/                      # Sveltia CMS config, entry & vendored assets/fonts
├── cms-oauth-worker/           # Cloudflare Worker GitHub OAuth gateway & tests
├── assets/
│   ├── audio/                  # Interface Drift original 3 tracks (MP3 + preview WAV)
│   ├── fonts/                  # Vendored IBM Plex Sans / JetBrains Mono / MiSans shards
│   └── visuals/                # Character art & article imagery
│       ├── icons/              # 8 dual-theme static SVG app icons (Cobalt / Steel-Slate)
│       └── wallpapers/         # Light/Dark zero-metadata WebP wallpapers & Studio thumbs
├── tools/
│   └── generate_original_bgm.py # Original BGM generation script
├── samples/                    # Exploratory intro & signal-emblem prototypes
├── aplomb-logo.png             # Aplomb official logo (zero metadata)
├── tar-v-logo.png              # Tar V official logo (zero metadata)
├── VENDORING.md                # Vendored dependency inventory & SHA-256 hashes
├── SECURITY.md                 # Security disclosure policy
└── SITE-TODO.md                # Evolution notes
```

</details>
