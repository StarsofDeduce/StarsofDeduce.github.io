<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce アバター">
</p>

# StarsofDeduce.github.io

**StarsofDeduce 個人システムアーカイブ＆デュアルモード仮想ワークステーション — 厳格 CSP・SHA-256 固定依存・Sveltia CMS 駆動の静的サイト**

<sub>ビルド不要デュアルモード構成 · デスクトップ戦術コンソール Classic＆独立モバイル · エッジドロワー Desk OS · セラミックライト / マット蛍炭 Volt / 無彩色 Mono · 厳格 CSP 対応 Anime.js 4.5.0</sub>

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
  <a href="#インターフェースプレビュー">プレビュー</a>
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

[starsofdeduce.github.io](https://starsofdeduce.github.io/)（**S/DEDUCE · Personal Operations Directory**）のソースリポジトリです。「コード・システム・UI の交点に秩序を築く」を軸に、バンドラ不要の純粋な HTML5 / CSS3 / Vanilla JS で **デスクトップ戦術 Classic＆独立モバイル**・**Desk OS 仮想ワークステーション**・**同一オリジン モバイル検証台** の 3 入口を提供し、**セラミックライト（Light）/ 蛍炭（Volt）/ 無彩色（Mono）** の 3 テーマ（ダークは完全マット非ガラス＋フルカラー画像＆4 系統セマンティック配色）・中断可能な物理モーション（ローカル固定 `Anime.js v4.5.0`）・3 曲＆3 再生モード BGM・Sveltia CMS＋Cloudflare Worker によるサーバーレス執筆フローを組み込んでいます。

---

## インターフェースプレビュー

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-light.webp" alt="Classic デスクトップ · セラミックライト" /><br />
      <sub><strong>Classic 戦術コンソール · セラミックライト（Ceramic Light）</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-volt.webp" alt="Classic デスクトップ · 蛍炭 Volt" /><br />
      <sub><strong>Classic 戦術コンソール · 蛍炭（Volt · マット黒＆ライムグリーン）</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-mono.webp" alt="Classic デスクトップ · 無彩色 Mono" /><br />
      <sub><strong>Classic 戦術コンソール · 無彩色（Mono · 純無彩キャリブレーション縦線）</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/classic-systems.webp" alt="ソリューション行列 · 蛍炭" /><br />
      <sub><strong>ソリューション行列 · 左固定フィルタ欄＆セマンティック状態色</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/desk-volt.webp" alt="Desk OS · 蛍炭 Volt" /><br />
      <sub><strong>Desk OS · 蛍炭（エッジ自動ドロワー＋同期ヒント＋4 色独立アイコン）</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="./assets/visuals/readme/desk-mono.webp" alt="Desk OS · 無彩色 Mono" /><br />
      <sub><strong>Desk OS · 無彩色（フルビューポート作業領域＆完全マット面）</strong></sub>
    </td>
  </tr>
</table>

---

## サイト構成

```mermaid
flowchart LR
    A["GitHub Pages<br/>静的サイト (.nojekyll)"] --> B["セキュリティ・フォント・モーション層<br/>厳格 CSP · DOMPurify · LinkPolicy · Anime.js 4.5.0"]
    B --> C1["戦術 Classic (index.html)<br/>デスクトップ戦術 5 パネル · 独立スキン · 0ms PJAX"]
    B --> C2["Desk OS (desk.html)<br/>エッジ自動ドロワー · フルビューポート多窓 · Tar V"]
    B --> C3["モバイル＆直リンク閲覧<br/>900px 隔離下部タブ · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>ローカル固定資産"] --> E["CF Worker OAuth<br/>public_repo · CSRF 検証"]
    E --> F["posts/*.md &amp; data/*.json<br/>YAML Frontmatter 更新"]
    F --> G["GitHub Actions (sync-content.mjs)<br/>索引・sitemap.xml・feed.xml 自動同期＆CSP 検証"]
```

---

## デュアルモード体験とショートカット

| 入口 | 役割・主なインタラクション |
| :--- | :--- |
| **Classic アーカイブサイト**（[index.html](https://starsofdeduce.github.io/)） | デスクトップ（`> 900px`）はゲーム戦術コンソール骨格と 5 ビュー（概要・記事・ソリューション：全幅トポロジ＋左固定 `SYSTEMS LAYER` フィルタ欄＆右 2 列カード・実験端末・プロフィール）を備え、`styles/classic-tactical-*.css` で Desk OS やモバイルから完全分離。同一オリジン PJAX による途切れない音声遷移、`CAPABILITY MATRIX`（7 領域 / 25 スキル）と `BUILD LOG` を搭載。 |
| **Desk OS 仮想デスクトップ**（[desk.html](https://starsofdeduce.github.io/desk.html)） | マルチウィンドウ環境（ライトは空間ガラス／ダークは完全マット不透過）：**Aplomb ウィンドウ中央配置**（右揃え `<kbd>` バッジ）・**ターミナル**（Criterion / SKILL 対話）・**3 ペイン記事リーダー**・**システムマトリクス**・3 室構成の **音響＆外観スタジオ** を搭載。デスクトップではトップバーと Dock が上下端の微細ハンドルへ自動収納され、ポインタ接近やフォーカスで滑らかに展開、下部ショートカットガイドは Dock とフレーム同期で上下連動します。最大化・`Alt+G`・`Alt+D` は全画面をフル活用し、グローバルコマンドボタンの一体モーションと自由配置アイコン永続化に対応します。 |
| **モバイル＆直リンク閲覧**（[mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`） | `<= 900px` モバイルはデスクトップ戦術スタイルの影響を受けず独立動作（5 タブ下部ナビ・目次ドロワー・文字サイズ＆集中モード）。`mobile.html` は同一オリジン実機検証台、`post.html` は記事直リンク閲覧と `Esc` 集中モード終了に対応します。 |

| ショートカット | 対象 | 機能 |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | 全ページ | グローバルコマンドパレットを開く（ビュー遷移・記事／システム／25 スキル検索・RSS） |
| `Alt + V` | Desk OS | **Tar V** ランチャーを開閉（ドラッグ並び替え・フォーカスアウト自動収納） |
| `Alt + C` | Desk OS | アクティブウィンドウを **Aplomb** 0px 可視枠基準で中央配置 |
| `Alt + D` | Desk OS | 2 ペイン左右分割レイアウト |
| `Alt + G` | Desk OS | 開いているウィンドウをグリッド整列 |
| `Alt + 矢印キー` | Desk OS | 選択中のデスクトップアイコンをグリッド移動 |
| `Esc` | 全ページ | イントロスキップ／現在のオーバーレイ・ドロワーを閉じる／集中モード終了 |

---

## 主な特徴とセキュリティ設計

| 領域 | 実装内容 |
| :--- | :--- |
| **ビルド不要デュアルモード構成** | `.nojekyll` 付きで GitHub Pages へそのまま配信。`data/{posts-index,projects,skills}.json` を両モード共通データソースとして利用。 |
| **0ms PJAX・精密スプリングモーション・3 モード音響** | `js/site.js` + `js/post.js` で同一オリジン PJAX 遷移を処理（`<audio>` を維持したまま 1 クリック遷移）。`js/motion.js` がローカル固定の `Anime.js v4.5.0` を統合し、中断可能なスプリング物理・GPU 合成 FLIP スライダー（`glidePill`）・キャッシュ済み矩形によるゼロリフロー追従・双方向ビュー/モーダル遷移・View Transitions テーマ切替を実現。`js/audio.js` は `Interface Drift` オリジナル 3 曲、12 バンド EQ に加え、永続化対応の **1 曲リピート / リスト循環 / シャッフル** を MIT ライセンスの Lucide インライン SVG（Classic 戦術バー / Desk OS ガラスピル別スキン）で提供。 |
| **ゼロリフロー描画＆パフォーマンス最適化** | 315 KB の拡張 `misans.css` を厳格 CSP 下で非同期ロードへ分離し、デスクトップ専用戦術 CSS を `min-width: 901px` で条件読み込み（全 4 入口のレンダリング阻害サイズを 68%–74% 削減、`index.html` `CLS = 0`）。高頻度 PNG はメタデータ除去済ロスレス WebP（`avatar-cutout.webp`・`assets/visuals/posts/*.webp`）へ最適化。Desk OS のウィンドウドラッグは GPU `transform: translate3d` による 0 リフロー移動と滑らかな `Alt+G` グリッド整列を実現し、`js/signal.js` は毎フレームのグラデーション生成ゼロ・DPR 上限（1–2×）・待機 30fps / 操作 60fps の適応制御を行います。 |
| **3 テーマ＆デュアルスキン完全分離** | **セラミックライト**・**蛍炭（Volt：マット `#070809/#0E1012`＋ライム `#B8FF3B` 主 CTA＋微細グリッド）**・**無彩色（Mono：純 `R=G=B` `#090909/#111111`＋純白 `#FFFFFF` 主 CTA＋縦キャリブレーション線）** に対応し、旧 `localStorage` 設定（`obsidian → volt`、`titanium → mono`）を自動移行。ダーク 2 種は `backdrop-filter: none` で安っぽい半透明ぼかしを排しつつ、立ち絵・アバター・ロゴは自然なフルカラーを維持し、4 系統寒色セマンティック色（エメラルド／スカイブルー／インディゴ／氷シアン）と 2 層配色の 3D 多面体（`js/signal.js`）を備えます。Desk OS はテーマ連動の幾何 SVG アプリアイコン（ライトはコバルト、ダークは機能別 4 色：`app-*-volt.svg` / `app-*-mono.svg`）とメタデータ除去済 WebP 壁紙を搭載。 |
| **厳格 CSP（インライン全面禁止）** | `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'` を全ページで強制。 |
| **HTML 無害化＆安全な DOM 構築** | Markdown 描画はローカル固定の `DOMPurify 3.4.17`（`ALLOW_DATA_ATTR: false`・`SANITIZE_NAMED_PROPS: true`）を経由。`js/desk.js` は `innerHTML` ゼロで DOM 構築し、他モジュールも厳格エスケープと同一オリジン検証、および `localStorage` スキーマ検証を実施。`js/link-policy.js`（`MutationObserver`）が外部リンクへ `noopener noreferrer` を付与し非 HTTP(S) スキームを無効化。 |
| **ローカルフォント＆SHA-256 固定** | `Anime.js 4.5.0`・`DOMPurify 3.4.17`・`Marked 15.0.12`・`Sveltia CMS` および 3 書体（`IBM Plex Sans`・`JetBrains Mono`・224 分割 `MiSans`）をすべてリポジトリ内に格納し、[VENDORING.md](./VENDORING.md) で SHA-256 ハッシュを管理。 |
| **最小権限 OAuth ゲートウェイ** | `cms-oauth-worker/` が単一 Cloudflare Worker 上で `ORIGINS` 厳密照合・`public_repo` 固定・CSRF `state` Cookie・`Cache-Control: no-store` を実施。 |

---

## 記事公開と CMS 運用

1. **Web 管理画面（`/admin/`）**：Cloudflare Worker OAuth 経由で GitHub ログインし、**Sveltia CMS** から `posts/*.md` を編集して `main` へ直接コミットできます。プッシュ後は `.github/workflows/sync-content.yml` が `tools/sync-content.mjs` を自動実行し、`data/posts-index.json`・`sitemap.xml`・RSS 2.0（`feed.xml`）を再生成し、Worker テストと CSP/JSON 検証を実施します。
2. **手動追加**：`posts/<slug>.md` を `admin/config.yml` の Frontmatter 形式に沿って作成し、ローカルで `node tools/sync-content.mjs` を実行（または `main` へプッシュして CI 自動同期）します：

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
├── index.html                  # Classic 5 パネル主サイト（0ms PJAX + コマンドパレット + RSS）
├── desk.html                   # Desk OS 仮想ワークステーション
├── mobile.html                 # 同一オリジン モバイル検証台
├── post.html                   # 記事単体直リンクリーダー（動的 OG / Canonical / BlogPosting JSON-LD）
├── 404.html                    # カスタム 404 ページ（3 テーマ切替＋深層パスフォント解決）
├── feed.xml                    # RSS 2.0 フィード（sync-content.mjs により自動同期）
├── sitemap.xml                 # サイトマップ（sync-content.mjs により自動同期）
├── .github/workflows/
│   └── sync-content.yml        # 記事索引・sitemap・RSS 自動同期＆CI 検証ワークフロー
├── styles/
│   ├── site.css                      # 基本レイアウト・3 テーマ変数・モバイル表示
│   ├── modules.css                   # システムマトリクス・端末・パレット・基本音響 UI
│   ├── motion.css                    # モーション基底・スクロール出現・インタラクション
│   ├── classic-tactical-shell.css    # デスクトップ Classic (>900px) 戦術コンソール骨格
│   ├── classic-tactical-views.css    # 4 サブビュー＆Systems 左固定フィルタ欄
│   ├── classic-tactical-overlays.css # Classic 専用スキン（戦術 Ctrl+K・Audio Deck・ドロワー）
│   ├── classic-tactical-reader.css   # デスクトップ記事リーダー戦術フレーム
│   ├── desk.css                      # 空間ガラス Desk OS・全面展開 Dock・Tar V・Studio
│   └── mobile-stage.css              # モバイル検証台シェル
├── js/
│   ├── theme.js                      # <head> 同期テーマ初期化＆View Transitions 切替
│   ├── intro.js                      # ワイヤーフレーム組立イントロ（svg.createDrawable）
│   ├── motion.js                     # Anime.js 4.5.0 中断可能スプリング＆双方向遷移エンジン
│   ├── site.js                       # 5 パネル双方向遷移・PJAX・スキル領域・構築ログ
│   ├── post.js                       # Frontmatter・DOMPurify・目次・集中モード・進捗
│   ├── desk.js                       # ゼロ innerHTML Desk OS 全面ウィンドウ管理＆永続化
│   ├── systems.js                    # トポロジ図・層別件数バッジ＆双方向詳細ドロワー
│   ├── lab.js                        # 対話型実験モジュール（Aplomb DWM / Tar V Glass / Signal 3D）
│   ├── palette.js                    # グローバル Ctrl+K コマンドパレット（記事・システム・25 スキル・RSS）
│   ├── audio.js                      # オリジナル 3 曲・3 再生モード（単曲/リスト/シャッフル）・12 バンド EQ
│   ├── signal.js                     # 擬似 3D 多面体シグナル Canvas
│   ├── link-policy.js                # MutationObserver リンク境界・プロトコル保護
│   ├── mobile-stage.js               # モバイル検証台スクリプト
│   ├── marked.min.js                 # ローカル固定 Markdown パーサー（v15.0.12）
│   └── vendor/                       # SHA-256 固定 Anime.js 4.5.0（MIT）＆ DOMPurify 3.4.17
├── data/
│   ├── posts-index.json        # 記事インデックス（構築ログ連動）
│   ├── projects.json           # 06 システムマトリクス定義
│   └── skills.json             # 7 AI Agent 領域 / 25 スキル一覧
├── posts/                      # Markdown 技術記事（6 本）
├── admin/                      # Sveltia CMS 設定・エントリ・固定資産
├── cms-oauth-worker/           # Cloudflare Worker GitHub OAuth ゲートウェイ
├── assets/
│   ├── audio/                  # Interface Drift オリジナル 3 曲（192 kbps MP3）
│   ├── fonts/                  # IBM Plex Sans / JetBrains Mono / MiSans 分割フォント
│   └── visuals/                # 立ち絵・1200×630 零メタデータ OG カード・記事ビジュアル・プレビュー画像
│       ├── icons/              # 16 枚のテーマ別幾何 SVG アプリアイコン（コバルト / Volt / Mono 機能別 4 色）
│       ├── readme/             # 6 枚のメタデータ除去済 WebP プレビュー画像
│       └── wallpapers/         # 明暗 2 版メタデータ除去済 WebP 壁紙＆サムネイル
├── tools/
│   ├── sync-content.mjs        # ゼロ依存の索引・sitemap・RSS 自動同期＆CSP/JSON 検証スクリプト
│   └── generate_original_bgm.py # オリジナル BGM 生成スクリプト
├── samples/                    # イントロ＆シグナル試作サンプル
├── aplomb-logo.png             # Aplomb 公式ロゴ（メタデータ除去済）
├── tar-v-logo.png              # Tar V 公式ロゴ（メタデータ除去済）
├── VENDORING.md                # 依存資産一覧と SHA-256 ハッシュ
├── SECURITY.md                 # セキュリティ開示ポリシー
└── SITE-TODO.md                # 改善メモ
```

</details>
