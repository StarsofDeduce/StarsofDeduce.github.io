<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="Avatar StarsofDeduce">
</p>

# StarsofDeduce.github.io

**Répertoire personnel d'opérations & poste de travail virtuel double mode — Site statique à CSP stricte, dépendances verrouillées SHA-256 et Sveltia CMS**

<sub>Frontend vanilla double mode sans bundler · Site classique 5 panneaux PJAX 0 ms sans coupure audio · Bureau virtuel Desk OS · 3 thèmes &amp; 3 pistes audio originales · CSP stricte &amp; actifs vérifiés SHA-256</sub>

<p>
  <a href="./README.md">简体中文</a>
  &nbsp;·&nbsp;
  <a href="./README.en.md">English</a>
  &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a>
  &nbsp;·&nbsp;
  <strong>Français</strong>
</p>

<p>
  <a href="https://starsofdeduce.github.io/">Site classique</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/desk.html">Desk OS</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/mobile.html">Aperçu mobile</a>
  &nbsp;·&nbsp;
  <a href="#architecture-du-site">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#double-mode--raccourcis">Raccourcis</a>
  &nbsp;·&nbsp;
  <a href="#fonctionnalités--sécurité">Sécurité</a>
  &nbsp;·&nbsp;
  <a href="#publication--cms">CMS</a>
  &nbsp;·&nbsp;
  <a href="#aperçu-local--maintenance">Aperçu local</a>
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

## Présentation

Ce dépôt héberge [starsofdeduce.github.io](https://starsofdeduce.github.io/) (**S/DEDUCE · Personal Operations Directory**). Construit autour de *« Mettre de l'ordre à la croisée du code, des systèmes et des interfaces »*, ce frontend vanilla sans bundler propose trois points d'entrée — le **site classique d'archives**, le **bureau virtuel Desk OS** et la **scène mobile même origine** — avec 3 thèmes (Blueprint Light / Obsidian / Titanium), 3 pistes audio originales et une chaîne de publication sans serveur GitHub + Sveltia CMS.

---

## Architecture du site

```mermaid
flowchart LR
    A["GitHub Pages<br/>Statique (.nojekyll)"] --> B["Sécurité &amp; Polices<br/>CSP Stricte · DOMPurify · LinkPolicy · Polices locales"]
    B --> C1["Site classique (index.html)<br/>5 panneaux · PJAX audio continu · Palette"]
    B --> C2["Desk OS (desk.html)<br/>Fenêtres persistantes · Tar V · Aplomb · Studio"]
    B --> C3["Mobile &amp; lecture directe<br/>Barre basse · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>Actifs locaux verrouillés"] --> E["CF Worker OAuth<br/>public_repo · État CSRF"]
    E --> F["posts/*.md &amp; data/*.json<br/>Commits Frontmatter"]
```

---

## Double mode & raccourcis

| Point d'entrée | Rôle et interactions clés |
| :--- | :--- |
| **Site classique** ([index.html](https://starsofdeduce.github.io/)) | Cinq vues principales (Aperçu / Articles / Solutions / Labo / Identité). Tri *Plus récent / Plus ancien* et compteur de mots épuré (sans indicateur de durée de lecture). Lecture PJAX même origine sans flash ni coupure audio (navigation barre haute en **1 clic**), `CAPABILITY MATRIX` (7 domaines / 25 compétences) et journal `BUILD LOG`. |
| **Bureau Desk OS** ([desk.html](https://starsofdeduce.github.io/desk.html)) | Poste multi-fenêtres avec **centrage Aplomb 0 px**, **terminal interactif** (Criterion / SKILL), **lecteur 3 panneaux**, **matrice des systèmes** et **studio audio & apparence**. Ombres étagées sans bordures lourdes, plein écran véritable avec Dock flottant arrondi toujours au-dessus (indicateurs centrés et marge de défilement en bas), icônes déplaçables/magnétiques et persistance double couche. |
| **Mobile & lecture directe** ([mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`) | Navigation basse 5 onglets, tiroir TOC, taille de police et mode lecture concentrée. `mobile.html` offre une scène de prévisualisation même origine ; `post.html` conserve des URL d'articles autonomes. |

| Raccourci | Portée | Action |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Global | Ouvrir la palette de commandes (navigation, articles, systèmes) |
| `Alt + V` | Desk OS | Ouvrir / fermer **Tar V** (réorganisation par glisser-déposer) |
| `Alt + C` | Desk OS | Centrer la fenêtre active au pixel près (**Aplomb** 0 px) |
| `Alt + D` | Desk OS | Disposition côte à côte en deux panneaux |
| `Alt + G` | Desk OS | Réorganiser les fenêtres ouvertes en grille |
| `Alt + Flèches` | Desk OS | Déplacer l'icône de bureau sélectionnée sur la grille |
| `Esc` | Global | Passer l'intro / fermer la fenêtre ou le tiroir actif |

---

## Fonctionnalités & sécurité

| Axe | Mise en œuvre |
| :--- | :--- |
| **Double mode sans compilation** | HTML5 / CSS3 / JS pur déployé via `.nojekyll` ; modèle de données unifié piloté par `data/{posts-index,projects,skills}.json`. |
| **PJAX 0 ms & audio continu** | `js/site.js` + `js/post.js` gèrent les transitions PJAX (les liens du bandeau supérieur et le logo redirigent en 1 clic en conservant l'instance `<audio>` ; le lien retour revient à la vue d'origine). `js/theme.js` initialise thème et vue dès `<head>` sans flash. Inclut les 3 pistes `Interface Drift` (`tools/generate_original_bgm.py`), un égaliseur 12 bandes et un fondu inter-pages. |
| **Trois thèmes & visuels sur mesure** | Support complet de **Blueprint Light**, **Obsidian Dark** et **Titanium Dark** (polyèdre signal `js/signal.js`, égaliseur et studio inclus). Desk OS intègre 4 icônes SVG géométriques sans bordure (`assets/visuals/icons/`) basculant en direct entre **Cobalt** (Blueprint Light / Obsidian) et **Gris acier** (Titanium) sur les 6 surfaces (bureau, Dock, barres de titre, Tar V, Alt+Tab, minimap), plus 4 fonds d'écran WebP sans métadonnées (grille CSS, aurore claire/sombre, vide clair/sombre, personnages) et miniatures dynamiques. |
| **CSP stricte** | `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` — zéro script inline, style inline ou origine externe non autorisée. |
| **Assainissement HTML & zéro `innerHTML`** | Markdown filtré par `DOMPurify 3.4.17` local (`ALLOW_DATA_ATTR: false`, `SANITIZE_NAMED_PROPS: true`). `js/desk.js` et `js/mobile-stage.js` n'utilisent aucun `innerHTML`, et `localStorage` valide strictement les schémas (anti-pollution de prototype, exclusion des tableaux invalides). `js/link-policy.js` applique `noopener noreferrer` et neutralise tout protocole non HTTP(S) via `MutationObserver`. |
| **Polices locales & SHA-256** | `DOMPurify`, `Marked`, `Sveltia CMS` et 3 familles de polices (`IBM Plex Sans`, `JetBrains Mono`, `MiSans` en 224 segments) sont verrouillés localement avec empreintes SHA-256 dans [VENDORING.md](./VENDORING.md). |
| **Passerelle OAuth minimale** | `cms-oauth-worker/` s'exécute sur un unique Cloudflare Worker avec liste blanche stricte `ORIGINS`, portée fixe `public_repo`, cookie `state` anti-CSRF et `Cache-Control: no-store`. |

---

## Publication & CMS

1. **Administration web (`/admin/`)** : connectez-vous via OAuth GitHub pour éditer `posts/*.md` dans **Sveltia CMS** et committer directement sur `main`.
2. **Ajout manuel** : créez `posts/<slug>.md` selon le schéma de `admin/config.yml` et référencez-le dans `data/posts-index.json` :

```markdown
---
title: "Titre de l'article"
description: "Résumé affiché sur les cartes et aperçus sociaux"
date: "2026-10-20"
tags: ["Windows", "Systèmes"]
---

Contenu de l'article…
```

> [!TIP]
> Le déploiement du Worker Cloudflare, les secrets OAuth et le changement de domaine sont détaillés dans [cms-oauth-worker/README.md](./cms-oauth-worker/README.md).

---

## Aperçu local & maintenance

Servez le dépôt en HTTP local (requis pour `fetch('./posts/...')` et `fetch('./data/...')`) :

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io
python -m http.server 8080
```

- Site classique : `http://127.0.0.1:8080/`
- Bureau Desk OS : `http://127.0.0.1:8080/desk.html`
- Aperçu mobile : `http://127.0.0.1:8080/mobile.html`

Mettez à jour les empreintes SHA-256 dans [VENDORING.md](./VENDORING.md) à chaque mise à jour sous `js/vendor/`, `admin/vendor/` ou `assets/fonts/`, et suivez [SECURITY.md](./SECURITY.md) pour tout signalement de sécurité.

---

<details>
<summary><strong>Arborescence du dépôt</strong></summary>

```text
StarsofDeduce.github.io/
├── index.html                  # Site classique 5 panneaux (PJAX 0 ms + palette)
├── desk.html                   # Bureau virtuel Desk OS
├── mobile.html                 # Scène de prévisualisation mobile même origine
├── post.html                   # Lecteur d'article autonome
├── 404.html                    # Page 404 personnalisée
├── styles/
│   ├── site.css                # Mise en page, variables 3 thèmes & identité
│   ├── modules.css             # Matrice systèmes, terminal labo, palette & audio
│   ├── desk.css                # Ombres sans bordure, Dock plein écran, Tar V & Studio
│   └── mobile-stage.css        # Coque de prévisualisation mobile
├── js/
│   ├── theme.js                # Initialisation synchrone thème/vue dans <head>
│   ├── intro.js                # Animation d'assemblage filaire
│   ├── site.js                 # Navigation 5 panneaux, routeur PJAX & build log
│   ├── post.js                 # Frontmatter, DOMPurify, sommaire & progression
│   ├── desk.js                 # Moteur Desk OS zéro innerHTML & persistance
│   ├── systems.js              # Topologie d'architecture & tiroir détail
│   ├── lab.js                  # Terminal interactif (Criterion / SKILL)
│   ├── palette.js              # Palette globale Ctrl+K
│   ├── audio.js                # 3 pistes originales, égaliseur 12 bandes & fondu
│   ├── signal.js               # Polyèdre signal pseudo-3D sur canvas
│   ├── link-policy.js          # MutationObserver garde de liens et protocoles
│   ├── mobile-stage.js         # Contrôleur de la scène mobile
│   ├── marked.min.js           # Parseur Markdown local (v15.0.12)
│   └── vendor/                 # DOMPurify 3.4.17 vérifié SHA-256
├── data/
│   ├── posts-index.json        # Index des articles (source du build log)
│   ├── projects.json           # 06 systèmes principaux & topologie
│   └── skills.json             # 7 domaines AI Agent & 25 compétences
├── posts/                      # Articles techniques Markdown (6 articles)
├── admin/                      # Configuration Sveltia CMS & actifs verrouillés
├── cms-oauth-worker/           # Passerelle OAuth GitHub sur Cloudflare Worker
├── assets/
│   ├── audio/                  # 3 pistes originales Interface Drift (MP3 + WAV)
│   ├── fonts/                  # IBM Plex Sans / JetBrains Mono / MiSans segmenté
│   └── visuals/                # Personnages et visuels d'articles
│       ├── icons/              # 8 icônes SVG double thème (Cobalt / Gris acier)
│       └── wallpapers/         # Fonds WebP clairs/sombres sans métadonnées & miniatures
├── tools/
│   └── generate_original_bgm.py # Script de génération de la bande-son originale
├── samples/                    # Prototypes d'intro et d'indicateur signal
├── aplomb-logo.png             # Logo officiel Aplomb (zéro métadonnée)
├── tar-v-logo.png              # Logo officiel Tar V (zéro métadonnée)
├── VENDORING.md                # Inventaire des dépendances & empreintes SHA-256
├── SECURITY.md                 # Politique de divulgation sécurité
└── SITE-TODO.md                # Notes d'évolution
```

</details>
