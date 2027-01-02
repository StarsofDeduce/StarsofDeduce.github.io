<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce Avatar">
</p>

# StarsofDeduce.github.io

**Personal Operations Directory & Dual-Mode Virtual Workstation — Vanilla static site with strict CSP, SHA-256 vendored dependencies, and Sveltia CMS**

<sub>Zero-bundler dual-mode frontend · Desktop tactical console Classic + isolated Mobile · Edge-drawer Desk OS · Ceramic Light / Matte Volt / Achromatic Mono · Strict-CSP Anime.js 4.5.0 motion</sub>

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
  <a href="#interface-preview">Preview</a>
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

This repository hosts [starsofdeduce.github.io](https://starsofdeduce.github.io/) — **S/DEDUCE · Personal Operations Directory**. Built around *"Building order at the intersection of code, systems, and interfaces,"* it is a zero-bundler vanilla static frontend delivering three entry points — the **Desktop Tactical Classic & isolated Mobile site**, the **Desk OS Virtual Workstation**, and the **same-origin Mobile Stage** — with **Ceramic Light / Matte Volt / Achromatic Mono** themes (100% de-glassified matte dark shells with full-color media & restrained semantic color hierarchy), an interruptible motion engine (vendored `Anime.js v4.5.0`), a 3-track / 3-mode original audio engine, and a serverless GitHub + Sveltia CMS publishing pipeline.

---

## Interface Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-light.webp" alt="Classic Desktop · Ceramic Light" /><br />
      <sub><strong>Classic Tactical Console · Ceramic Light</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-volt.webp" alt="Classic Desktop · Matte Volt" /><br />
      <sub><strong>Classic Tactical Console · Volt (Matte Carbon &amp; Acid Lime)</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-mono.webp" alt="Classic Desktop · Achromatic Mono" /><br />
      <sub><strong>Classic Tactical Console · Mono (Pure Achromatic Calibration Grid)</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-systems.webp" alt="Systems Matrix Split · Volt" /><br />
      <sub><strong>Systems Matrix · Sticky Layer Filter &amp; Semantic Status Accents</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/desk-volt.webp" alt="Desk OS · Matte Volt" /><br />
      <sub><strong>Desk OS · Volt (Edge Drawers, Synced Hotkey Hint &amp; 4-Color Icons)</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/desk-mono.webp" alt="Desk OS · Achromatic Mono" /><br />
      <sub><strong>Desk OS · Mono (Full-Viewport Stage &amp; 100% Matte Surfaces)</strong></sub>
    </td>
  </tr>
</table>

---

## Site Architecture

```mermaid
flowchart LR
    A["GitHub Pages<br/>Vanilla Static Site (.nojekyll)"] --> B["Security, Fonts &amp; Motion<br/>Strict CSP · DOMPurify · LinkPolicy · Anime.js 4.5.0"]
    B --> C1["Tactical Classic (index.html)<br/>Desktop Console · Dual-Skin Overlays · 0ms PJAX"]
    B --> C2["Desk OS (desk.html)<br/>Edge Auto-Hide Drawers · Full-Viewport Windows · Tar V · Aplomb"]
    B --> C3["Mobile &amp; Direct Reader<br/>900px-Isolated Tabs · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>Vendored Local Assets"] --> E["CF Worker OAuth<br/>public_repo · CSRF State"]
    E --> F["posts/*.md &amp; data/*.json<br/>YAML Frontmatter Commits"]
    F --> G["GitHub Actions (sync-content.mjs)<br/>Auto-sync Index · sitemap.xml · feed.xml · CSP Gate"]
```

---

## Dual-Mode Experience & Shortcuts

| Entry Point | Purpose & Interaction |
| :--- | :--- |
| **Classic Archive Site** ([index.html](https://starsofdeduce.github.io/)) | Desktop (`> 900px`) delivers a game-console tactical frame across five views (Overview / Articles / Systems with full-width constellation + sticky left `SYSTEMS LAYER` filter rail and 2-column cards / Lab / Identity), strictly decoupled from Desk OS and mobile via `styles/classic-tactical-*.css`. Same-origin PJAX delivers zero-flash reading without interrupting audio, alongside `CAPABILITY MATRIX` (7 domains / 25 skills) and a `BUILD LOG` timeline. |
| **Desk OS Workstation** ([desk.html](https://starsofdeduce.github.io/desk.html)) | Multi-window desktop (frosted spatial glass in Light; 100% matte solid surfaces in Dark) with **Aplomb Window Centering** (right-aligned `<kbd>` pills), **Terminal** (Criterion / SKILL interactive CLI), **3-pane Archive Reader**, **Systems Matrix**, and a 3-chamber **Audio & Appearance Studio**. Desktop topbar and Dock retract to subtle edge pull handles and reveal smoothly on edge approach or keyboard focus; the bottom hotkey hint stays visible on the desktop layer and slides in frame-accurate sync with the Dock. Maximized, Smart Grid (`Alt+G`), and Dual Split (`Alt+D`) windows unlock the full viewport; the `#cmd-trigger` capsule provides unified whole-button hover/press motion alongside free-drag/grid-snapping icons and dual-layer persistence. |
| **Mobile & Direct Reader** ([mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`) | Mobile (`<= 900px`) stays cleanly isolated from desktop tactical overrides with 5-tab bottom navigation, TOC drawer, font size, and focus mode. `mobile.html` hosts a same-origin device preview stage; `post.html` keeps standalone article URLs accessible with `Esc` focus-mode exit. |

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Global | Open command palette (jump across panels, search posts, systems, 25 skills & RSS) |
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
| **0ms PJAX, Precision Spring Motion & 3-Mode Audio** | `js/site.js` + `js/post.js` handle same-origin PJAX transitions (1-click topbar jumps preserving the live `<audio>` instance). `js/motion.js` wraps vendored `Anime.js v4.5.0` for interruptible spring physics, GPU-composited FLIP `glidePill` tabs, cached-rect zero-reflow pointer effects, bidirectional view/overlay transitions, and View Transitions theme switching. `js/audio.js` provides `Interface Drift` original 3-track BGM (`tools/generate_original_bgm.py`), a 12-band equalizer, and persistent **Single Repeat / List Loop / Shuffle** playback modes styled distinctly per surface (tactical segmented bar vs glass pills) using MIT-licensed inline Lucide SVG icons. |
| **Zero-Reflow Rendering & Performance** | Extended 315 KB `misans.css` font shards load asynchronously after first paint under strict CSP and desktop tactical stylesheets are media-gated at `min-width: 901px` (cutting render-blocking bytes by 68%–74% across all 4 entry pages with `index.html` `CLS = 0`); heavy referenced PNGs ship lossless zero-metadata WebP siblings (`avatar-cutout.webp`, `assets/visuals/posts/*.webp`); Desk OS window dragging runs purely on GPU `transform: translate3d` (0 drag-time layouts) with stutter-free `Alt+G` grid tiling; `js/signal.js` runs with zero per-frame gradient allocations, capped DPR (1–2×), and adaptive 30fps idle / 60fps active pacing. |
| **Three Themes & Dual-Skin Isolation** | Full support for **Ceramic Light**, **Volt** (matte `#070809/#0E1012` + acid-lime `#B8FF3B` CTA + architectural micro-grid), and **Mono** (pure `R=G=B` `#090909/#111111` + stark `#FFFFFF` CTA + vertical calibration lines), with automatic `localStorage` migration for legacy values (`obsidian → volt`, `titanium → mono`). Both dark themes eliminate cheap blur (`backdrop-filter: none`) while preserving full-color portraits, avatars, illustrations, and brand logos alongside a 4-tier cool-spectrum semantic color hierarchy (emerald / sky blue / indigo / glacial cyan) and a dual-tone 3D signal polyhedron (`js/signal.js`). Desk OS ships theme-matched borderless geometric SVG icons (`assets/visuals/icons/`: Cobalt in Light, 4 distinct functional hues in Volt & Mono) and zero-metadata WebP wallpapers. |
| **Strict Content Security Policy** | Enforces `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` — zero inline scripts, inline styles, or unauthorized external origins. |
| **HTML Sanitization & Safe DOM Sandbox** | Rendered Markdown passes through vendored `DOMPurify 3.4.17` (`ALLOW_DATA_ATTR: false`, `SANITIZE_NAMED_PROPS: true`, dangerous tags/attrs stripped). `js/desk.js` builds DOM strictly without `innerHTML`, all remaining template sinks enforce strict escaping and same-origin checks, and `localStorage` state enforces schema validation (prototype-pollution safety, non-array progress map, finite bounds). `js/link-policy.js` applies `noopener noreferrer` to external links and strips non-HTTP(S) schemes via `MutationObserver`. |
| **Local Fonts & SHA-256 Vendoring** | Security-sensitive dependencies (`Anime.js 4.5.0`, `DOMPurify 3.4.17`, `Marked 15.0.12`, `Sveltia CMS`) and three font families (`IBM Plex Sans`, `JetBrains Mono`, 224-shard `MiSans` unicode-range) are vendored locally with SHA-256 hashes documented in [VENDORING.md](./VENDORING.md). |
| **Least-Privilege OAuth Gateway** | `cms-oauth-worker/` runs on a single Cloudflare Worker enforcing exact `ORIGINS` allowlisting, fixed `public_repo` scope, CSRF `state` cookies, and `Cache-Control: no-store` — secrets never enter this repository. |

---

## Publishing & CMS Workflow

1. **Web Admin (`/admin/`)**: Sign in with GitHub via the Cloudflare Worker OAuth gateway to edit `posts/*.md` visually in **Sveltia CMS** and commit directly to `main`; `.github/workflows/sync-content.yml` automatically runs `tools/sync-content.mjs` to rebuild `data/posts-index.json`, `sitemap.xml`, and `feed.xml` (RSS 2.0), alongside OAuth worker tests and CSP/JSON validation.
2. **Manual Markdown Post**: Add `posts/<slug>.md` using the frontmatter schema defined in `admin/config.yml`, then run `node tools/sync-content.mjs` locally (or push to `main` for automatic CI sync) to update the index, sitemap, and RSS feed:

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
├── index.html                  # Classic 5-panel site (0ms PJAX reader + command palette + RSS)
├── desk.html                   # Desk OS virtual workstation
├── mobile.html                 # Same-origin mobile preview stage
├── post.html                   # Standalone article reader (dynamic OG / Canonical / BlogPosting JSON-LD)
├── 404.html                    # Custom 404 page (3-theme switcher + deep-path font resolution)
├── feed.xml                    # RSS 2.0 feed (auto-synced via sync-content.mjs)
├── sitemap.xml                 # XML sitemap (auto-synced via sync-content.mjs)
├── .github/workflows/
│   └── sync-content.yml        # Auto-sync posts index / sitemap / RSS & CI validation workflow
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
│   ├── lab.js                        # Interactive lab (Aplomb DWM / Tar V Glass / Signal 3D)
│   ├── palette.js                    # Global Ctrl+K palette (posts, systems, 25 skills, RSS & motion)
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
│   ├── audio/                  # Interface Drift original 3 tracks (192 kbps MP3)
│   ├── fonts/                  # Vendored IBM Plex Sans / JetBrains Mono / MiSans shards
│   └── visuals/                # Character art, 1200×630 zero-metadata OG card, article imagery & previews
│       ├── icons/              # 16 multi-theme SVG app icons (Cobalt / Volt / Mono 4-color)
│       ├── readme/             # 6 zero-metadata WebP interface showcase screenshots
│       └── wallpapers/         # Light/Dark zero-metadata WebP wallpapers & Studio thumbs
├── tools/
│   ├── sync-content.mjs        # Zero-dep posts index / sitemap / RSS sync & CSP/JSON validation script
│   └── generate_original_bgm.py # Original BGM generation script
├── samples/                    # Exploratory intro & signal-emblem prototypes
├── aplomb-logo.png             # Aplomb official logo (zero metadata)
├── tar-v-logo.png              # Tar V official logo (zero metadata)
├── VENDORING.md                # Vendored dependency inventory & SHA-256 hashes
├── SECURITY.md                 # Security disclosure policy
└── SITE-TODO.md                # Evolution notes
```

</details>
