<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce Avatar">
</p>

# StarsofDeduce.github.io

**Personal Operations Directory & Technical Blog — Static site with strict CSP, SHA-256 vendored dependencies, and Sveltia CMS**

<sub>Zero-bundler vanilla web · Strict CSP · DOMPurify sanitization &amp; link-policy guard · Cloudflare Worker OAuth backend</sub>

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
  <a href="https://starsofdeduce.github.io/">Live Site</a>
  &nbsp;·&nbsp;
  <a href="#site-architecture">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#features--security-design">Security</a>
  &nbsp;·&nbsp;
  <a href="#publishing--cms-workflow">CMS Workflow</a>
  &nbsp;·&nbsp;
  <a href="#local-preview--maintenance">Local Preview</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/"><img src="https://img.shields.io/badge/Live-starsofdeduce.github.io-1267b5?style=flat-square" alt="Live Site"></a>
  <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%20%7C%20CSS%20%7C%20JS-1f6feb?style=flat-square" alt="Vanilla Stack">
  <img src="https://img.shields.io/badge/Security-Strict%20CSP%20%2B%20SHA--256%20Vendored-10b981?style=flat-square" alt="Strict CSP">
  <img src="https://img.shields.io/badge/CMS-Sveltia%20CMS%20%2B%20CF%20Worker-2782d5?style=flat-square" alt="Sveltia CMS">
</p>

</div>

---

## Overview

This repository hosts [starsofdeduce.github.io](https://starsofdeduce.github.io/) — **S/DEDUCE · Personal Operations Directory**. Built around the theme *"Building order at the intersection of code, systems, and interfaces,"* it is a zero-bundler static frontend featuring four interactive panels (Overview, Articles, Systems, Identity) paired with a serverless GitHub + Sveltia CMS publishing workflow.

---

## Site Architecture

```mermaid
flowchart LR
    A["GitHub Pages<br/>Static Site (.nojekyll)"] --> B["Security Layer<br/>Strict CSP · DOMPurify · LinkPolicy"]
    B --> C["Frontend Views<br/>4-Panel HUD · post.html Reader"]
    D["Sveltia CMS (/admin/)<br/>Vendored Local Assets"] --> E["CF Worker OAuth<br/>public_repo · CSRF State"]
    E --> F["posts/*.md<br/>YAML Frontmatter Commits"]
```

---

## Features & Security Design

| Area | Implementation |
| :--- | :--- |
| **Zero-Bundler Vanilla Web** | Pure HTML5, CSS3, and vanilla JS deployed directly to GitHub Pages via `.nojekyll`; includes a pseudo-3D canvas polyhedron signal meter (`js/signal.js`) and audio controls (`js/audio.js`). |
| **Markdown Article Reader** | `post.html` + `js/post.js` parses `posts/*.md` YAML frontmatter, generating an automatic TOC, reading progress bar, copyable code blocks, and related-post links. |
| **Strict Content Security Policy** | Enforces `default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'self'` — zero inline scripts, inline styles, or plugin objects. |
| **HTML Sanitization & Link Guard** | Rendered Markdown passes through vendored `DOMPurify 3.4.17` (forbidding `script`, `iframe`, `form`, `style`, `srcdoc`, etc.); `js/link-policy.js` observes DOM mutations to tag internal/external links (`noopener noreferrer`) and neutralize non-HTTP(S) links. |
| **SHA-256 Vendored Dependencies** | Security-sensitive browser dependencies (`DOMPurify`, `Sveltia CMS`, and admin WOFF2 fonts) are checked in locally with SHA-256 hashes documented in [VENDORING.md](./VENDORING.md) — no floating `@latest` CDN targets. |
| **Least-Privilege OAuth Gateway** | `cms-oauth-worker/` runs on a single Cloudflare Worker enforcing exact `ORIGINS` allowlisting, fixed `public_repo` scope, CSRF `state` cookies, and `Cache-Control: no-store` — secrets never touch this repo. |

---

## Publishing & CMS Workflow

1. **Web Admin (`/admin/`)**: Sign in with GitHub via the Cloudflare Worker OAuth gateway to author and commit `posts/*.md` directly to `main`.
2. **Manual Markdown Post**: Create `posts/<slug>.md` using the frontmatter schema defined in `admin/config.yml`:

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

Serve the repository over HTTP locally (required so `post.html` can `fetch('./posts/...')`):

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io
python -m http.server 8080
```

Open `http://127.0.0.1:8080/` in your browser.

- When updating vendored files under `js/vendor/` or `admin/vendor/`, update their pinned SHA-256 hashes in [VENDORING.md](./VENDORING.md).
- Report security issues privately following [SECURITY.md](./SECURITY.md).

---

<details>
<summary><strong>Repository Structure</strong></summary>

```text
StarsofDeduce.github.io/
├── index.html                  # Main 4-panel site entry
├── post.html                   # Markdown article reader
├── 404.html                    # Custom 404 page
├── styles/site.css             # Complete visual stylesheet
├── js/                         # site.js, post.js, link-policy.js, signal.js, audio.js, vendored DOMPurify
├── posts/                      # Markdown technical articles
├── admin/                      # Sveltia CMS config, entry & vendored assets/fonts
├── cms-oauth-worker/           # Cloudflare Worker GitHub OAuth gateway & tests
├── assets/                     # Visuals & audio assets
├── samples/                    # Exploratory signal-emblem prototypes
├── VENDORING.md                # Vendored dependency inventory & SHA-256 hashes
├── SECURITY.md                 # Security disclosure policy
└── SITE-TODO.md                # Evolution notes
```

</details>
