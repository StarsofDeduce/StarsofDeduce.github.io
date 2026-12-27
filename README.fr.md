<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="Avatar StarsofDeduce">
</p>

# StarsofDeduce.github.io

**Répertoire personnel d'opérations & blog technique — Site statique à CSP stricte, dépendances verrouillées SHA-256 et Sveltia CMS**

<sub>Frontend vanilla sans bundler · CSP stricte · Assainissement DOMPurify &amp; garde de liens · Passerelle OAuth Cloudflare Worker</sub>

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
  <a href="https://starsofdeduce.github.io/">Site en ligne</a>
  &nbsp;·&nbsp;
  <a href="#architecture-du-site">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#fonctionnalités--sécurité">Sécurité</a>
  &nbsp;·&nbsp;
  <a href="#publication--cms">CMS</a>
  &nbsp;·&nbsp;
  <a href="#aperçu-local--maintenance">Aperçu local</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/"><img src="https://img.shields.io/badge/Live-starsofdeduce.github.io-1267b5?style=flat-square" alt="Live Site"></a>
  <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%20%7C%20CSS%20%7C%20JS-1f6feb?style=flat-square" alt="Vanilla Stack">
  <img src="https://img.shields.io/badge/Security-Strict%20CSP%20%2B%20SHA--256%20Vendored-10b981?style=flat-square" alt="Strict CSP">
  <img src="https://img.shields.io/badge/CMS-Sveltia%20CMS%20%2B%20CF%20Worker-2782d5?style=flat-square" alt="Sveltia CMS">
</p>

</div>

---

## Présentation

Ce dépôt héberge [starsofdeduce.github.io](https://starsofdeduce.github.io/) (**S/DEDUCE · Personal Operations Directory**), un site statique sans bundler articulé autour de quatre panneaux (À propos, Articles, Solutions, Profil) et d'une chaîne d'édition sans serveur Sveltia CMS + GitHub.

---

## Architecture du site

```mermaid
flowchart LR
    A["GitHub Pages<br/>Statique (.nojekyll)"] --> B["Couche Sécurité<br/>CSP Stricte · DOMPurify · LinkPolicy"]
    B --> C["Interface<br/>HUD 4 panneaux · post.html"]
    D["Sveltia CMS (/admin/)<br/>Actifs locaux verrouillés"] --> E["CF Worker OAuth<br/>public_repo · État CSRF"]
    E --> F["posts/*.md<br/>Commits Frontmatter"]
```

---

## Fonctionnalités & Sécurité

- **Web vanilla sans compilation** : HTML5 / CSS3 / JS pur déployé via `.nojekyll`, avec indicateur polyédrique pseudo-3D (`js/signal.js`) et contrôle audio (`js/audio.js`).
- **Lecteur Markdown (`post.html`)** : analyse du frontmatter YAML de `posts/*.md`, sommaire automatique (TOC), barre de progression et copie de blocs de code.
- **CSP stricte** : `default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'` — aucun script ni style inline.
- **Assainissement DOMPurify 3.4.17 & garde de liens** : blocage des balises/attributs risqués et normalisation dynamique par `js/link-policy.js` (`noopener noreferrer` pour l'externe, désactivation des protocoles non HTTP(S)).
- **Dépendances vendored vérifiées par SHA-256** : `DOMPurify`, `Sveltia CMS` et polices locales inventoriés dans [VENDORING.md](./VENDORING.md).
- **Passerelle OAuth minimale (`cms-oauth-worker/`)** : Cloudflare Worker unique appliquant liste blanche stricte `ORIGINS`, portée fixe `public_repo`, cookie `state` anti-CSRF et `Cache-Control: no-store`.

---

## Publication & CMS

Rédigez via `/admin/` (Sveltia CMS connecté par OAuth GitHub) ou ajoutez directement un fichier `posts/<slug>.md`. Le déploiement du Worker OAuth est détaillé dans [cms-oauth-worker/README.md](./cms-oauth-worker/README.md).

---

## Aperçu local & maintenance

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io
python -m http.server 8080
```

Ouvrez `http://127.0.0.1:8080/`. Mettez à jour les empreintes SHA-256 dans [VENDORING.md](./VENDORING.md) à chaque mise à jour de dépendance et suivez [SECURITY.md](./SECURITY.md) pour tout signalement de sécurité.
