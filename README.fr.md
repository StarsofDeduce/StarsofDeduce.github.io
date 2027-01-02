<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="Avatar StarsofDeduce">
</p>

# StarsofDeduce.github.io

**Répertoire personnel d'opérations & poste de travail virtuel double mode — Site statique à CSP stricte, dépendances verrouillées SHA-256 et Sveltia CMS**

<sub>Frontend vanilla double mode sans bundler · Console tactique Classic bureau + Mobile isolé · Desk OS à tiroirs de bord · Ceramic Light / Volt mat / Mono achromatique · Anime.js 4.5.0 sous CSP stricte</sub>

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
  <a href="#aperçu-de-linterface">Aperçu</a>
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

Ce dépôt héberge [starsofdeduce.github.io](https://starsofdeduce.github.io/) (**S/DEDUCE · Personal Operations Directory**). Construit autour de *« Mettre de l'ordre à la croisée du code, des systèmes et des interfaces »*, ce frontend vanilla sans bundler propose trois points d'entrée — la **console tactique Classic bureau & sa version mobile isolée**, le **poste de travail Desk OS** et la **scène mobile même origine** — avec 3 thèmes (**Ceramic Light / Volt mat / Mono achromatique**, deux thèmes sombres 100 % mats sans flou avec médias en couleurs naturelles et hiérarchie sémantique sobre), un moteur d'animations physiques interruptibles (`Anime.js v4.5.0` local), 3 pistes et 3 modes de lecture audio, ainsi qu'une chaîne de publication sans serveur GitHub + Sveltia CMS.

---

## Aperçu de l'interface

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-light.webp" alt="Classic bureau · Ceramic Light" /><br />
      <sub><strong>Console tactique Classic · Ceramic Light</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-volt.webp" alt="Classic bureau · Volt mat" /><br />
      <sub><strong>Console tactique Classic · Volt (Carbone mat &amp; Vert acide)</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-mono.webp" alt="Classic bureau · Mono achromatique" /><br />
      <sub><strong>Console tactique Classic · Mono (Grille verticale achromatique)</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-systems.webp" alt="Matrice des systèmes · Volt" /><br />
      <sub><strong>Matrice systèmes · Filtre latéral fixe &amp; statuts sémantiques</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/desk-volt.webp" alt="Desk OS · Volt mat" /><br />
      <sub><strong>Desk OS · Volt (Tiroirs auto-escamotables, raccourcis synchronisés &amp; icônes 4 couleurs)</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/desk-mono.webp" alt="Desk OS · Mono achromatique" /><br />
      <sub><strong>Desk OS · Mono (Scène plein écran &amp; surfaces 100 % mates)</strong></sub>
    </td>
  </tr>
</table>

---

## Architecture du site

```mermaid
flowchart LR
    A["GitHub Pages<br/>Statique (.nojekyll)"] --> B["Sécurité, Polices &amp; Motion<br/>CSP Stricte · DOMPurify · LinkPolicy · Anime.js 4.5.0"]
    B --> C1["Classic tactique (index.html)<br/>Console bureau · Habillages isolés · PJAX 0 ms"]
    B --> C2["Desk OS (desk.html)<br/>Tiroirs de bord · Fenêtres plein cadre · Tar V · Aplomb"]
    B --> C3["Mobile &amp; lecture directe<br/>Barre basse isolée 900px · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>Actifs locaux verrouillés"] --> E["CF Worker OAuth<br/>public_repo · État CSRF"]
    E --> F["posts/*.md &amp; data/*.json<br/>Commits Frontmatter"]
    F --> G["GitHub Actions (sync-content.mjs)<br/>Synchro index · sitemap.xml · feed.xml · Garde CSP"]
```

---

## Double mode & raccourcis

| Point d'entrée | Rôle et interactions clés |
| :--- | :--- |
| **Site classique** ([index.html](https://starsofdeduce.github.io/)) | Sur bureau (`> 900 px`), ossature de console tactique en 5 vues (Aperçu / Articles / Solutions avec constellation pleine largeur + colonne latérale fixe `SYSTEMS LAYER` et grille 2 colonnes / Labo / Identité), strictement découplée de Desk OS et du mobile via `styles/classic-tactical-*.css`. Lecture PJAX même origine sans coupure audio, `CAPABILITY MATRIX` (7 domaines / 25 compétences) et journal `BUILD LOG`. |
| **Bureau Desk OS** ([desk.html](https://starsofdeduce.github.io/desk.html)) | Poste multi-fenêtres (verre spatial en mode clair ; surfaces 100 % mates opaques en mode sombre) avec **centrage Aplomb 0 px** (badges `<kbd>` alignés à droite), **terminal interactif** (Criterion / SKILL), **lecteur 3 panneaux**, **matrice des systèmes** et **studio audio & apparence**. Sur bureau, la barre supérieure et le Dock se rétractent en poignées discrètes sur les bords et se déploient à l'approche du pointeur ou au focus clavier ; l'aide-mémoire des raccourcis reste visible sur le bureau et coulisse en synchronisation image par image avec le Dock. Maximisation, grille (`Alt+G`) et double panneau (`Alt+D`) exploitent tout le viewport, avec capsule de commande globale animée d'un seul bloc, icônes magnétiques et persistance double couche. |
| **Mobile & lecture directe** ([mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`) | La vue mobile (`<= 900 px`) reste isolée des styles tactiques bureau (5 onglets en bas, tiroir TOC, taille de police, mode concentré). `mobile.html` fournit une scène de prévisualisation même origine ; `post.html` maintient des URL autonomes avec sortie du mode concentré par `Esc`. |

| Raccourci | Portée | Action |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Global | Ouvrir la palette de commandes (navigation, articles, systèmes, 25 compétences & RSS) |
| `Alt + V` | Desk OS | Ouvrir / fermer **Tar V** (réorganisation par glisser-déposer) |
| `Alt + C` | Desk OS | Centrer la fenêtre active au pixel près (**Aplomb** 0 px) |
| `Alt + D` | Desk OS | Disposition côte à côte en deux panneaux |
| `Alt + G` | Desk OS | Réorganiser les fenêtres ouvertes en grille |
| `Alt + Flèches` | Desk OS | Déplacer l'icône de bureau sélectionnée sur la grille |
| `Esc` | Global | Passer l'intro / fermer la fenêtre ou le tiroir actif / quitter le mode concentré |

---

## Fonctionnalités & sécurité

| Axe | Mise en œuvre |
| :--- | :--- |
| **Double mode sans compilation** | HTML5 / CSS3 / JS pur déployé via `.nojekyll` ; modèle de données unifié piloté par `data/{posts-index,projects,skills}.json`. |
| **PJAX 0 ms, Motion de précision & audio 3 modes** | `js/site.js` + `js/post.js` gèrent les transitions PJAX en conservant l'instance `<audio>`. `js/motion.js` pilote `Anime.js v4.5.0` local pour des ressorts interruptibles, des curseurs FLIP 100 % GPU (`glidePill`), des effets pointeur sans reflow à géométrie mise en cache, des transitions bidirectionnelles des vues/tiroirs et des bascules via View Transitions. `js/audio.js` fournit les 3 pistes `Interface Drift`, l'égaliseur 12 bandes et les modes persistants **boucle titre / boucle liste / aléatoire** avec icônes SVG Lucide (MIT) et habillages distincts Classic vs Desk OS. |
| **Rendu sans reflow & performance** | Les 315 Ko de segments `misans.css` sont chargés en asynchrone sous CSP stricte et les feuilles tactiques bureau sont filtrées par `min-width: 901px` (réduction de 68 %–74 % des ressources bloquantes, `index.html` `CLS = 0`). Les PNG lourds référencés basculent vers des WebP sans perte ni métadonnées (`avatar-cutout.webp`, `assets/visuals/posts/*.webp`). Le glissement des fenêtres Desk OS repose sur `transform: translate3d` (0 reflow) avec réarrangement `Alt+G` sans saccade, et `js/signal.js` élimine les allocations de dégradés par trame avec DPR plafonné (1–2×) et cadence adaptative 30/60 fps. |
| **Trois thèmes & double habillage isolé** | Support complet de **Ceramic Light**, **Volt** (carbone mat `#070809/#0E1012`, CTA vert acide `#B8FF3B` et micro-grille) et **Mono** (`R=G=B` pur `#090909/#111111`, CTA blanc `#FFFFFF` et lignes verticales calibrées), avec migration automatique `localStorage` des anciens réglages (`obsidian → volt`, `titanium → mono`). Les thèmes sombres suppriment tout flou de verre (`backdrop-filter: none`) tout en gardant portraits, avatars, illustrations et logos en couleurs naturelles, complétés par 4 teintes sémantiques froides (émeraude / bleu ciel / indigo / cyan polaire) et un polyèdre 3D bicolore (`js/signal.js`). Desk OS embarque 16 icônes SVG géométriques (Cobalt en mode clair, 4 teintes fonctionnelles distinctes en Volt et Mono) et des fonds WebP sans métadonnées. |
| **CSP stricte** | `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` — zéro script inline, style inline ou origine externe non autorisée. |
| **Assainissement HTML & DOM sécurisé** | Markdown filtré par `DOMPurify 3.4.17` local (`ALLOW_DATA_ATTR: false`, `SANITIZE_NAMED_PROPS: true`). `js/desk.js` construit son DOM sans aucun `innerHTML`, les autres gabarits appliquent un échappement strict et une validation même origine, et `localStorage` vérifie les schémas (anti-pollution de prototype). `js/link-policy.js` applique `noopener noreferrer` et neutralise tout protocole non HTTP(S) via `MutationObserver`. |
| **Polices locales & SHA-256** | `Anime.js 4.5.0`, `DOMPurify 3.4.17`, `Marked 15.0.12`, `Sveltia CMS` et 3 familles de polices (`IBM Plex Sans`, `JetBrains Mono`, `MiSans` en 224 segments) sont verrouillés localement avec empreintes SHA-256 dans [VENDORING.md](./VENDORING.md). |
| **Passerelle OAuth minimale** | `cms-oauth-worker/` s'exécute sur un unique Cloudflare Worker avec liste blanche stricte `ORIGINS`, portée fixe `public_repo`, cookie `state` anti-CSRF et `Cache-Control: no-store`. |

---

## Publication & CMS

1. **Administration web (`/admin/`)** : connectez-vous via OAuth GitHub pour éditer `posts/*.md` dans **Sveltia CMS** et committer directement sur `main` ; `.github/workflows/sync-content.yml` exécute alors automatiquement `tools/sync-content.mjs` pour régénérer `data/posts-index.json`, `sitemap.xml` et le flux RSS 2.0 `feed.xml`, tout en lançant les tests du Worker et les validations CSP/JSON.
2. **Ajout manuel** : créez `posts/<slug>.md` selon le schéma de `admin/config.yml`, puis exécutez `node tools/sync-content.mjs` en local (ou poussez sur `main` pour la synchronisation CI automatique) :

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
├── index.html                  # Site classique 5 panneaux (PJAX 0 ms + palette + RSS)
├── desk.html                   # Bureau virtuel Desk OS
├── mobile.html                 # Scène de prévisualisation mobile même origine
├── post.html                   # Lecteur d'article autonome (OG / Canonical / BlogPosting JSON-LD dynamiques)
├── 404.html                    # Page 404 personnalisée (3 thèmes + résolution des polices en sous-chemin)
├── feed.xml                    # Flux RSS 2.0 (synchronisé automatiquement par sync-content.mjs)
├── sitemap.xml                 # Plan du site XML (synchronisé automatiquement par sync-content.mjs)
├── .github/workflows/
│   └── sync-content.yml        # Workflow CI d'auto-synchronisation index / sitemap / RSS & validation
├── styles/
│   ├── site.css                      # Mise en page de base, 3 thèmes & vue mobile
│   ├── modules.css                   # Matrice systèmes, terminal labo, palette & audio de base
│   ├── motion.css                    # Base d'animations, apparitions au scroll & états
│   ├── classic-tactical-shell.css    # Console tactique Classic bureau (>900 px) & barres HUD
│   ├── classic-tactical-views.css    # Sous-vues bureau & colonne latérale fixe Systems Layer
│   ├── classic-tactical-overlays.css # Habillages isolés Classic (Ctrl+K, Audio Deck, tiroir)
│   ├── classic-tactical-reader.css   # Cadre tactique du lecteur d'articles sur bureau
│   ├── desk.css                      # Desk OS verre spatial, Dock plein cadre, Tar V & Studio
│   └── mobile-stage.css              # Coque de prévisualisation mobile
├── js/
│   ├── theme.js                      # Initialisation synchrone thème & bascule View Transitions
│   ├── intro.js                      # Animation d'assemblage filaire (svg.createDrawable)
│   ├── motion.js                     # Bus d'animations interruptibles sur Anime.js 4.5.0 local
│   ├── site.js                       # Routage bidirectionnel 5 panneaux, PJAX & build log
│   ├── post.js                       # Frontmatter, DOMPurify, sommaire, mode concentré & progrès
│   ├── desk.js                       # Moteur Desk OS zéro innerHTML plein cadre & persistance
│   ├── systems.js                    # Topologie, compteurs de couches & tiroir bidirectionnel
│   ├── lab.js                        # Laboratoire interactif (Aplomb DWM / Tar V Glass / Signal 3D)
│   ├── palette.js                    # Palette globale Ctrl+K (articles, systèmes, 25 compétences & RSS)
│   ├── audio.js                      # 3 pistes originales, 3 modes de lecture & égaliseur 12 bandes
│   ├── signal.js                     # Polyèdre signal pseudo-3D sur canvas
│   ├── link-policy.js                # MutationObserver garde de liens et protocoles
│   ├── mobile-stage.js               # Contrôleur de la scène mobile
│   ├── marked.min.js                 # Parseur Markdown local (v15.0.12)
│   └── vendor/                       # Anime.js 4.5.0 (MIT) & DOMPurify 3.4.17 vérifiés SHA-256
├── data/
│   ├── posts-index.json        # Index des articles (source du build log)
│   ├── projects.json           # 06 systèmes principaux & topologie
│   └── skills.json             # 7 domaines AI Agent & 25 compétences
├── posts/                      # Articles techniques Markdown (6 articles)
├── admin/                      # Configuration Sveltia CMS & actifs verrouillés
├── cms-oauth-worker/           # Passerelle OAuth GitHub sur Cloudflare Worker
├── assets/
│   ├── audio/                  # 3 pistes originales Interface Drift (MP3 192 kbps)
│   ├── fonts/                  # IBM Plex Sans / JetBrains Mono / MiSans segmenté
│   └── visuals/                # Personnages, carte OG 1200×630 sans métadonnées, visuels & aperçus
│       ├── icons/              # 16 icônes SVG multi-thèmes (Cobalt / Volt / Mono 4 couleurs)
│       ├── readme/             # 6 captures WebP d'interface sans métadonnées
│       └── wallpapers/         # Fonds WebP clairs/sombres sans métadonnées & miniatures
├── tools/
│   ├── sync-content.mjs        # Script sans dépendance de synchro index / sitemap / RSS & validation CSP
│   └── generate_original_bgm.py # Script de génération de la bande-son originale
├── samples/                    # Prototypes d'intro et d'indicateur signal
├── aplomb-logo.png             # Logo officiel Aplomb (zéro métadonnée)
├── tar-v-logo.png              # Logo officiel Tar V (zéro métadonnée)
├── VENDORING.md                # Inventaire des dépendances & empreintes SHA-256
├── SECURITY.md                 # Politique de divulgation sécurité
└── SITE-TODO.md                # Notes d'évolution
```

</details>
