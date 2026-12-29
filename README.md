<div align="center">

<p>
  <img src="./avatar-cutout.png" width="96" alt="StarsofDeduce Avatar">
</p>

# StarsofDeduce.github.io

**StarsofDeduce 个人系统档案与双模式虚拟工作站 — 严格 CSP、依赖哈希锁定与 Sveltia CMS 驱动的原生静态站点**

<sub>纯原生零打包双模式前端 · 桌面端战术控制台 Classic + 移动端独立视口 · Desk OS 空间玻璃桌面 · 三主题三音轨三播放模式 · Anime.js 4.5.0 严格 CSP 动效</sub>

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
  <a href="https://starsofdeduce.github.io/">经典主站</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/desk.html">Desk OS 桌面</a>
  &nbsp;·&nbsp;
  <a href="https://starsofdeduce.github.io/mobile.html">移动端预览台</a>
  &nbsp;·&nbsp;
  <a href="#站点架构">站点架构</a>
  &nbsp;·&nbsp;
  <a href="#双模式体验与快捷键">快捷键</a>
  &nbsp;·&nbsp;
  <a href="#核心特性与安全设计">安全设计</a>
  &nbsp;·&nbsp;
  <a href="#内容发布与-cms-工作流">CMS 工作流</a>
  &nbsp;·&nbsp;
  <a href="#本地预览与维护">本地预览</a>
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

## 简介

本仓库托管 [starsofdeduce.github.io](https://starsofdeduce.github.io/) —— **S/DEDUCE · Personal Operations Directory（个人操作目录）**。站点围绕「在代码、系统与界面之间，建立自己的秩序」构建，以零构建工具的纯原生静态前端提供 **桌面战术主站与独立移动端 Classic**、**Desk OS 空间玻璃虚拟桌面** 与 **同源移动端预览台** 三重入口，全面支持极简瓷白 / 深空黑曜 / 冷铂钛金三套主题、可中断物理动效引擎（本地化 `Anime.js v4.5.0`）、原创三音轨与三播放模式声学引擎，以及基于 GitHub + Sveltia CMS 的无服务器内容发布链路。

---

## 站点架构

```mermaid
flowchart LR
    A["GitHub Pages<br/>原生静态站点 (.nojekyll)"] --> B["安全、字体与动效层<br/>Strict CSP · DOMPurify · LinkPolicy · Anime.js 4.5.0"]
    B --> C1["经典战术主站 (index.html)<br/>桌面战术五面板 · 独立双皮肤弹层 · 0ms PJAX"]
    B --> C2["Desk OS 桌面 (desk.html)<br/>全屏铺底多窗 · 悬浮 Dock · Tar V · Aplomb"]
    B --> C3["移动端与独立阅读<br/>900px 隔离底栏 · mobile.html · post.html"]
    D["Sveltia CMS (/admin/)<br/>本地化 Vendored 资产"] --> E["CF Worker OAuth<br/>public_repo · CSRF State"]
    E --> F["posts/*.md & data/*.json<br/>YAML Frontmatter 提交"]
```

---

## 双模式体验与快捷键

| 入口 | 定位与核心交互 |
| :--- | :--- |
| **经典档案主站**（[index.html](https://starsofdeduce.github.io/)） | 桌面端（`> 900px`）采用游戏战术控制台骨架与四大游戏化子界面（关于本站 / 文章档案 / 解决方案：全宽星座拓扑 + 左侧粘性 `SYSTEMS LAYER` 筛选栏与右侧双列卡片 / 实验终端 / 个人档案），通过 `styles/classic-tactical-*.css` 与 Desk OS 和移动端彻底解耦；归档支持排序与纯字数展示，阅读采用同源无刷新 PJAX（零闪屏不断音），内置 `CAPABILITY MATRIX`（7 领域 / 25 技能）与 `BUILD LOG`。 |
| **Desk OS 虚拟桌面**（[desk.html](https://starsofdeduce.github.io/desk.html)） | VisionOS 空间玻璃多窗口 Web 工作站：内置 **Aplomb 窗口居中**（右对齐快捷键胶囊）、**极客终端**（Criterion / SKILL 交互）、**三栏知识库阅读器**、**多域系统矩阵** 与三舱分离的 **声学与外观工作室**；最大化、`Alt+G` 智能网格与 `Alt+D` 双栏分屏均全屏铺底至悬浮圆角 Dock 之下（正文与底栏自动预留底部净空），内置底部快捷键提示条（悬停缩略图自动避让）、自由拖拽/磁吸格桌面图标与双层坐标持久化。 |
| **移动端与直达阅读**（[mobile.html](https://starsofdeduce.github.io/mobile.html) / `post.html`） | `<= 900px` 移动端保持独立视觉体验（五视图底部导航栏、TOC 抽屉、字号与专注模式切换），不受桌面战术样式波及；`mobile.html` 提供独立同源真机框架预览台，`post.html` 保持独立文章 URL 直达兼容并支持按 `Esc` 退出专注阅读模式。 |

| 快捷键 | 作用域 | 功能 |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | 全站通用 | 打开全局命令面板（跨面板跳转、检索文章与系统） |
| `Alt + V` | Desk OS | 唤出 **Tar V** 快捷启动面板（支持拖拽重排、失焦自动收起） |
| `Alt + C` | Desk OS | 触发 **Aplomb** 0px 可见边框居中当前窗口 |
| `Alt + D` | Desk OS | 一键双栏对照分屏 |
| `Alt + G` | Desk OS | 智能网格整理全部已开窗口 |
| `Alt + 方向键` | Desk OS | 键盘微调已选桌面图标网格位置 |
| `Esc` | 全站通用 | 跳过开场装配动画 / 关闭当前浮窗与抽屉 / 退出文章专注模式 |

---

## 核心特性与安全设计

| 维度 | 实现方案 |
| :--- | :--- |
| **零构建双模式原生前端** | 纯 HTML5 / CSS3 / 原生 ES 模块化脚本，通过 `.nojekyll` 直接部署至 GitHub Pages；由 `data/{posts-index,projects,skills}.json` 驱动双端统一数据模型。 |
| **0ms PJAX、物理动效与三模式声学引擎** | 经典主站 ↔ 文章详情通过 `js/site.js` + `js/post.js` 实现同源无刷新 PJAX 切换（顶栏 1 次点击直达且复用同一 `<audio>` 实例不断音）；`js/motion.js` 封装本地化 `Anime.js v4.5.0` 提供可中断速度衔接弹簧、五大视图双向平滑切换、全弹层开关双向退场与 View Transitions 主题过渡；`js/audio.js` 内置 `Interface Drift` 原创三音轨（附 `tools/generate_original_bgm.py`）、12 柱实时均衡器与**单曲循环 / 列表循环 / 随机播放**三种播放模式（状态持久化，Classic 战术分段条与 Desk OS 玻璃胶囊双皮肤区分，采用 MIT 协议 Lucide 内联 SVG 图标）。 |
| **三套主题与双皮肤隔离体系** | 全站同步适配 **极简瓷白（Light）**、**深空黑曜（Obsidian）**、**冷铂钛金（Titanium）** 三套高对比主题（含伪 3D 多边形信号标 `js/signal.js`、均衡器与声学面板）；桌面端 Classic（`> 900px`）与 Desk OS 彻底隔离共用组件皮肤（`Ctrl+K` 指令面板、音频抽屉、系统抽屉与图标材质各自独立）；Desk OS 配备 4 套原生无边框几何多面体 SVG 图标（亮色/黑曜为 **钴蓝系**，钛金实时切换为 **钢灰系**，覆盖 6 处 UI）与 4 套零元数据 WebP 壁纸及联动缩略图。 |
| **严格内容安全策略（CSP）** | 全站启用 `default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; font-src 'self'`，彻底禁止内联脚本、内联样式与第三方外连。 |
| **HTML 净化与安全 DOM 沙箱** | Markdown 文章渲染经本地化 `DOMPurify 3.4.17`（开启 `ALLOW_DATA_ATTR: false` 与 `SANITIZE_NAMED_PROPS: true`，禁用危险标签/属性）；`js/desk.js` 严格保持零 `innerHTML` 构建 DOM，其余视图模板汇点均经严格转义与同源校验，并对 `localStorage` 持久化数据执行严格结构校验（防原型污染与畸形数组）；`js/link-policy.js` 通过 `MutationObserver` 自动为外链注入 `noopener noreferrer` 并剥离非 HTTP(S) 危险协议。 |
| **本地化字体与 SHA-256 锁定** | 安全敏感依赖（`Anime.js 4.5.0`、`DOMPurify 3.4.17`、`Marked 15.0.12`、`Sveltia CMS`）及三套字体（`IBM Plex Sans`、`JetBrains Mono`、224 分片 `MiSans` unicode-range）全部本地化存档并记录 SHA-256 哈希，零外部 CDN 漂移风险（详见 [VENDORING.md](./VENDORING.md)）。 |
| **最小权限 OAuth 网关** | `cms-oauth-worker/` 托管于单个 Cloudflare Worker，强制精确 `ORIGINS` 白名单、锁定 `public_repo` 最小权限、`state` Cookie 防 CSRF 与 `Cache-Control: no-store`，密钥绝不进入公开仓库。 |

---

## 内容发布与 CMS 工作流

1. **在线后台写作**：访问 `/admin/` 使用 GitHub OAuth 登录 **Sveltia CMS**，可视化编辑 `posts/*.md`（含标题、简介、日期、标签与 Markdown 正文）并直接提交至 `main` 分支。
2. **手动新增文章**：在 `posts/` 目录新建 `<slug>.md`，遵循 `admin/config.yml` 定义的 Frontmatter 格式，并同步登记至 `data/posts-index.json`：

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

由于文章阅读器与数据模块通过 `fetch('./posts/...')` / `fetch('./data/...')` 加载本地资源，请使用任意本地静态服务器预览（避免 `file://` 同源限制）：

```powershell
git clone https://github.com/StarsofDeduce/StarsofDeduce.github.io.git
cd StarsofDeduce.github.io

# Python 内置静态服务
python -m http.server 8080
```

随后在浏览器访问：
- 经典档案主站：`http://127.0.0.1:8080/`
- Desk OS 虚拟桌面：`http://127.0.0.1:8080/desk.html`
- 移动端预览台：`http://127.0.0.1:8080/mobile.html`

### 依赖更新与安全规范

- 更新 `js/vendor/`、`admin/vendor/` 或 `assets/fonts/` 内的本地化依赖时，请同步核验并更新 [VENDORING.md](./VENDORING.md) 中的版本与 SHA-256 校验值。
- 如发现安全问题，请勿在公开 Issue 披露利用细节，请按照 [SECURITY.md](./SECURITY.md) 通过 GitHub 私有安全公告渠道报告。

---

<details>
<summary><strong>查看仓库目录结构</strong></summary>

```text
StarsofDeduce.github.io/
├── index.html                  # 经典档案主站入口（五面板 + 0ms PJAX 阅读 + 命令面板）
├── desk.html                   # Desk OS 虚拟极客桌面工作站
├── mobile.html                 # 同源移动端真机框架预览台
├── post.html                   # 独立文章直达阅读器
├── 404.html                    # 自定义 404 页面
├── styles/
│   ├── site.css                      # 主站基础布局、三主题变量与移动端视觉体系
│   ├── modules.css                   # 解决方案矩阵、实验终端、命令面板与基础音轨控件样式
│   ├── motion.css                    # 动效基线、滚动显现与交互态样式
│   ├── classic-tactical-shell.css    # 桌面端 Classic (>900px) 战术主控台骨架与 HUD 顶/底栏
│   ├── classic-tactical-views.css    # 桌面端四大子页游戏化布局与 Systems 左侧筛选栏
│   ├── classic-tactical-overlays.css # 桌面端 Classic 独立双皮肤（战术 Ctrl+K、Audio Deck、抽屉）
│   ├── classic-tactical-reader.css   # 桌面端文章阅读器战术导轨与视觉融合
│   ├── desk.css                      # Desk OS 空间玻璃多窗、全屏铺底悬浮 Dock、Tar V 与三舱工作室
│   └── mobile-stage.css              # 移动端独立预览台外壳样式
├── js/
│   ├── theme.js                      # <head> 同步主题/暗色变体与 View Transitions 过渡
│   ├── intro.js                      # 线框装配开场动画控制（含 svg.createDrawable）
│   ├── motion.js                     # 本地化 Anime.js 4.5.0 可中断弹簧与双向切换动效总线
│   ├── site.js                       # 五面板导航、双向视图切换、PJAX 路由与构建时间线
│   ├── post.js                       # Frontmatter 解析、DOMPurify 净化、TOC、专注模式与阅读进度
│   ├── desk.js                       # Desk OS 零 innerHTML 多窗引擎、全屏铺底整理与自由桌面图标
│   ├── systems.js                    # 系统架构拓扑图、层级计数徽章与双向详情抽屉
│   ├── lab.js                        # 交互式实验终端（Criterion / SKILL）
│   ├── palette.js                    # 全局 Ctrl+K 命令面板（支持双向开关动画）
│   ├── audio.js                      # 原创三音轨、三播放模式（单曲/列表/随机）与 12 柱均衡器
│   ├── signal.js                     # 伪 3D 空间多边形状态信号标
│   ├── link-policy.js                # MutationObserver 链接作用域与危险协议守卫
│   ├── mobile-stage.js               # 移动端预览台控制脚本
│   ├── marked.min.js                 # 本地化 Markdown 解析器（v15.0.12）
│   └── vendor/                       # SHA-256 锁定的 Anime.js 4.5.0（MIT）与 DOMPurify 3.4.17
├── data/
│   ├── posts-index.json        # 文章索引与元信息（含构建时间线数据源）
│   ├── projects.json           # 06 核心系统矩阵与架构拓扑配置
│   └── skills.json             # 7 大 AI Agent 能力域与 25 项技能目录
├── posts/                      # Markdown 技术文章档案（6 篇）
├── admin/                      # Sveltia CMS 后台与本地化字体/脚本
├── cms-oauth-worker/           # Cloudflare Worker GitHub OAuth 网关与部署指南
├── assets/
│   ├── audio/                  # Interface Drift 原创三音轨（MP3 + 预览 WAV）
│   ├── fonts/                  # 本地化 IBM Plex Sans / JetBrains Mono / MiSans 分片字体
│   └── visuals/                # 角色立绘主视觉、文章配图
│       ├── icons/              # 8 枚双主题静态 SVG 应用图标（钴蓝 / 钢灰）
│       └── wallpapers/         # 明暗双版零元数据 WebP 壁纸与 Studio 缩略图
├── tools/
│   └── generate_original_bgm.py # 原创背景音乐生成脚本
├── samples/                    # 开场装配与动态信号标设计探索样本
├── aplomb-logo.png             # Aplomb 官方图标（零元数据）
├── tar-v-logo.png              # Tar V 官方图标（零元数据）
├── VENDORING.md                # 本地化依赖来源与 SHA-256 校验清单
├── SECURITY.md                 # 安全响应政策
└── SITE-TODO.md                # 站点演进备忘录
```

</details>
