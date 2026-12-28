<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce アバター">
</p>

# StarsofDeduce.github.io

**StarsofDeduce 個人システムアーカイブ＆デュアルモード仮想ワークステーション — 厳格 CSP・SHA-256 固定依存・Sveltia CMS 駆動の静的サイト**

<sub>ビルド不要デュアルモード構成 · 5 パネル Classic（0ms PJAX 途切れない音声） · Desk OS 仮想デスクトップ · 3 テーマ＆オリジナル 3 曲 · 厳格 CSP＆SHA-256 ローカル固定資産</sub>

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
  <a href="https://starsofdeduce.github.io/">Classic サイト</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/desk.html">Desk OS</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/mobile.html">モバイル検証台</a>
  &nbsp;·&nbsp;
  <a href="#サイト構成">構成</a>
  &nbsp;·&nbsp;
  <a href="#デュアルモード体験とショートカット">ショートカット</a>
  &nbsp;·&nbsp;
  <a href="#主な特徴とセキュリティ設計">セキュリティ</a>
  &nbsp;·&nbsp;
  <a href="#記事公開と-cms-運用">CMS 運用</a>
  &nbsp;·&nbsp;
  <a href="#ローカルプレビューと保守">ローカル確認</a>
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

## 概要

[starsofdeduce.github.io](https://starsofdeduce.github.io/)（**S/DEDUCE · Personal Operations Directory**）のソースリポジトリです。「コード・システム・UI の交点に秩序を築く」を軸に、バンドラ不要の純粋な HTML5 / CSS3 / Vanilla JS で **Classic アーカイブサイト**・**Desk OS 仮想ワークステーション**・**同一オリジン モバイル検証台** の 3 入口を提供し、3 テーマ（ブループリントライト / オブシディアン / チタニウム）・オリジナル 3 曲 BGM・Sveltia CMS＋Cloudflare Worker によるサーバーレス執筆フローを組み込んでいます。

---

## サイト構成

```mermaid
flowchart LR
    A["GitHub Pages<br/>静的サイト (.nojekyll)"] --> B["セキュリティ＆フォント層<br/>厳格 CSP · DOMPurify · LinkPolicy · ローカルフォント"]
    B --> C1["Classic サイト (index.html)<br/>5 パネル · 0ms PJAX 音声継続 · コマンドパレット"]
    B --> C2["Desk OS (desk.html)<br/>永続マルチウィンドウ · Tar V · Aplomb · Studio"]
    B --> C3["モバイル＆直リンク閲覧<br/>下部タブ · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>ローカル固定資産"] --> E["CF Worker OAuth<br/>public_repo · CSRF 検証"]
    E --> F["posts/*.md &amp; data/*.json<br/>YAML Frontmatter 更新"]
```

---

## デュアルモード体験とショートカット

| 入口 | 役割・主なインタラクション |
| :--- | :--- |
| **Classic アーカイブサイト**（[index.html](https://starsofdeduce.github.io/)） | 5 つの主要ビュー（概要・記事・ソリューション・実験端末・プロフィール）。アーカイブは「新しい順 / 古い順」と文字数表示に対応（読了目安時間は廃止）。同一オリジン PJAX により画面フラッシュなし・上部ナビ 1 クリック直遷移＆音声継続を実現し、`CAPABILITY MATRIX`（7 領域 / 25 スキル）と `BUILD LOG` を備えます。 |
| **Desk OS 仮想デスクトップ**（[desk.html](https://starsofdeduce.github.io/desk.html)） | **Aplomb ウィンドウ中央配置**・**ターミナル**（Criterion / SKILL 対話）・**3 ペイン記事リーダー**・**システムマトリクス**・3 室構成の **音響＆外観スタジオ** を搭載。ボーダーレスな多層シャドウ、真の全画面最大化（角丸フローティング Dock 最前面固定・中央揃えインジケータ・下部スクロール余白）、自由配置グリッド吸着アイコン、二層レイアウト永続化に対応します。 |
| **モバイル＆直リンク閲覧**（[mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`） | モバイル向け 5 タブ下部ナビ・目次ドロワー・文字サイズ＆集中モードに対応。`mobile.html` は同一オリジン実機プレビュー台、`post.html` は記事単位の直リンク閲覧を維持します。 |

| ショートカット | 対象 | 機能 |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | 全ページ | グローバルコマンドパレットを開く（ビュー遷移・記事＆システム検索） |
| `Alt + V` | Desk OS | **Tar V** ランチャーを開閉（ドラッグ並び替え・フォーカスアウト自動収納） |
| `Alt + C` | Desk OS | アクティブウィンドウを **Aplomb** 0px 可視枠基準で中央配置 |
| `Alt + D` | Desk OS | 2 ペイン左右分割レイアウト |
| `Alt + G` | Desk OS | 開いているウィンドウをグリッド整列 |
| `Alt + 矢印キー` | Desk OS | 選択中のデスクトップアイコンをグリッド移動 |
| `Esc` | 全ページ | イントロスキップ／現在のオーバーレイ・ドロワーを閉じる |

---

## 主な特徴とセキュリティ設計

| 領域 | 実装内容 |
| :--- | :--- |
| **ビルド不要デュアルモード構成** | `.nojekyll` 付きで GitHub Pages へそのまま配信。`data/{posts-index,projects,skills}.json` を両モード共通データソースとして利用。 |
| **0ms PJAX＆途切れない音声** | `js/site.js` + `js/post.js` で同一オリジン PJAX 遷移を処理（上部ナビ・ブランドロゴは 1 クリックで直遷移しつつ `<audio>` を維持、戻るリンクは遷移元へ復帰）。`js/theme.js` が `<head>` 内で同期初期化してフラッシュを防止。`Interface Drift` オリジナル 3 曲（`tools/generate_original_bgm.py`）、12 バンドリアルタイム EQ、ページ間フェードを実装。 |
| **3 テーマ＆専用ビジュアル資産** | **ブループリントライト**・**オブシディアン**・**チタニウム** の 3 テーマに対応（擬似 3D 多面体シグナル `js/signal.js`・EQ・音響パネルも連動）。Desk OS 用に 4 種のボーダーレス幾何ポリゴン SVG アプリアイコン（`assets/visuals/icons/`）を用意し、ライト／オブシディアンは **コバルト**、チタニウムは **スチールスレート** へ 6 箇所同時に動的切替。純 CSS 座標グリッド・明暗 2 版のオーロラ＆ヴォイド・立ち絵（すべてメタデータ除去済 WebP）と連動サムネイルを搭載。 |
| **厳格 CSP（インライン全面禁止）** | `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` を全ページで強制。 |
| **HTML 無害化＆ゼロ `innerHTML`** | Markdown 描画はローカル固定の `DOMPurify 3.4.17`（`ALLOW_DATA_ATTR: false`・`SANITIZE_NAMED_PROPS: true`）を経由。`js/desk.js` と `js/mobile-stage.js` は `innerHTML` ゼロで DOM 構築し、`localStorage` 読み書きは厳密なスキーマ検証（プロトタイプ汚染・配列混入対策）を実施。`js/link-policy.js`（`MutationObserver`）が外部リンクへ `noopener noreferrer` を付与し非 HTTP(S) スキームを無効化。 |
| **ローカルフォント＆SHA-256 固定** | `DOMPurify`・`Marked`・`Sveltia CMS` および 3 書体（`IBM Plex Sans`・`JetBrains Mono`・224 分割 `MiSans`）をすべてリポジトリ内に格納し、[VENDORING.md](./VENDORING.md) で SHA-256 ハッシュを管理。 |
| **最小権限 OAuth ゲートウェイ** | `cms-oauth-worker/` が単一 Cloudflare Worker 上で `ORIGINS` 厳密照合・`public_repo` 固定・CSRF `state` Cookie・`Cache-Control: no-store` を実施。 |

---

## 記事公開と CMS 運用

1. **Web 管理画面（`/admin/`）**：Cloudflare Worker OAuth 経由で GitHub ログインし、**Sveltia CMS** から `posts/*.md` を編集して `main` へ直接コミットできます。
2. **手動追加**：`posts/<slug>.md` を `admin/config.yml` の Frontmatter 形式に沿って作成し、`data/posts-index.json` に追記します：

```markdown
---
title: "記事タイトル"
description: "アーカイブカードと OGP 用の概要"
date: "2026-10-20"
tags: ["Windows", "システム設計"]
---

本文……
```

> [!TIP]
> Cloudflare Worker のデプロイ手順・シークレット設定・ドメイン移行方法は [cms-oauth-worker/README.md](./cms-oauth-worker/README.md) をご覧ください。

---

## ローカルプレビューと保守

`fetch('./posts/...')` と `fetch('./data/...')` を動作させるため、ローカル HTTP サーバー経由で確認してください：

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io
python -m http.server 8080
```

- Classic サイト：`http://127.0.0.1:8080/`
- Desk OS 仮想デスクトップ：`http://127.0.0.1:8080/desk.html`
- モバイル検証台：`http://127.0.0.1:8080/mobile.html`

`js/vendor/`・`admin/vendor/`・`assets/fonts/` を更新する際は [VENDORING.md](./VENDORING.md) の SHA-256 ハッシュを同期更新し、セキュリティ問題の報告は [SECURITY.md](./SECURITY.md) に従ってください。

---

<details>
<summary><strong>リポジトリ構成を表示</strong></summary>

```text
StarsofDeduce.github.io/
├── index.html                  # Classic 5 パネル主サイト（0ms PJAX + コマンドパレット）
├── desk.html                   # Desk OS 仮想ワークステーション
├── mobile.html                 # 同一オリジン モバイル検証台
├── post.html                   # 記事単体直リンクリーダー
├── 404.html                    # カスタム 404 ページ
├── styles/
│   ├── site.css                # 基本レイアウト・3 テーマ変数・プロフィール領域
│   ├── modules.css             # システムマトリクス・端末・パレット・音響 UI
│   ├── desk.css                # Desk OS 多層シャドウ・全画面 Dock・Tar V・Studio
│   └── mobile-stage.css        # モバイル検証台シェル
├── js/
│   ├── theme.js                # <head> 同期テーマ／初期ビュー初期化
│   ├── intro.js                # ワイヤーフレーム組立イントロ制御
│   ├── site.js                 # 5 パネル遷移・PJAX・スキル領域・構築ログ
│   ├── post.js                 # Frontmatter 解析・DOMPurify・目次・読了進捗
│   ├── desk.js                 # ゼロ innerHTML Desk OS ウィンドウ管理・永続化
│   ├── systems.js              # システム構成トポロジ＆詳細ドロワー
│   ├── lab.js                  # 対話型実験端末（Criterion / SKILL）
│   ├── palette.js              # グローバル Ctrl+K コマンドパレット
│   ├── audio.js                # オリジナル 3 曲再生・12 バンド EQ・フェード
│   ├── signal.js               # 擬似 3D 多面体シグナル Canvas
│   ├── link-policy.js          # MutationObserver リンク境界・プロトコル保護
│   ├── mobile-stage.js         # モバイル検証台スクリプト
│   ├── marked.min.js           # ローカル固定 Markdown パーサー（v15.0.12）
│   └── vendor/                 # SHA-256 固定 DOMPurify 3.4.17
├── data/
│   ├── posts-index.json        # 記事インデックス（構築ログ連動）
│   ├── projects.json           # 06 システムマトリクス定義
│   └── skills.json             # 7 AI Agent 領域 / 25 スキル一覧
├── posts/                      # Markdown 技術記事（6 本）
├── admin/                      # Sveltia CMS 設定・エントリ・固定資産
├── cms-oauth-worker/           # Cloudflare Worker GitHub OAuth ゲートウェイ
├── assets/
│   ├── audio/                  # Interface Drift オリジナル 3 曲（MP3 + WAV）
│   ├── fonts/                  # IBM Plex Sans / JetBrains Mono / MiSans 分割フォント
│   └── visuals/                # 立ち絵・記事ビジュアル
│       ├── icons/              # 8 枚の 2 テーマ対応 SVG アイコン（コバルト / スチール）
│       └── wallpapers/         # 明暗 2 版メタデータ除去済 WebP 壁紙＆サムネイル
├── tools/
│   └── generate_original_bgm.py # オリジナル BGM 生成スクリプト
├── samples/                    # イントロ＆シグナル試作サンプル
├── aplomb-logo.png             # Aplomb 公式ロゴ（メタデータ除去済）
├── tar-v-logo.png              # Tar V 公式ロゴ（メタデータ除去済）
├── VENDORING.md                # 依存資産一覧と SHA-256 ハッシュ
├── SECURITY.md                 # セキュリティ開示ポリシー
└── SITE-TODO.md                # 改善メモ
```

</details>
