<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce アバター">
</p>

# StarsofDeduce.github.io

**StarsofDeduce 個人システムアーカイブ＆技術ブログ — 厳格 CSP・SHA-256 固定依存・Sveltia CMS 駆動の静的サイト**

<sub>バンドラ不要の素の Web 構成 · 厳格 CSP · DOMPurify 無害化＆リンク境界保護 · Cloudflare Worker OAuth 連携</sub>

<p>
  <a href="./README.md">简体中文</a>
  &nbsp;·&nbsp;
  <a href="./README.en.md">English</a>
  &nbsp;·&nbsp;
  <strong>日本語</strong>
  &nbsp;·&nbsp;
  <a href="./README.fr.md">Français</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/">公開サイト</a>
  &nbsp;·&nbsp;
  <a href="#サイト構成">構成</a>
  &nbsp;·&nbsp;
  <a href="#主な特徴とセキュリティ設計">セキュリティ</a>
  &nbsp;·&nbsp;
  <a href="#記事公開と-cms-運用">CMS 運用</a>
  &nbsp;·&nbsp;
  <a href="#ローカルプレビューと保守">ローカル確認</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/"><img src="https://img.shields.io/badge/Live-starsofdeduce.github.io-1267b5?style=flat-square" alt="Live Site"></a>
  <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%20%7C%20CSS%20%7C%20JS-1f6feb?style=flat-square" alt="Vanilla Stack">
  <img src="https://img.shields.io/badge/Security-Strict%20CSP%20%2B%20SHA--256%20Vendored-10b981?style=flat-square" alt="Strict CSP">
  <img src="https://img.shields.io/badge/CMS-Sveltia%20CMS%20%2B%20CF%20Worker-2782d5?style=flat-square" alt="Sveltia CMS">
</p>

</div>

---

## 概要

[starsofdeduce.github.io](https://starsofdeduce.github.io/)（**S/DEDUCE · Personal Operations Directory**）のソースリポジトリです。バンドラに頼らない軽量な HTML5 / CSS3 / Vanilla JS で 4 つの主要パネル（概要・記事アーカイブ・ソリューション・プロフィール）を提供し、Sveltia CMS＋Cloudflare Worker によるサーバーレス執筆フローを組み込んでいます。

---

## サイト構成

```mermaid
flowchart LR
    A["GitHub Pages<br/>静的サイト (.nojekyll)"] --> B["セキュリティ層<br/>厳格 CSP · DOMPurify · LinkPolicy"]
    B --> C["フロント表示<br/>4 パネル HUD · post.html"]
    D["Sveltia CMS (/admin/)<br/>ローカル固定資産"] --> E["CF Worker OAuth<br/>public_repo · CSRF 検証"]
    E --> F["posts/*.md<br/>YAML Frontmatter 更新"]
```

---

## 主な特徴とセキュリティ設計

- **ビルド不要の高速静的構成**：`.nojekyll` 付きで GitHub Pages へそのまま配信。Canvas 製擬似 3D 多面体シグナル（`js/signal.js`）および BGM コントローラ（`js/audio.js`）を搭載。
- **記事リーダー（`post.html`）**：`posts/*.md` の YAML Frontmatter を解析し、目次（TOC）・読了進捗・コードコピー・関連記事を自動生成。
- **厳格 CSP（インライン全面禁止）**：`default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'` を徹底。
- **DOMPurify 3.4.17 & リンク境界監視**：危険タグ／属性を除去し、`js/link-policy.js`（`MutationObserver`）で外部リンクへ `noopener noreferrer` を自動付与・非 HTTP(S) スキームを無効化。
- **SHA-256 固定ベンダリング**：`DOMPurify`・`Sveltia CMS`・管理画面フォントをすべてリポジトリ内に固定し、[VENDORING.md](./VENDORING.md) でハッシュ管理。
- **最小権限 OAuth ゲートウェイ**：`cms-oauth-worker/` が単一 Cloudflare Worker 上で `ORIGINS` 厳密照合・`public_repo` 固定・CSRF `state`・`Cache-Control: no-store` を実施。

---

## 記事公開と CMS 運用

`/admin/` から GitHub ログインして Sveltia CMS 上で執筆するか、`posts/<slug>.md` を直接追加できます。OAuth Worker の構築手順は [cms-oauth-worker/README.md](./cms-oauth-worker/README.md) をご参照ください。

---

## ローカルプレビューと保守

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io
python -m http.server 8080
```

ブラウザで `http://127.0.0.1:8080/` を開いて確認します。依存資産を更新した際は [VENDORING.md](./VENDORING.md) の SHA-256 を更新し、脆弱性報告は [SECURITY.md](./SECURITY.md) に従ってください。
