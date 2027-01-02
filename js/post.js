(() => {
  'use strict';

  const content = document.getElementById('article-content');
  const stage = content.closest('.article-stage');
  const metaBox = document.getElementById('article-meta-box');
  const progress = document.getElementById('reading-progress');
  const state = document.getElementById('reading-state');
  const readerDate = stage.querySelector('.reader-date');
  const toc = document.getElementById('toc-list');
  const rail = toc.closest('.article-rail');
  const topbar = document.querySelector('.topbar');
  const controls = stage.querySelector('.reading-controls');
  const fontGroup = controls.querySelector('.segmented');
  const articleHeader = stage.querySelector('.article-header');
  const nextArticle = document.getElementById('reader-next');
  const pager = document.getElementById('article-pager');
  const related = document.getElementById('related-posts');
  const tocDrawer = document.getElementById('mobile-toc-drawer');
  const mobileToc = document.getElementById('mobile-toc-list');
  const focusButtons = document.querySelectorAll('[data-focus-toggle]');
  const fontButtons = document.querySelectorAll('[data-font-size]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Match the desktop stylesheet, including the compact landscape exception.
  const desktopReader = window.matchMedia('(min-width: 901px) and (min-height: 541px), (min-width: 921px)');
  const focusKey = 'sod-reader-focus-v1';
  const fontKey = 'sod-reader-font-v1';
  const fontSizes = ['sm', 'md', 'lg'];
  const standalone = document.body.classList.contains('article-page');
  const siteUrl = 'https://starsofdeduce.github.io';
  const shareImage = siteUrl + '/assets/visuals/og-card.png';
  const initialTitle = document.title;
  const createdMetadata = new Set();
  const initialMetadata = [...document.head.querySelectorAll(
    'link[rel="canonical"], meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]'
  )].map(node => {
    const attribute = node.localName === 'link' ? 'href' : 'content';
    const key = node.localName === 'link' ? 'rel' : node.hasAttribute('property') ? 'property' : 'name';
    return { tag: node.localName, key, name: node.getAttribute(key), attribute, value: node.getAttribute(attribute) };
  });
  const views = ['overview', 'intel', 'systems', 'lab', 'identity'];
  const backLabels = {
    overview: '← 返回总览', intel: '← 返回档案目录', systems: '← 返回解决方案',
    lab: '← 返回实验终端', identity: '← 返回个人档案'
  };
  // Normalize the shared profile and repository links before the offline
  // system cards read them. The site link policy handles external navigation.
  const profileRoot = new URL('/', location.href);
  profileRoot.protocol = 'https:';
  profileRoot.hostname = 'github.com';
  profileRoot.port = '';
  document.querySelectorAll('a[data-github]').forEach(anchor => {
    anchor.href = new URL(anchor.dataset.github, profileRoot).href;
  });
  nextArticle.addEventListener('click', () => pager.querySelector('[rel="next"]')?.click());

  // Both entry points cycle through the same presets on compact screens.
  const presets = [...topbar.querySelectorAll('[data-theme-preset]')];
  const cycle = topbar.querySelector('.theme-toggle');
  const nextPreset = () => presets[(presets.findIndex(button => button.classList.contains('is-active')) + 1) % presets.length];
  function labelCycle() {
    cycle.setAttribute('aria-label', '切换至' + nextPreset().textContent + '主题');
  }
  cycle.addEventListener('click', () => nextPreset().click());
  document.addEventListener('sod:themechange', labelCycle);
  document.addEventListener('DOMContentLoaded', labelCycle, { once: true });

  const nav = topbar.querySelector('.primary-nav');
  function alignNav() {
    window.SDMotion?.glidePill?.(nav, nav.querySelector('.is-active'));
  }
  if (window.ResizeObserver) new ResizeObserver(alignNav).observe(nav);
  else window.addEventListener('resize', alignNav);
  document.fonts?.ready.then(alignNav);
  alignNav();

  function getOrigin(from) {
    if (views.includes(from)) return from;
    try {
      const last = sessionStorage.getItem('sod-last-view');
      if (views.includes(last)) return last;
    } catch { /* Private browsing can disable storage. */ }
    return 'intel';
  }
  let origin = null;
  let request = null;
  let articleId = null;
  let sectionObserver;
  const backLinks = document.querySelectorAll('.back-link');
  const footLink = document.querySelector('.article-foot a');

  const fallbackPosts = [
    { id: 'ai-agent-skills-library', title: 'SKILL 技能库实践：25 个跨端 AI Agent 能力域的分类与工程化沉淀', date: '2026-12-15', tags: ['Python', 'AI Agent', 'Skills', '工作流'] },
    { id: 'project-criterion-engine', title: 'Project Criterion：用 0-Token 轻核与多壳架构治理 AI 辅助开发', date: '2026-12-08', tags: ['TypeScript', 'AI Agent', '工程规范', 'MCP'] },
    { id: 'aplomb-window-centering', title: 'Aplomb：把 Windows 窗口真正摆到正中', date: '2026-10-20', tags: ['Python', 'PySide6', 'Windows', 'Win32'] },
    { id: 'tar-v-design', title: 'Tar V 架构与设计：打造 Windows 毛玻璃拟物风启动面板', date: '2026-10-10', tags: ['Electron', 'Windows', '毛玻璃拟物', '交互设计'] },
    { id: 'windhawk-mods', title: '深入 WindHawk：用 C++ 重塑 Windows 11 交互体验', date: '2026-10-05', tags: ['C++', 'WindHawk', 'Windows 11', '系统底层'] },
    { id: 'glassmorphism-web', title: '探索极客美学：从毛玻璃拟物到 Bento Grid 现代化主页', date: '2026-10-01', tags: ['Web 前端', '设计系统', 'Bento Grid', '极客文化'] }
  ];
  let fontSize = 'md';
  let sections = [];
  let currentSection = null;
  let frame = 0;
  let alignFont = false;
  function emitReader(phase, detail = { id: articleId, origin, standalone }) {
    document.dispatchEvent(new CustomEvent('sod:readerchange', { bubbles: true, detail: { phase, ...detail } }));
  }

  const entranceTargets = [content, metaBox, toc];
  function revealArticle() {
    // The shared route spring already moves the whole stage on a fast response.
    if (!desktopReader.matches || reducedMotion.matches || stage.classList.contains('sd-revealing')) return;
    for (const target of entranceTargets) {
      window.SDMotion?.animateIn?.(target, { y: 6, scale: 1, duration: 180, bounce: .1 });
    }
  }

  // SDMotion holds the last frame for reversals. Reader measurements and reused
  // PJAX nodes need the final, fully visible position instead.
  function finishEntrance() {
    for (const target of entranceTargets) {
      if (!target.classList.contains('sd-revealing')) continue;
      window.SDMotion?.cancel?.('reveal', target);
      target.classList.remove('sd-revealing');
      target.style.removeProperty('--sd-arrival');
      target.style.removeProperty('opacity');
      target.style.removeProperty('transform');
    }
  }

  const indexLabel = rail.querySelector('.toc-box > strong');
  const originalLabel = indexLabel.textContent;
  function syncReaderLayout() {
    indexLabel.textContent = desktopReader.matches ? 'DOC INDEX // TOC' : originalLabel;
    if (!desktopReader.matches && origin) {
      finishEntrance();
      window.SDMotion?.cancel?.('reader-type', content);
      window.SDMotion?.cancelWithin?.(fontGroup);
    }
    alignFont = desktopReader.matches;
    scheduleUpdate();
  }
  desktopReader.addEventListener('change', syncReaderLayout);
  syncReaderLayout();

  // Commit reflow once and restore the same heading's viewport coordinate.
  function preserveAnchor(commit) {
    alignFont = desktopReader.matches;
    let anchor = null;
    if (origin && window.scrollY > 1 && document.body.classList.contains('is-content-ready')) {
      if (desktopReader.matches) finishEntrance();
      const line = headerHeight() + 56;
      // Preserve a nearby heading. Deep within a long section the visible paragraph
      // or table row is a better anchor than a heading several screens away.
      const distance = node => Math.abs(node.getBoundingClientRect().top - line);
      for (const { heading } of sections) {
        if (distance(heading) <= 72 && (!anchor || distance(heading) < distance(anchor))) anchor = heading;
      }
      anchor ||= [...content.children].find(node => node.getBoundingClientRect().bottom > line);
      if (anchor?.matches('.table-scroll, ol, ul')) {
        anchor = [...anchor.querySelectorAll('tr, li')].find(node => node.getBoundingClientRect().bottom > line) || anchor;
      }
    }
    const before = anchor?.getBoundingClientRect().top;
    commit();
    if (anchor?.isConnected) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    scheduleUpdate();
  }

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

  if (standalone) document.querySelectorAll('[data-fullscreen-toggle]').forEach(button => {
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
    const animate = desktopReader.matches && innerWidth <= 1200 && !reducedMotion.matches &&
      document.body.classList.contains('is-content-ready');
    const article = content.parentElement;
    const left = animate && article.getBoundingClientRect().left;
    let focused;
    preserveAnchor(() => { focused = document.body.classList.toggle('is-focus-mode', Boolean(enabled)); });
    if (animate) {
      window.SDMotion?.cancel('reader-focus', article);
      const dx = left - article.getBoundingClientRect().left;
      if (dx) window.SDMotion?.play('reader-focus', article, () => {
        const shift = article.animate([{ transform: 'translate3d(' + dx + 'px,0,0)' }, { transform: 'none' }], {
          duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)'
        });
        return { stop: () => shift.cancel(), finished: shift.finished };
      });
    }
    focusButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(focused));
      if (button.id === 'focus-toggle') button.querySelector('span').textContent = focused ? '退出专注' : '专注';
    });
    savePreference(focusKey, focused);
    return focused;
  }

  function toggleFocus() {
    return setFocus(!document.body.classList.contains('is-focus-mode'));
  }

  function setFontSize(size) {
    if (!fontSizes.includes(size)) return fontSize;
    const changing = desktopReader.matches && size !== fontSize && document.body.classList.contains('is-content-ready');
    if (changing) finishEntrance();
    fontSize = size;
    preserveAnchor(() => fontSizes.forEach(value => document.body.classList.toggle(`is-font-${value}`, value === size)));
    fontButtons.forEach(button => {
      const active = button.dataset.fontSize === size;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    savePreference(fontKey, size);
    // Interpolate ink only. Animating font-size would rewrap the page on every frame.
    if (changing && !reducedMotion.matches) {
      window.SDMotion?.play?.('reader-type', content, () => {
        const fade = content.animate([{ opacity: .78 }, { opacity: 1 }], { duration: 140, easing: 'cubic-bezier(.2,.8,.2,1)' });
        return { stop: () => fade.cancel(), finished: fade.finished };
      }, () => {});
    }
    return fontSize;
  }

  window.SodPost = {
    get origin() { return origin; }, prepareArticle, cancelPreparation, loadArticle, closeArticle,
    toggleFocus, setFocus, setFontSize, getFontSize: () => fontSize
  };
  fontButtons.forEach(button => button.addEventListener('click', () => setFontSize(button.dataset.fontSize)));
  focusButtons.forEach(button => {
    button.setAttribute('aria-keyshortcuts', 'F');
    button.addEventListener('click', toggleFocus);
  });
  document.addEventListener('keydown', event => {
    if (!origin || event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const exitFocus = event.key === 'Escape' && document.body.classList.contains('is-focus-mode');
    if (!exitFocus && event.key.toLowerCase() !== 'f') return;
    if (exitFocus && (document.fullscreenElement || document.querySelector('#audio-deck:not([hidden])'))) return;
    if (document.querySelector('dialog[open]') || event.target.isContentEditable ||
        event.target.closest?.('input, textarea, select, dialog, [role="dialog"], [role="textbox"]')) return;
    event.preventDefault();
    toggleFocus();
  });

  function isPlainClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  function headerHeight() {
    const layout = getComputedStyle(topbar);
    return layout.position === 'sticky' ? topbar.offsetHeight + (parseFloat(layout.top) || 0) : 0;
  }

  function scrollToSection(heading, smooth) {
    // A click during the entrance must measure the final, untranslated heading.
    if (smooth && desktopReader.matches) finishEntrance();
    const top = window.scrollY + heading.getBoundingClientRect().top - headerHeight() - 24;
    window.scrollTo({ top: Math.max(0, top), behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
    if (smooth || !desktopReader.matches || document.fonts?.status !== 'loading') return;

    // A deep link may land before the CJK fonts finish wrapping earlier lines.
    // Measure within the moving article so its entrance cancels out of the delta.
    const offset = () => heading.getBoundingClientRect().top - content.getBoundingClientRect().top;
    const initial = offset();
    const scroll = window.scrollY;
    document.fonts.ready.then(() => {
      if (!desktopReader.matches || !heading.isConnected || window.scrollY !== scroll || location.hash !== '#' + heading.id) return;
      window.scrollTo({ top: Math.max(0, top + offset() - initial), behavior: 'instant' });
    });
  }

  let tocOpener, tocReturnFocus = true;
  document.getElementById('mobile-toc-open').addEventListener('click', event => {
    tocOpener = event.currentTarget;
    tocReturnFocus = true;
    tocDrawer.showModal();
    positionMarker(currentSection);
    const activeLink = mobileToc.querySelector('[aria-current]');
    const scroller = tocDrawer.querySelector('.toc-box');
    if (activeLink && scroller) {
      scroller.scrollTop = Math.max(0, activeLink.offsetTop - scroller.clientHeight / 3);
    }
  });
  document.getElementById('mobile-toc-close').addEventListener('click', () => tocDrawer.close());
  tocDrawer.addEventListener('close', () => {
    if (tocReturnFocus && tocOpener?.getClientRects().length) tocOpener.focus({ preventScroll: true });
  });
  const siteMenu = document.getElementById('reader-site-menu');
  let menuOpener;
  document.querySelector('[data-reader-menu-open]').addEventListener('click', event => {
    menuOpener = event.currentTarget; siteMenu.showModal();
  });
  document.querySelector('[data-reader-menu-close]').addEventListener('click', () => siteMenu.close());
  siteMenu.addEventListener('click', event => { if (event.target.closest('a')) siteMenu.close(); });
  siteMenu.addEventListener('close', () => { if (menuOpener?.getClientRects().length) menuOpener.focus({ preventScroll: true }); });
  tocDrawer.addEventListener('click', event => {
    if (event.target === tocDrawer && event.clientY < tocDrawer.getBoundingClientRect().top) tocDrawer.close();
  });
  matchMedia('(max-width: 920px)').addEventListener('change', event => {
    if (!event.matches && !document.body.classList.contains('is-focus-mode') && tocDrawer.open) tocDrawer.close();
  });

  function buildToc() {
    const lists = [toc, mobileToc];
    lists.forEach(list => list.replaceChildren());
    sections = [...content.querySelectorAll('h2, h3')].map((heading, index) => {
      heading.id = `section-${index + 1}`;
      const items = lists.map(list => {
        const item = element('li', null, `toc-${heading.localName}`);
        const link = element('a', heading.textContent.trim() || `第 ${index + 1} 节`);
        link.href = `#${heading.id}`;
        link.addEventListener('click', event => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          if (tocDrawer.open) { tocReturnFocus = false; tocDrawer.close(); }
          if (location.hash !== link.hash) {
            if (standalone) history.pushState(null, '', link.hash);
            else history.replaceState(history.state, '', link.hash);
          }
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
          scrollToSection(heading, true);
        });
        item.append(link);
        list.append(item);
        return item;
      });
      return { heading, items };
    });
    if (!sections.length) {
      lists.forEach(list => list.append(element('li', '本文无分节')));
      return;
    }
    lists.forEach(list => window.applyLinkPolicy?.(list));
    if (window.IntersectionObserver) {
      // Also catch headings moving through the viewport after images or fonts load.
      sectionObserver = new IntersectionObserver(scheduleUpdate);
      sections.forEach(({ heading }) => sectionObserver.observe(heading));
    }
    const target = sections.find(({ heading }) => heading.id === location.hash.slice(1));
    if (target) scrollToSection(target.heading, false);
  }

  function positionMarker(section) {
    if (!section) return;
    for (const item of section.items) {
      const height = item.offsetHeight;
      if (!height) continue;
      const list = item.parentElement;
      const y = item.offsetTop;
      list.style.setProperty('--toc-center', (y + height / 2) + 'px');
      list.style.setProperty('--toc-y', y + 'px');
      list.style.setProperty('--toc-span', String(height));
    }
  }

  function updateSection(atBottom, line) {
    if (!sections.length) return;
    let next = sections[0];
    if (atBottom) {
      next = sections[sections.length - 1];
    } else if (window.scrollY > 1) {
      for (const section of sections) {
        if (section.heading.getBoundingClientRect().top > line) break;
        next = section;
      }
    }
    if (next === currentSection) return;
    currentSection?.items.forEach(item => {
      item.classList.remove('is-current');
      item.firstElementChild.removeAttribute('aria-current');
    });
    next.items.forEach(item => {
      item.classList.add('is-current');
      item.firstElementChild.setAttribute('aria-current', 'location');
    });
    currentSection = next;
    positionMarker(next);
    // Reveal a clipped entry inside the sticky rail without moving the document.
    if (rail.clientHeight && rail.scrollHeight > rail.clientHeight) {
      const bounds = rail.getBoundingClientRect();
      const item = next.items[0].getBoundingClientRect();
      if (window.scrollY <= 1) rail.scrollTop = 0;
      else if (item.bottom > bounds.bottom) rail.scrollTop += item.bottom - bounds.bottom;
      else if (item.top < bounds.top) rail.scrollTop -= bounds.top - item.top;
    }
  }

  function updateProgress() {
    frame = 0;
    if (alignFont && origin && desktopReader.matches) {
      alignFont = false;
      window.SDMotion?.glidePill?.(fontGroup, fontGroup.querySelector('.is-active'));
    }
    if (!origin || !document.body.classList.contains('is-content-ready')) return;
    const header = headerHeight();
    const dock = articleHeader.getBoundingClientRect().bottom < header;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = total > 0 ? Math.max(0, Math.min(1, window.scrollY / total)) : 1;
    const percent = Math.round(ratio * 100);
    updateSection(total > 0 && window.scrollY >= total - 1, header + 56);
    controls.classList.toggle('is-docked', dock);
    progress.style.transform = `scaleX(${ratio.toFixed(5)})`;
    if (progress.getAttribute('aria-valuenow') === String(percent)) return;
    state.textContent = `SCROLL / ${String(percent).padStart(3, '0')}%`;
    state.title = percent >= 100 ? '已读完' : `${percent}%`;
    progress.setAttribute('aria-valuenow', String(percent));
    progress.setAttribute('aria-valuetext', state.title);
  }

  function scheduleUpdate() {
    if (origin && !frame) frame = requestAnimationFrame(updateProgress);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  function reconcileReader() {
    alignFont = desktopReader.matches;
    positionMarker(currentSection);
    scheduleUpdate();
  }
  window.addEventListener('resize', reconcileReader);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(reconcileReader);
    for (const target of [document.body, toc, mobileToc]) observer.observe(target);
  }
  function backToTop() {
    if (/^#section-\d+$/.test(location.hash)) history.replaceState(history.state, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
  document.querySelectorAll('[data-back-top]').forEach(button => button.addEventListener('click', backToTop));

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
        button.textContent = copied ? 'COPIED ✓' : 'RETRY';
        button.title = copied ? '已复制代码' : '复制失败，请手动复制或重试';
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

  async function get(url, signal = window.AbortSignal?.timeout?.(10000)) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
  }

  async function loadIndex() {
    const cached = window.SodSite?.getPosts();
    if (cached?.length) return cached.filter(post => validId(post?.id));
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
    link.href = `./post.html?id=${encodeURIComponent(post.id)}&from=${origin}`;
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
    nextArticle.hidden = !sorted[position + 1];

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

  function upsertMetadata(tag, key, name, attribute, value) {
    const selector = `${tag}[${key}="${name}"]`;
    let node = document.head.querySelector(selector);
    if (!node) {
      node = document.createElement(tag);
      node.setAttribute(key, name);
      if (value !== null) node.setAttribute(attribute, value);
      document.head.append(node);
      createdMetadata.add(selector);
    } else if (node.getAttribute(attribute) !== value) {
      // The shared link observer normalizes href mutations as navigation links.
      // Configure canonical links while detached so their rel survives.
      const target = tag === 'link' ? node.cloneNode() : node;
      if (value === null) target.removeAttribute(attribute);
      else target.setAttribute(attribute, value);
      if (target !== node) node.replaceWith(target);
    }
  }

  function resetMetadata() {
    document.title = initialTitle;
    for (const selector of createdMetadata) document.head.querySelector(selector)?.remove();
    for (const { tag, key, name, attribute, value } of initialMetadata) {
      upsertMetadata(tag, key, name, attribute, value);
    }
    createdMetadata.clear();
    // The directory's static #site-jsonld remains intact during PJAX reading.
    document.getElementById('post-jsonld')?.remove();
  }

  function renderMetadata(post) {
    const headline = post.title || content.querySelector('h1')?.textContent || '文章档案';
    const description = post.description || 'StarsofDeduce 的文章档案';
    const url = `${siteUrl}/post.html?id=${encodeURIComponent(post.id)}`;
    document.title = `${headline} · StarsofDeduce`;
    upsertMetadata('link', 'rel', 'canonical', 'href', url);
    upsertMetadata('meta', 'name', 'description', 'content', description);
    for (const [name, value] of Object.entries({
      'og:title': document.title, 'og:description': description, 'og:url': url, 'og:type': 'article'
    })) upsertMetadata('meta', 'property', name, 'content', value);
    for (const [name, value] of Object.entries({
      'twitter:title': document.title, 'twitter:description': description
    })) upsertMetadata('meta', 'name', name, 'content', value);
    let jsonld = document.head.querySelector('#post-jsonld');
    if (!jsonld) {
      jsonld = document.createElement('script');
      jsonld.id = 'post-jsonld';
      jsonld.type = 'application/ld+json';
      document.head.append(jsonld);
    }
    jsonld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline, description,
      datePublished: post.date || undefined,
      url, image: shareImage,
      author: { '@type': 'Person', name: 'StarsofDeduce', url: siteUrl + '/' },
      keywords: tagsOf(post)
    }).replace(/</g, '\\u003c');
    // Use the same index count as Desk. The cached index uses zero for missing counts.
    const chars = Number.isSafeInteger(post.chars) && post.chars > 0
      ? post.chars
      : content.textContent.match(/\p{Script=Han}|[\p{Script=Latin}\d]+(?:['’\-][\p{Script=Latin}\d]+)*/gu)?.length || 0;
    readerDate.textContent = post.date || '';
    if (post.date) readerDate.dateTime = post.date;
    const tags = tagsOf(post);
    const tagList = element('div', null, 'meta-tags');
    tagList.setAttribute('role', 'group');
    tagList.setAttribute('aria-label', '标签');
    for (const tag of tags.length ? tags : ['GENERAL']) tagList.append(element('span', tag, 'meta-tag'));
    const size = element('span', chars + ' 字', 'meta-size');
    size.title = post.id;
    metaBox.replaceChildren(size, tagList);
  }

  function showError(error) {
    nextArticle.hidden = true;
    const box = element('div', null, 'article-error');
    const link = element('a', '返回档案目录');
    link.href = './#intel';
    const retry = element('button', '重试读取', 'action-button');
    retry.type = 'button';
    retry.addEventListener('click', () => {
      stage.tabIndex = -1; stage.focus({ preventScroll: true });
      loadArticle(articleId, origin);
    });
    box.append(element('p', 'READ FAILURE', 'micro-label'), element('h1', '档案暂时无法读取'), element('p', error.message), retry, link);
    content.replaceChildren(box);
    window.applyLinkPolicy?.(content);
    metaBox.replaceChildren(element('span', 'FILE / UNAVAILABLE'));
    [toc, mobileToc].forEach(list => list.replaceChildren(element('li', '读取失败')));
    related.replaceChildren(element('p', '暂无相关档案。'));
    pager.replaceChildren();
  }

  // Share in-flight loads across rapid article switches. A failed load can be retried.
  const scripts = new Map();
  function loadScript(src, name) {
    if (window[name]) return Promise.resolve();
    if (!scripts.has(src)) {
      scripts.set(src, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        const fail = () => {
          scripts.delete(src);
          script.remove();
          reject(new Error('阅读组件加载失败'));
        };
        script.addEventListener('load', () => window[name] ? resolve() : fail());
        script.addEventListener('error', fail);
        document.head.append(script);
      }));
    }
    return scripts.get(src);
  }

  function closeArticle(notify = true) {
    const closed = origin ? { id: articleId, origin, standalone } : null;
    window.SDMotion?.cancelWithin(stage);
    finishEntrance();
    request?.abort();
    request = null;
    resetMetadata();
    stage.removeAttribute('aria-busy');
    origin = null;
    articleId = null;
    sectionObserver?.disconnect();
    sectionObserver = null;
    sections = [];
    currentSection = null;
    alignFont = false;
    controls.classList.remove('is-docked');
    nextArticle.hidden = true;
    cancelAnimationFrame(frame);
    frame = 0;
    if (tocDrawer.open) tocDrawer.close();
    if (siteMenu.open) siteMenu.close();
    document.body.classList.remove('is-content-ready', 'is-focus-mode', 'is-font-sm', 'is-font-md', 'is-font-lg');
    for (const node of [content, toc, mobileToc, related, pager, metaBox]) node.replaceChildren();
    for (const list of [toc, mobileToc]) {
      list.style.removeProperty('--toc-center');
      list.style.removeProperty('--toc-y');
      list.style.removeProperty('--toc-span');
    }
    progress.style.transform = 'scaleX(0)';
    state.textContent = 'SCROLL / 000%';
    state.removeAttribute('title');
    progress.removeAttribute('aria-valuenow');
    progress.removeAttribute('aria-valuetext');
    readerDate.textContent = '';
    readerDate.removeAttribute('datetime');
    if (notify && closed) emitReader('closed', closed);
  }

  // Fetch on navigation intent, while the outgoing panel is still visible.
  // The winning midpoint takes ownership of the request and the abort signal.
  let preparation;
  function cancelPreparation() {
    preparation?.controller.abort();
    preparation = null;
  }
  function prepareArticle(id) {
    if (preparation?.id === id) return;
    cancelPreparation();
    if (!validId(id)) return;
    const controller = new AbortController();
    const markdown = get('./posts/' + id + '.md', controller.signal).then(response => response.text());
    markdown.catch(() => {}); // A superseded route has no awaiting reader.
    preparation = { id, controller, markdown };
  }

  async function loadArticle(id, from) {
    if (request) closeArticle(false);
    prepareArticle(id);
    const prepared = preparation;
    preparation = null;
    const controller = prepared?.controller ?? new AbortController();
    request = controller;
    stage.setAttribute('aria-busy', 'true');
    nextArticle.hidden = false;
    origin = getOrigin(from);
    articleId = id;
    backLinks.forEach(link => {
      link.href = `./#${origin}`;
      link.textContent = backLabels[origin];
    });
    footLink.href = `./#${origin}`;
    footLink.textContent = origin === 'intel' ? '全部档案 →' : backLabels[origin];
    if (!standalone) {
      document.title = '读取档案 · StarsofDeduce';
      content.replaceChildren(element('p', '正在读取档案内容……', 'article-loading is-waiting'));
      metaBox.replaceChildren(element('span', '正在读取元数据'));
      [toc, mobileToc].forEach(list => list.replaceChildren(element('li', '正在建立目录')));
      related.replaceChildren(element('p', '正在同步索引……'));
      rail.scrollTop = related.closest('.related-panel').scrollTop = 0;
    }
    const savedFont = getPreference(fontKey);
    setFontSize(fontSizes.includes(savedFont) ? savedFont : 'md');
    setFocus(['true', '1'].includes(getPreference(focusKey)));
    emitReader('loading');
    const timeout = setTimeout(() => controller.abort(), 10000);
    let phase = 'ready';
    try {
      if (!validId(id)) throw new Error('档案编号无效');
      const [index, markdown] = await Promise.all([
        loadIndex(), prepared.markdown,
        loadScript('./js/vendor/purify-3.4.17.min.js', 'DOMPurify'), loadScript('./js/marked.min.js', 'marked')
      ]);
      if (request !== controller) return;
      const { meta, body } = parseFrontmatter(markdown);
      const posts = new Map(index.map(post => [post.id, post]));
      const current = { ...posts.get(id), ...meta, id };
      posts.set(id, current);
      const renderer = new marked.Renderer();
      // Keep raw Markdown HTML as text. Chromium can report inline styles even
      // while parsing a detached document, before the sanitizer strips them.
      renderer.html = ({ text }) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      const fragment = DOMPurify.sanitize(marked.parse(body, { renderer }), {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'option', 'meta', 'link', 'base', 'dialog'],
        FORBID_ATTR: ['style', 'srcdoc', 'autofocus'],
        ALLOW_DATA_ATTR: false,
        SANITIZE_NAMED_PROPS: true,
        RETURN_DOM_FRAGMENT: true
      });
      for (const image of fragment.querySelectorAll('img')) {
        image.loading = 'lazy';
        image.decoding = 'async';
        const path = image.getAttribute('src');
        if (path === './assets/visuals/posts/aplomb-general-dark.webp') {
          image.width = 860;
          image.height = 664;
        } else if (path === './assets/visuals/posts/aplomb-picker-dark.webp') {
          image.width = 925;
          image.height = 473;
        }
      }
      content.replaceChildren(fragment);
      window.applyLinkPolicy?.(content);
      renderMetadata(current);
      enhanceCodeBlocks();
      content.querySelectorAll('table').forEach(table => {
        const scroll = element('div', null, 'table-scroll');
        table.before(scroll);
        scroll.append(table);
      });
      buildToc();
      renderArchive(posts, current);
    } catch (error) {
      if (request === controller) { phase = 'error'; showError(error); }
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        stage.removeAttribute('aria-busy');
        document.body.classList.add('is-content-ready');
        if (phase === 'ready') revealArticle();
        scheduleUpdate();
        emitReader(phase);
      }
    }
  }

  if (!standalone) return;
  let leaving = false;
  const postPath = location.pathname;
  // Reloading a pushed post URL can leave Classic entries in this document's
  // history. Back then changes the URL without loading the Classic shell.
  window.addEventListener('popstate', () => {
    if (location.pathname === postPath || leaving) return;
    leaving = true;
    window.SodAudio?.fadeOut?.(120)?.catch?.(() => {});
    location.reload();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('.back-link, .topbar .brand, .topbar .nav-link, .reader-site-menu a, .article-foot a, .related-list a, .article-pager a, .article-error a');
    if (!link || !isPlainClick(event) || link.origin !== location.origin || link.target === '_blank' || link.hasAttribute('download')) return;
    event.preventDefault();
    if (leaving || document.body.matches('.is-leaving, .is-leaving-back')) return;
    leaving = true;
    window.SDMotion?.cancelWithin(stage);
    finishEntrance();
    window.SodAudio?.fadeOut?.(120)?.catch?.(() => {});
    location.assign(link.href);
  });
  window.addEventListener('pageshow', () => {
    leaving = false;
    document.body.classList.remove('is-leaving', 'is-leaving-back');
    scheduleUpdate();
  });
  const params = new URLSearchParams(location.search);
  loadArticle(params.get('id') ?? 'tar-v-design', params.get('from'));
})();
