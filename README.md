<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce Avatar">
</p>

# StarsofDeduce.github.io

**StarsofDeduce 个人系统档案与技术博客 — 严格 CSP、依赖哈希锁定与 Sveltia CMS 驱动的静态站点**

<sub>纯原生前端零打包 · 严格内容安全策略 · DOMPurify 净化与链接边界守卫 · Cloudflare Worker OAuth 后台</sub>

<p>
  <strong>简体中文</strong>
  &nbsp;·&nbsp;
  <a href="./README.en.md">English</a>
  &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a>
  &nbsp;·&nbsp;
  <a href="./README.fr.md">Français</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/">在线访问</a>
  &nbsp;·&nbsp;
  <a href="#站点架构">站点架构</a>
  &nbsp;·&nbsp;
  <a href="#核心特性与安全设计">安全设计</a>
  &nbsp;·&nbsp;
  <a href="#内容发布与-cms-工作流">CMS 工作流</a>
  &nbsp;·&nbsp;
  <a href="#本地预览与维护">本地预览</a>
</p>

<p>
  <a href="https://starsofdeduce.github.io/"><img src="https://img.shields.io/badge/Live-starsofdeduce.github.io-1267b5?style=flat-square" alt="Live Site"></a>
  <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%20%7C%20CSS%20%7C%20JS-1f6feb?style=flat-square" alt="Vanilla Stack">
  <img src="https://img.shields.io/badge/Security-Strict%20CSP%20%2B%20SHA--256%20Vendored-10b981?style=flat-square" alt="Strict CSP">
  <img src="https://img.shields.io/badge/CMS-Sveltia%20CMS%20%2B%20CF%20Worker-2782d5?style=flat-square" alt="Sveltia CMS">
</p>

</div>

---

## 简介

本仓库托管 [starsofdeduce.github.io](https://starsofdeduce.github.io/) —— **S/DEDUCE · Personal Operations Directory（个人操作目录）**。站点围绕「在代码、系统与界面之间，建立自己的秩序」构建，以零构建工具的原生静态前端呈现关于本站、文章档案、项目解决方案与个人档案四大面板，并内置基于 GitHub + Sveltia CMS 的无服务器内容发布链路。

---

## 站点架构

```mermaid
flowchart LR
    A["GitHub Pages<br/>原生静态站点 (.nojekyll)"] --> B["安全渲染层<br/>Strict CSP · DOMPurify · LinkPolicy"]
    B --> C["内容展示<br/>首页四面板 · post.html 阅读器"]
    D["Sveltia CMS (/admin/)<br/>本地化 Vendored 资产"] --> E["CF Worker OAuth<br/>public_repo · CSRF State"]
    E --> F["posts/*.md<br/>YAML Frontmatter 提交"]
```

---

## 核心特性与安全设计

| 维度 | 实现方案 |
| :--- | :--- |
| **零构建轻量前端** | 纯 HTML5 / CSS3 / 原生 JS，通过 `.nojekyll` 直接部署至 GitHub Pages；内置伪 3D 空间多边形动态信号标（`js/signal.js`）与背景音频控件（`js/audio.js`）。 |
| **Markdown 档案阅读器** | `post.html` + `js/post.js` 解析 `posts/*.md` 的 YAML Frontmatter，自动生成侧栏目录（TOC）、阅读进度条、一键复制代码块与关联文章索引。 |
| **严格内容安全策略（CSP）** | 全站启用 `default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'self'`，彻底禁止内联脚本、内联样式与插件对象。 |
| **HTML 净化与链接守卫** | 文章渲染经本地化 `DOMPurify 3.4.17` 禁用危险标签/属性（`script`、`iframe`、`form`、`style`、`srcdoc` 等）；`js/link-policy.js` 通过 `MutationObserver` 自动区分站内/外链（强制 `noopener noreferrer`）并剥离非 HTTP(S) 危险协议链接。 |
| **依赖本地化与 SHA-256 锁定** | 安全敏感依赖（`DOMPurify`、`Sveltia CMS` 及管理端 WOFF2 字体）全部本地化存档于仓库并记录 SHA-256 哈希，杜绝运行时拉取漂移的 `@latest` CDN（详见 [VENDORING.md](./VENDORING.md)）。 |
| **最小权限 OAuth 网关** | `cms-oauth-worker/` 托管于单个 Cloudflare Worker，强制精确 `ORIGINS` 白名单、锁定 `public_repo` 最小权限、`state` Cookie 防 CSRF 与 `Cache-Control: no-store`，密钥绝不进入公开仓库。 |

---

## 内容发布与 CMS 工作流

1. **在线后台写作**：访问 `/admin/` 使用 GitHub OAuth 登录 **Sveltia CMS**，可视化编辑 `posts/*.md`（含标题、简介、日期、标签与 Markdown 正文）并直接提交至 `main` 分支。
2. **手动新增文章**：在 `posts/` 目录新建 `<slug>.md`，遵循 `admin/config.yml` 定义的 Frontmatter 格式：

```markdown
---
title: "文章标题"
description: "首页卡片与分享预览简介"
date: "2026-10-20"
tags: ["Windows", "系统设计"]
---

正文内容……
```

> [!TIP]
> Cloudflare Worker OAuth 网关的完整部署、密钥变量配置与子域更换步骤，请参阅 [cms-oauth-worker/README.md](./cms-oauth-worker/README.md)。

---

## 本地预览与维护

### 本地静态预览

由于 `post.html` 通过 `fetch('./posts/...')` 读取文章，请使用任意本地静态服务器预览（避免 `file://` 同源限制）：

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io

# Python 内置静态服务
python -m http.server 8080
```

随后在浏览器打开 `http://127.0.0.1:8080/`。

### 依赖更新与安全规范

- 更新 `js/vendor/` 或 `admin/vendor/` 内的本地化依赖时，请同步核验并更新 [VENDORING.md](./VENDORING.md) 中的版本与 SHA-256 校验值。
- 如发现安全问题，请勿在公开 Issue 披露利用细节，请按照 [SECURITY.md](./SECURITY.md) 通过 GitHub 私有安全公告渠道报告。

---

<details>
<summary><strong>查看仓库目录结构</strong></summary>

```text
StarsofDeduce.github.io/
├── index.html                  # 主站四面板入口（关于本站 / 文章档案 / 解决方案 / 个人档案）
├── post.html                   # Markdown 文章档案阅读器
├── 404.html                    # 自定义 404 页面
├── styles/site.css             # 全站样式体系
├── js/
│   ├── site.js                 # 主站导航、档案加载与 GitHub 缓存同步
│   ├── post.js                 # Frontmatter 解析、DOMPurify 净化、TOC 与阅读进度
│   ├── link-policy.js          # MutationObserver 链接作用域与危险协议守卫
│   ├── signal.js               # 伪 3D 空间多边形状态信号标
│   ├── audio.js                # 背景音频控件
│   ├── marked.min.js           # Markdown 解析器
│   └── vendor/                 # SHA-256 锁定的 DOMPurify 3.4.17
├── posts/                      # Markdown 技术文章档案
├── admin/                      # Sveltia CMS 后台与本地化字体/脚本
├── cms-oauth-worker/           # Cloudflare Worker GitHub OAuth 网关与部署指南
├── assets/                     # 视觉图像与背景音频资源
├── samples/                    # 动态信号标历史设计探索样本
├── VENDORING.md                # 本地化依赖来源与 SHA-256 校验清单
├── SECURITY.md                 # 安全响应政策
└── SITE-TODO.md                # 站点演进备忘录
```

</details>
