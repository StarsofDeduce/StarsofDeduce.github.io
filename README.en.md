<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce Avatar">
</p>

# StarsofDeduce.github.io

**Personal Operations Directory & Dual-Mode Virtual Workstation — Vanilla static site with strict CSP, SHA-256 vendored dependencies, and Sveltia CMS**

<sub>Zero-bundler dual-mode frontend · Desktop tactical console Classic + isolated Mobile · Spatial-glass Desk OS · 3 themes, 3 tracks &amp; 3 playback modes · Strict-CSP Anime.js 4.5.0 motion</sub>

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

This repository hosts [starsofdeduce.github.io](https://starsofdeduce.github.io/) — **S/DEDUCE · Personal Operations Directory**. Built around *"Building order at the intersection of code, systems, and interfaces,"* it is a zero-bundler vanilla static frontend delivering three entry points — the **Desktop Tactical Classic & isolated Mobile site**, the **Spatial-Glass Desk OS Virtual Workstation**, and the **same-origin Mobile Stage** — with Ceramic Light / OLED Obsidian / Machined Titanium themes, an interruptible motion engine (vendored `Anime.js v4.5.0`), a 3-track / 3-mode original audio engine, and a serverless GitHub + Sveltia CMS publishing pipeline.

---

## Site Architecture

```mermaid
flowchart LR
    A["GitHub Pages<br/>Vanilla Static Site (.nojekyll)"] --> B["Security, Fonts &amp; Motion<br/>Strict CSP · DOMPurify · LinkPolicy · Anime.js 4.5.0"]
    B --> C1["Tactical Classic (index.html)<br/>Desktop Console · Dual-Skin Overlays · 0ms PJAX"]
    B --> C2["Desk OS (desk.html)<br/>Full-Stage Windows · Floating Dock · Tar V · Aplomb"]
    B --> C3["Mobile &amp; Direct Reader<br/>900px-Isolated Tabs · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>Vendored Local Assets"] --> E["CF Worker OAuth<br/>public_repo · CSRF State"]
    E --> F["posts/*.md &amp; data/*.json<br/>YAML Frontmatter Commits"]
```

---

## Dual-Mode Experience & Shortcuts

| Entry Point | Purpose & Interaction |
| :--- | :--- |
| **Classic Archive Site** ([index.html](https://starsofdeduce.github.io/)) | Desktop (`> 900px`) delivers a game-console tactical frame across five views (Overview / Articles / Systems with full-width constellation + sticky left `SYSTEMS LAYER` filter rail and 2-column cards / Lab / Identity), strictly decoupled from Desk OS and mobile via `styles/classic-tactical-*.css`. Same-origin PJAX delivers zero-flash reading without interrupting audio, alongside `CAPABILITY MATRIX` (7 domains / 25 skills) and a `BUILD LOG` timeline. |
| **Desk OS Workstation** ([desk.html](https://starsofdeduce.github.io/desk.html)) | VisionOS-inspired spatial-glass multi-window desktop with **Aplomb Window Centering** (right-aligned `<kbd>` pills), **Terminal** (Criterion / SKILL interactive CLI), **3-pane Archive Reader**, **Systems Matrix**, and a 3-chamber **Audio & Appearance Studio**. Maximized, Smart Grid (`Alt+G`), and Dual Split (`Alt+D`) windows span full-stage seamlessly behind the floating rounded Dock with automatic internal clearance; includes a bottom hotkey hint bar (auto-hiding on dock hover preview), free-drag/grid-snapping desktop icons, and dual-layer persistence. |
| **Mobile & Direct Reader** ([mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`) | Mobile (`<= 900px`) stays cleanly isolated from desktop tactical overrides with 5-tab bottom navigation, TOC drawer, font size, and focus mode. `mobile.html` hosts a same-origin device preview stage; `post.html` keeps standalone article URLs accessible with `Esc` focus-mode exit. |

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Global | Open command palette (jump across panels, search posts & systems) |
| `Alt + V` | Desk OS | Toggle **Tar V** launcher (drag-to-reorder, auto-dismiss on blur) |
| `Alt + C` | Desk OS | **Aplomb** 0px visible-frame center on active window |
| `Alt + D` | Desk OS | Dual-pane split layout |
| `Alt + G` | Desk OS | Smart grid tiling for open windows |
| `Alt + Arrow Keys` | Desk OS | Nudge selected desktop icon along grid |
| `Esc` | Global | Skip intro assembly animation / close active overlay or drawer / exit Reader focus mode |

---

## Features & Security Design

| Area | Implementation |
| :--- | :--- |
| **Zero-Bundler Dual-Mode Frontend** | Pure HTML5 / CSS3 / vanilla JS deployed directly to GitHub Pages via `.nojekyll`; shared data model driven by `data/{posts-index,projects,skills}.json`. |
| **0ms PJAX, Physical Motion & 3-Mode Audio** | `js/site.js` + `js/post.js` handle same-origin PJAX transitions (1-click topbar jumps preserving the live `<audio>` instance). `js/motion.js` wraps vendored `Anime.js v4.5.0` for interruptible spring physics, bidirectional view/overlay transitions, and View Transitions theme switching. `js/audio.js` provides `Interface Drift` original 3-track BGM (`tools/generate_original_bgm.py`), a 12-band equalizer, and persistent **Single Repeat / List Loop / Shuffle** playback modes styled distinctly per surface (tactical segmented bar vs glass pills) using MIT-licensed inline Lucide SVG icons. |
| **Three Themes & Dual-Skin Isolation** | Full support for **Ceramic Light**, **OLED Obsidian**, and **Machined Titanium** (including pseudo-3D signal polyhedron `js/signal.js`, equalizer, and audio deck). Desktop Classic (`> 900px`) and Desk OS maintain strictly independent skins for shared overlays (`Ctrl+K` palette, audio deck, drawers). Desk OS ships 4 borderless faceted SVG app icons (`assets/visuals/icons/`) switching live between **Cobalt** and **Steel-Slate** across 6 surfaces, plus 4 zero-metadata WebP wallpapers and theme-aware Studio thumbnails. |
| **Strict Content Security Policy** | Enforces `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` — zero inline scripts, inline styles, or unauthorized external origins. |
| **HTML Sanitization & Safe DOM Sandbox** | Rendered Markdown passes through vendored `DOMPurify 3.4.17` (`ALLOW_DATA_ATTR: false`, `SANITIZE_NAMED_PROPS: true`, dangerous tags/attrs stripped). `js/desk.js` builds DOM strictly without `innerHTML`, all remaining template sinks enforce strict escaping and same-origin checks, and `localStorage` state enforces schema validation (prototype-pollution safety, non-array progress map, finite bounds). `js/link-policy.js` applies `noopener noreferrer` to external links and strips non-HTTP(S) schemes via `MutationObserver`. |
| **Local Fonts & SHA-256 Vendoring** | Security-sensitive dependencies (`Anime.js 4.5.0`, `DOMPurify 3.4.17`, `Marked 15.0.12`, `Sveltia CMS`) and three font families (`IBM Plex Sans`, `JetBrains Mono`, 224-shard `MiSans` unicode-range) are vendored locally with SHA-256 hashes documented in [VENDORING.md](./VENDORING.md). |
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
│   ├── site.css                      # Core layout, 3-theme tokens & mobile visual system
│   ├── modules.css                   # Systems matrix, lab terminal, palette & base audio styles
│   ├── motion.css                    # Motion baseline, scroll reveals & interactive states
│   ├── classic-tactical-shell.css    # Desktop Classic (>900px) tactical console frame & HUD bars
│   ├── classic-tactical-views.css    # Desktop subviews & sticky Systems Layer filter rail
│   ├── classic-tactical-overlays.css # Desktop Classic isolated skins (Ctrl+K, Audio Deck, drawer)
│   ├── classic-tactical-reader.css   # Desktop standalone reader tactical frame & TOC rail
│   ├── desk.css                      # Spatial-glass Desk OS, full-stage Dock, Tar V & Studio
│   └── mobile-stage.css              # Mobile stage shell styles
├── js/
│   ├── theme.js                      # Synchronous <head> theme boot & View Transitions switch
│   ├── intro.js                      # Wireframe assembly intro (with svg.createDrawable)
│   ├── motion.js                     # Vendored Anime.js 4.5.0 interruptible motion bus
│   ├── site.js                       # 5-panel bidirectional routing, PJAX & build log
│   ├── post.js                       # Frontmatter, DOMPurify, TOC, focus mode & progress
│   ├── desk.js                       # Zero-innerHTML Desk OS full-stage manager & persistence
│   ├── systems.js                    # Topology map, layer counts & bidirectional detail drawer
│   ├── lab.js                        # Interactive lab terminal (Criterion / SKILL)
│   ├── palette.js                    # Global Ctrl+K command palette with bidirectional motion
│   ├── audio.js                      # Original 3-track audio, 3 playback modes & 12-band EQ
│   ├── signal.js                     # Pseudo-3D polyhedron signal telemetry canvas
│   ├── link-policy.js                # MutationObserver link scope & protocol guard
│   ├── mobile-stage.js               # Mobile preview stage controller
│   ├── marked.min.js                 # Vendored Markdown parser (v15.0.12)
│   └── vendor/                       # SHA-256 pinned Anime.js 4.5.0 (MIT) & DOMPurify 3.4.17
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
