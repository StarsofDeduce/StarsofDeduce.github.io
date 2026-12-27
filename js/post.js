(() => {
  'use strict';

  const content = document.getElementById('article-content');
  const metaBox = document.getElementById('article-meta-box');
  const readingTime = document.getElementById('reading-time');
  const progress = document.getElementById('reading-progress');
  const state = document.getElementById('reading-state');
  const toc = document.getElementById('toc-list');
  const rail = toc.closest('.article-rail');
  const topbar = document.querySelector('.topbar');
  const pager = document.getElementById('article-pager');
  const related = document.getElementById('related-posts');
  const focusButton = document.getElementById('focus-toggle');
  const fontButtons = document.querySelectorAll('[data-font-size]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const focusKey = 'sod-reader-focus-v1';
  const fontKey = 'sod-reader-font-v1';
  const fontSizes = ['sm', 'md', 'lg'];
  const fallbackPosts = [
    { id: 'ai-agent-skills-library', title: 'SKILL 技能库实践：25 个跨端 AI Agent 能力域的分类与工程化沉淀', date: '2026-12-15', tags: ['Python', 'AI Agent', 'Skills', '工作流'], readingMinutes: 4 },
    { id: 'project-criterion-engine', title: 'Project Criterion：用 0-Token 轻核与多壳架构治理 AI 辅助开发', date: '2026-12-08', tags: ['TypeScript', 'AI Agent', '工程规范', 'MCP'], readingMinutes: 5 },
    { id: 'aplomb-window-centering', title: 'Aplomb：把 Windows 窗口真正摆到正中', date: '2026-10-20', tags: ['Python', 'PySide6', 'Windows', 'Win32'] },
    { id: 'tar-v-design', title: 'Tar V 架构与设计：打造 Windows 毛玻璃拟物风启动面板', date: '2026-10-10', tags: ['Electron', 'Windows', '毛玻璃拟物', '交互设计'] },
    { id: 'windhawk-mods', title: '深入 WindHawk：用 C++ 重塑 Windows 11 交互体验', date: '2026-10-05', tags: ['C++', 'WindHawk', 'Windows 11', '系统底层'] },
    { id: 'glassmorphism-web', title: '探索极客美学：从毛玻璃拟物到 Bento Grid 现代化主页', date: '2026-10-01', tags: ['Web 前端', '设计系统', 'Bento Grid', '极客文化'] }
  ];
  let fontSize = 'md';
  let readingMinutes = 0;
  let sections = [];
  let currentSection = null;
  let frame = 0;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function getPreference(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function savePreference(key, value) {
    try { localStorage.setItem(key, String(value)); } catch { /* Keep session-only settings. */ }
  }

  document.querySelectorAll('[data-fullscreen-toggle]').forEach(button => {
    button.hidden = !document.fullscreenEnabled;
    if (button.hidden) return;
    function syncFullscreen() {
      const active = Boolean(document.fullscreenElement);
      const label = active ? '退出全屏显示' : '切换全屏显示';
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', label);
      button.title = label;
    }
    button.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { syncFullscreen(); }
    });
    document.addEventListener('fullscreenchange', syncFullscreen);
    syncFullscreen();
  });

  function setFocus(enabled) {
    const focused = document.body.classList.toggle('is-focus-mode', Boolean(enabled));
    focusButton.setAttribute('aria-pressed', String(focused));
    focusButton.textContent = focused ? '退出专注' : '专注阅读';
    savePreference(focusKey, focused);
    scheduleUpdate();
    return focused;
  }

  function toggleFocus() {
    return setFocus(!document.body.classList.contains('is-focus-mode'));
  }

  function setFontSize(size) {
    if (!fontSizes.includes(size)) return fontSize;
    fontSize = size;
    fontSizes.forEach(value => document.body.classList.toggle(`is-font-${value}`, value === size));
    fontButtons.forEach(button => {
      const active = button.dataset.fontSize === size;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    savePreference(fontKey, size);
    scheduleUpdate();
    return fontSize;
  }

  window.SodPost = { toggleFocus, setFocus, setFontSize, getFontSize: () => fontSize };
  const savedFont = getPreference(fontKey);
  setFontSize(fontSizes.includes(savedFont) ? savedFont : 'md');
  setFocus(['true', '1'].includes(getPreference(focusKey)));
  fontButtons.forEach(button => button.addEventListener('click', () => setFontSize(button.dataset.fontSize)));
  focusButton.setAttribute('aria-keyshortcuts', 'F');
  focusButton.addEventListener('click', toggleFocus);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== 'f') return;
    if (document.querySelector('dialog[open]') || event.target.isContentEditable ||
        event.target.closest?.('input, textarea, select, dialog, [role="dialog"], [role="textbox"]')) return;
    event.preventDefault();
    toggleFocus();
  });

  function isPlainClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  function headerHeight() {
    return getComputedStyle(topbar).position === 'sticky' ? topbar.offsetHeight : 0;
  }

  function scrollToSection(heading, smooth) {
    const top = window.scrollY + heading.getBoundingClientRect().top - headerHeight() - 24;
    window.scrollTo({ top: Math.max(0, top), behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
  }

  function buildToc() {
    sections = [...content.querySelectorAll('h2, h3')].map((heading, index) => {
      heading.id = `section-${index + 1}`;
      const item = element('li', null, `toc-${heading.localName}`);
      const link = element('a', heading.textContent.trim() || `第 ${index + 1} 节`);
      link.href = `#${heading.id}`;
      link.addEventListener('click', event => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        scrollToSection(heading, true);
      });
      item.append(link);
      return { heading, item, link };
    });
    toc.replaceChildren(...sections.map(section => section.item));
    if (!sections.length) {
      toc.append(element('li', '本文无分节'));
      return;
    }
    window.applyLinkPolicy?.(toc);
    if (window.IntersectionObserver) {
      // Also catch headings moving through the viewport after images or fonts load.
      const observer = new IntersectionObserver(scheduleUpdate);
      sections.forEach(({ heading }) => observer.observe(heading));
    }
    const target = sections.find(({ link }) => link.hash === location.hash);
    if (target) scrollToSection(target.heading, false);
  }

  function updateSection(atBottom) {
    if (!sections.length) return;
    let next = sections[0];
    if (atBottom) {
      next = sections[sections.length - 1];
    } else if (window.scrollY > 1) {
      const line = headerHeight() + 40;
      for (const section of sections) {
        if (section.heading.getBoundingClientRect().top > line) break;
        next = section;
      }
    }
    if (next === currentSection) return;
    currentSection?.item.classList.remove('is-current');
    currentSection?.link.removeAttribute('aria-current');
    next.item.classList.add('is-current');
    next.link.setAttribute('aria-current', 'location');
    currentSection = next;
    // Reveal a clipped entry inside the sticky rail without moving the document.
    if (rail.clientHeight && rail.scrollHeight > rail.clientHeight) {
      const bounds = rail.getBoundingClientRect();
      const item = next.item.getBoundingClientRect();
      if (window.scrollY <= 1) rail.scrollTop = 0;
      else if (item.bottom > bounds.bottom) rail.scrollTop += item.bottom - bounds.bottom;
      else if (item.top < bounds.top) rail.scrollTop -= bounds.top - item.top;
    }
  }

  function updateProgress() {
    frame = 0;
    if (!readingMinutes) return;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = total > 0 ? Math.max(0, Math.min(1, window.scrollY / total)) : 1;
    const percent = Math.round(ratio * 100);
    updateSection(total > 0 && window.scrollY >= total - 1);
    if (state.getAttribute('aria-valuenow') === String(percent)) return;
    progress.style.width = `${percent}%`;
    state.textContent = `SCROLL / ${String(percent).padStart(3, '0')}%`;
    const remaining = Math.ceil(readingMinutes * (100 - percent) / 100);
    state.title = remaining ? `预计剩余 ${remaining} 分钟` : '已读完';
    state.setAttribute('aria-valuenow', String(percent));
    state.setAttribute('aria-valuetext', `${percent}% · ${state.title}`);
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(updateProgress);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  if (window.ResizeObserver) new ResizeObserver(scheduleUpdate).observe(document.body);
  document.getElementById('back-top').addEventListener('click', () => {
    if (/^#section-\d+$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* Try the legacy clipboard path on insecure origins or denied access. */ }
    const previous = document.activeElement;
    const field = element('textarea', null, 'sr-only');
    field.readOnly = true;
    field.value = text;
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previous?.focus({ preventScroll: true });
    }
  }

  function enhanceCodeBlocks() {
    content.querySelectorAll('pre').forEach(block => {
      const code = block.querySelector('code');
      const language = code?.className.match(/(?:^|\s)language-([\w.+#-]+)/i)?.[1] || 'CODE';
      // Capture the original text once, before adding any labels or feedback.
      const source = (code || block).textContent;
      const head = element('span', null, 'code-head code-header');
      const button = element('button', 'COPY', 'copy-code');
      button.type = 'button';
      button.setAttribute('aria-live', 'polite');
      let reset;
      button.addEventListener('click', async () => {
        const copied = await copyText(source);
        clearTimeout(reset);
        button.classList.toggle('is-copied', copied);
        button.classList.toggle('is-error', !copied);
        button.textContent = copied ? 'COPIED ✓' : '复制失败，请手动复制';
        reset = setTimeout(() => {
          button.classList.remove('is-copied', 'is-error');
          button.textContent = 'COPY';
        }, 1600);
      });
      head.append(element('span', language.toUpperCase(), 'code-lang'), button);
      block.prepend(head);
    });
  }

  function validId(id) {
    return typeof id === 'string' && /^[a-z0-9_-]+$/i.test(id);
  }

  function unquote(value) {
    return value.trim().replace(/^(["'])(.*)\1$/, '$2');
  }

  function parseFrontmatter(markdown) {
    const source = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const header = source.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
    const meta = {};
    if (!header) return { meta, body: source };
    let field;
    for (const line of header[1].split('\n')) {
      const entry = line.match(/^([\w-]+):\s*(.*)$/);
      if (entry) {
        field = entry[1];
        if (field === 'tags') {
          meta.tags = entry[2].replace(/^\[|\]$/g, '').split(',').map(unquote).filter(Boolean);
        } else if (['title', 'date', 'description'].includes(field)) {
          meta[field] = unquote(entry[2]);
        }
      } else if (field === 'tags' && /^\s*-\s+/.test(line)) {
        meta.tags.push(unquote(line.replace(/^\s*-\s+/, '')));
      }
    }
    return { meta, body: source.slice(header[0].length) };
  }

  async function get(url) {
    const response = await fetch(url, { signal: window.AbortSignal?.timeout?.(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
  }

  async function loadIndex() {
    try {
      const response = await get('./data/posts-index.json');
      const records = await response.json();
      const posts = records.filter(post => validId(post?.id));
      if (posts.length) return posts;
    } catch { /* Local fallback also works when the index has not been deployed yet. */ }
    return fallbackPosts;
  }

  function archiveLink(post, label) {
    const link = element('a');
    link.href = `./post.html?id=${encodeURIComponent(post.id)}`;
    link.target = '_self';
    link.append(element('span', label), element('strong', post.title || post.id));
    return link;
  }

  function tagsOf(post) {
    return Array.isArray(post.tags) ? post.tags.filter(tag => typeof tag === 'string' && tag.trim()) : [];
  }

  function renderArchive(posts, current) {
    const sorted = [...posts.values()].sort((a, b) => String(b.date || '').localeCompare(a.date || ''));
    const position = sorted.findIndex(post => post.id === current.id);
    pager.replaceChildren();
    function addNeighbor(post, direction, label) {
      if (!post) return;
      const link = archiveLink(post, label);
      pager.append(link);
      // The shared policy strips rel during insertion and click normalization.
      const restoreDirection = () => { link.rel = direction; };
      queueMicrotask(restoreDirection);
      link.addEventListener('click', restoreDirection);
    }
    addNeighbor(sorted[position - 1], 'prev', '← 上一篇');
    addNeighbor(sorted[position + 1], 'next', '下一篇 →');

    const tags = new Set(tagsOf(current).map(tag => tag.trim().toLowerCase()));
    const matches = sorted.filter(post => post.id !== current.id).map(post => ({
      post,
      score: tagsOf(post).filter(tag => tags.has(tag.trim().toLowerCase())).length
    }));
    matches.sort((a, b) => b.score - a.score);
    related.replaceChildren(...matches.slice(0, 4).map(({ post }, index) => {
      const link = archiveLink(post, String(index + 1).padStart(2, '0'));
      link.append(element('small', post.date || 'UNFILED'));
      return link;
    }));
    if (!matches.length) related.append(element('p', '暂无其他档案。'));
    window.applyLinkPolicy?.(pager);
    window.applyLinkPolicy?.(related);
    scheduleUpdate();
  }

  async function syncArchive(posts, current) {
    // Discover new files without re-downloading every locally indexed article.
    try {
      const listing = await get('https://api.github.com/repos/StarsofDeduce/StarsofDeduce.github.io/contents/posts');
      const files = await listing.json();
      const additions = await Promise.allSettled(files.map(async file => {
        const id = file.name?.match(/^([a-z0-9_-]+)\.md$/i)?.[1];
        if (!id || posts.has(id) || !file.download_url) return;
        if (new URL(file.download_url).origin !== 'https://raw.githubusercontent.com') return;
        const response = await get(file.download_url);
        return { id, ...parseFrontmatter(await response.text()).meta };
      }));
      const previousSize = posts.size;
      for (const result of additions) {
        if (result.status === 'fulfilled' && result.value) posts.set(result.value.id, result.value);
      }
      if (posts.size !== previousSize) renderArchive(posts, current);
    } catch { /* The local archive remains usable offline or when GitHub is rate-limited. */ }
  }

  function renderMetadata(post) {
    document.title = `${post.title || content.querySelector('h1')?.textContent || '文章档案'} · StarsofDeduce`;
    document.querySelector('meta[name="description"]').content = post.description || 'StarsofDeduce 的文章档案';
    // Count Han characters and English words in rendered text, not markup, URLs or reader controls.
    const chars = content.textContent.match(/\p{Script=Han}|[\p{Script=Latin}\d]+(?:['’\-][\p{Script=Latin}\d]+)*/gu)?.length || 0;
    readingMinutes = Number.isInteger(post.readingMinutes) && post.readingMinutes > 0
      ? post.readingMinutes : Math.max(1, Math.round(chars / 300));
    readingTime.textContent = `约 ${readingMinutes} 分钟 · ${chars} 字`;
    state.setAttribute('role', 'progressbar');
    state.setAttribute('aria-label', '阅读进度');
    const tags = tagsOf(post);
    const tagList = element('div', null, 'meta-tags');
    tagList.setAttribute('role', 'group');
    tagList.setAttribute('aria-label', '标签');
    for (const tag of tags.length ? tags : ['GENERAL']) tagList.append(element('span', tag, 'meta-tag'));
    metaBox.replaceChildren(
      element('span', `FILE / ${post.id.toUpperCase()}`),
      element('span', `DATE / ${post.date || 'UNFILED'}`),
      element('span', `READ / 约 ${readingMinutes} MIN`),
      tagList
    );
  }

  function showError(error) {
    const box = element('div', null, 'article-error');
    const link = element('a', '返回档案目录');
    link.href = './#intel';
    box.append(element('p', 'READ FAILURE', 'micro-label'), element('h1', '档案暂时无法读取'), element('p', error.message), link);
    content.replaceChildren(box);
    window.applyLinkPolicy?.(content);
    metaBox.replaceChildren(element('span', 'FILE / UNAVAILABLE'));
    toc.replaceChildren(element('li', '读取失败'));
    readingTime.textContent = '阅读时长未知';
    related.replaceChildren(element('p', '暂无相关档案。'));
    pager.replaceChildren();
  }

  async function loadArticle() {
    const id = new URLSearchParams(location.search).get('id') ?? 'tar-v-design';
    try {
      if (!validId(id)) throw new Error('档案编号无效');
      const [index, response] = await Promise.all([loadIndex(), get(`./posts/${id}.md`)]);
      const { meta, body } = parseFrontmatter(await response.text());
      const posts = new Map(index.map(post => [post.id, post]));
      const current = { ...posts.get(id), ...meta, id };
      posts.set(id, current);
      content.replaceChildren(DOMPurify.sanitize(marked.parse(body), {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'option', 'meta', 'link', 'base', 'dialog'],
        FORBID_ATTR: ['style', 'srcdoc'],
        SANITIZE_NAMED_PROPS: true,
        RETURN_DOM_FRAGMENT: true
      }));
      window.applyLinkPolicy?.(content);
      renderMetadata(current);
      enhanceCodeBlocks();
      buildToc();
      renderArchive(posts, current);
      syncArchive(posts, current);
    } catch (error) {
      showError(error);
    } finally {
      requestAnimationFrame(() => {
        document.body.classList.add('is-content-ready');
        scheduleUpdate();
      });
    }
  }

  document.addEventListener('click', event => {
    const link = event.target.closest?.('.back-link, .article-foot a, .related-list a, .article-pager a, .article-error a');
    if (!link || !isPlainClick(event) || reducedMotion.matches || link.origin !== location.origin || link.target === '_blank' || link.hasAttribute('download')) return;
    event.preventDefault();
    if (document.body.classList.contains('is-leaving')) return;
    document.body.classList.add('is-leaving');
    window.setTimeout(() => location.assign(link.href), 285);
  });
  window.addEventListener('pageshow', () => {
    document.body.classList.remove('is-leaving');
    scheduleUpdate();
  });
  loadArticle();
})();
