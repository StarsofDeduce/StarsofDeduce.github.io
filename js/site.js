(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const pad = value => String(value).padStart(2, '0');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const views = ['overview', 'intel', 'systems', 'lab', 'identity'];
  const channels = {
    overview: 'ARCHIVE ONLINE', intel: 'INDEX CHANNEL READY', systems: 'SYSTEMS OPERATIONAL',
    lab: 'LAB SANDBOX ACTIVE', identity: 'IDENTITY VERIFIED'
  };
  const panels = document.querySelectorAll('[data-panel]');
  const links = [...document.querySelectorAll('.nav-link[data-view]')];
  let currentView;
  let indexedPosts = [];

  function setView(name) {
    const view = views.includes(name) ? name : 'overview';
    if (location.hash !== `#${view}`) {
      if (!currentView || name !== view) history.replaceState(null, '', `#${view}`);
      else history.pushState(null, '', `#${view}`);
    }
    if (currentView === view) return;
    if (view !== 'systems' && byId('system-drawer')?.open) window.SodSystems?.closeDrawer();
    if (currentView && window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
    currentView = view;
    panels.forEach(panel => {
      const active = panel.dataset.panel === view;
      panel.classList.toggle('is-active', active);
      panel.setAttribute('aria-hidden', String(!active));
    });
    links.forEach(link => {
      const active = link.dataset.view === view;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'page');
        document.title = `${link.textContent.trim()} · StarsofDeduce`;
      } else link.removeAttribute('aria-current');
    });
    byId('channel-status').textContent = channels[view];
    document.dispatchEvent(new CustomEvent('sod:viewchange', { bubbles: true, detail: { view } }));
  }

  window.SodSite = { setView, getView: () => currentView, getPosts: () => indexedPosts.slice() };
  window.addEventListener('hashchange', () => setView(location.hash.slice(1)));
  byId('next-panel').addEventListener('click', () => setView(views[(views.indexOf(currentView) + 1) % views.length]));
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const trigger = event.target.closest('[data-view], [data-jump]');
    if (trigger) {
      event.preventDefault();
      setView(trigger.dataset.view || trigger.dataset.jump);
      if (trigger.matches('.feature-card[data-feature="tar-v"]')) window.SodSystems?.openDrawer('tar-v');
      return;
    }
    const post = event.target.closest('a.dispatch-card[href], a.forum-row[href]');
    if (!post || reducedMotion.matches) return;
    event.preventDefault();
    if (document.body.classList.contains('is-leaving')) return;
    document.body.classList.add('is-leaving');
    window.setTimeout(() => location.assign(post.href), 285);
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || !event.target.matches?.('[data-jump][tabindex]')) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) event.target.click();
    }
  });
  window.addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));

  document.querySelectorAll('[data-fullscreen-toggle]').forEach(button => {
    button.hidden = !document.fullscreenEnabled;
    if (button.hidden) return;
    function syncFullscreen() {
      const active = Boolean(document.fullscreenElement);
      const label = active ? '退出全屏显示' : '切换全屏显示';
      press(button, active);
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

  // Hero motion: retain the elapsed time on pause, but restart a full cycle on manual selection.
  const overview = document.querySelector('.overview-panel');
  const sequence = overview.querySelector('.hero-sequence');
  const slides = overview.querySelectorAll('[data-hero-slide]');
  const dots = sequence.querySelectorAll('[data-hero-to]');
  const compact = matchMedia('(max-width: 920px)');
  const motionBlocked = () => currentView !== 'overview' || document.hidden || reducedMotion.matches;
  const overlayOpen = () => document.querySelector('dialog[open], #boot-sequence:not([hidden])');
  let activeHero = 0, elapsed = 0, duration = 5200, lastTick = 0, autoplayFrame = 0;
  let controlsHovered = false, wheelUnlock = 0;
  let px = 0, py = 0, targetX = 0, targetY = 0, pointerFrame = 0;

  function setHero(index, manual = true) {
    activeHero = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === activeHero;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === activeHero);
      dot.setAttribute('aria-current', String(i === activeHero));
    });
    byId('hero-current').textContent = pad(activeHero + 1);
    duration = manual ? 9000 : 5200;
    elapsed = 0;
    lastTick = performance.now();
    sequence.style.setProperty('--hero-progress', '0');
  }

  function advance(now) {
    elapsed += Math.max(0, now - lastTick);
    lastTick = now;
    if (elapsed >= duration) setHero(activeHero + 1, false);
    else sequence.style.setProperty('--hero-progress', (elapsed / duration).toFixed(5));
    autoplayFrame = requestAnimationFrame(advance);
  }

  function translate(x, y) {
    px = x;
    py = y;
    overview.style.setProperty('--px', x.toFixed(4));
    overview.style.setProperty('--py', y.toFixed(4));
  }

  function easePointer() {
    pointerFrame = 0;
    const dx = targetX - px, dy = targetY - py;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < .001) return translate(targetX, targetY);
    translate(px + dx * .14, py + dy * .14);
    pointerFrame = requestAnimationFrame(easePointer);
  }

  function syncMotion() {
    const blocked = motionBlocked() || overlayOpen();
    if (blocked) {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = targetX = targetY = 0;
      if (px || py) translate(0, 0);
    }
    if (currentView !== 'overview') controlsHovered = false;
    if (blocked || controlsHovered) {
      cancelAnimationFrame(autoplayFrame);
      autoplayFrame = 0;
    } else if (!autoplayFrame) {
      lastTick = performance.now();
      autoplayFrame = requestAnimationFrame(advance);
    }
  }

  overview.addEventListener('pointermove', event => {
    if (motionBlocked() || event.pointerType === 'touch' || overlayOpen()) return;
    const rect = overview.getBoundingClientRect();
    const clamp = n => Math.max(-1, Math.min(1, n));
    targetX = clamp(2 * (event.clientX - rect.left) / rect.width - 1);
    targetY = clamp(2 * (event.clientY - rect.top) / rect.height - 1);
    if (!pointerFrame) pointerFrame = requestAnimationFrame(easePointer);
  });
  overview.querySelectorAll('.hero-sequence, .hero-actions').forEach(control => {
    control.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      controlsHovered = true;
      syncMotion();
    });
    control.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return;
      controlsHovered = false;
      syncMotion();
    });
  });
  overview.addEventListener('pointerleave', () => {
    targetX = targetY = 0;
    if (!pointerFrame && (px || py)) pointerFrame = requestAnimationFrame(easePointer);
  });
  dots.forEach(dot => dot.addEventListener('click', () => setHero(Number(dot.dataset.heroTo))));
  overview.addEventListener('wheel', event => {
    if (compact.matches || currentView !== 'overview' || overlayOpen() || event.ctrlKey || event.metaKey) return;
    if (!event.deltaY || (!event.deltaMode && Math.abs(event.deltaY) < 12)) return;
    // On short desktop viewports the lower band must still be reachable by scrolling.
    if (document.documentElement.scrollHeight > innerHeight + 2 && !event.target.closest('.hero-slides')) return;
    event.preventDefault();
    const now = performance.now();
    if (now < wheelUnlock) return;
    wheelUnlock = now + 620;
    setHero(activeHero + Math.sign(event.deltaY));
  }, { passive: false });
  document.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (currentView !== 'overview' || event.defaultPrevented || event.isComposing || overlayOpen()) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (document.activeElement.matches('input, select, textarea, [role="textbox"]') || document.activeElement.isContentEditable) return;
    event.preventDefault();
    setHero(activeHero + (event.key === 'ArrowDown' ? 1 : -1));
  });
  const overlayObserver = new MutationObserver(syncMotion);
  document.querySelectorAll('dialog, #boot-sequence').forEach(node => {
    overlayObserver.observe(node, { attributes: true, attributeFilter: ['open', 'hidden'] });
  });
  document.addEventListener('sod:viewchange', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  setHero(0, false);
  setView(location.hash.slice(1));

  // The static index is authoritative for reading metrics. These records also keep a
  // usable directory when neither the JSON file nor the optional remote sync is available.
  const fallbackPosts = [
    {
      id: 'ai-agent-skills-library', title: 'SKILL 技能库实践：25 个跨端 AI Agent 能力域的分类与工程化沉淀',
      description: '如何把日常高频使用的 25 个 AI Agent Skill 按 7 大功能域梳理成跨 Antigravity、Claude Code 与 Codex 的可复用工程资产。',
      date: '2026-12-15', tags: ['Python', 'AI Agent', 'Skills', '工作流'], chars: 981, readingMinutes: 4, featured: true,
      excerpt: '把一个 Skill 搬到另一台电脑，说明还在，配色检索却用不了。整理技能库时，按什么找和按什么搬，是两个不同的问题。'
    },
    {
      id: 'project-criterion-engine', title: 'Project Criterion：用 0-Token 轻核与多壳架构治理 AI 辅助开发',
      description: '从个人自律到团队 Git 原生治理，解析如何用本地 <50ms 快路径、Hooks、Micro-Skills 与策略下限锁构建不烧 Token 的工程规范引擎。',
      date: '2026-12-08', tags: ['TypeScript', 'AI Agent', '工程规范', 'MCP'], chars: 1268, readingMinutes: 5, featured: true,
      excerpt: '打开项目时发现分支落后，提醒一句就够了。准备推送时分支仍然落后，同一条规则就该拦下这次操作。'
    },
    { id: 'aplomb-window-centering', title: 'Aplomb：把 Windows 窗口真正摆到正中', description: '从 DWM 可见边框、全局热键到无阻塞窗口枚举，记录一款克制的 Windows 窗口居中工具。', date: '2026-10-20', tags: ['Python', 'PySide6', 'Windows', 'Win32'], chars: 1396, readingMinutes: 5 },
    { id: 'tar-v-design', title: 'Tar V 架构与设计：打造 Windows 毛玻璃拟物风启动面板', description: '探索 Electron 进程分离架构、Win32 图标提取与界面设计。', date: '2026-10-10', tags: ['Electron', 'Windows', '毛玻璃拟物', '交互设计'], chars: 517, readingMinutes: 2 },
    { id: 'windhawk-mods', title: '深入 WindHawk：用 C++ 重塑 Windows 11 交互体验', description: '解析动态注入、消息循环拦截与系统交互定制。', date: '2026-10-05', tags: ['C++', 'WindHawk', 'Windows 11', '系统底层'], chars: 367, readingMinutes: 2 },
    { id: 'glassmorphism-web', title: '探索极客美学：从毛玻璃拟物到 Bento Grid 现代化主页', description: '关于个人主页视觉系统与前端实现的阶段性记录。', date: '2026-10-01', tags: ['Web 前端', '设计系统', 'Bento Grid', '极客文化'], chars: 300, readingMinutes: 1 }
  ];
  const search = byId('archive-search');
  const sort = byId('archive-sort');
  const tagRail = byId('archive-tags');
  const tagToggle = byId('archive-tags-toggle');
  const list = byId('forum-list');
  const home = byId('home-dispatches');
  const layoutKey = 'sod-archive-layout-v1';
  const tagsExpandedKey = 'sod-archive-tags-expanded-v1';
  const cacheKey = 'sod-post-index-v3';
  let selectedTag = '';

  function escapeHTML(value = '') {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function highlighter(terms) {
    if (!terms.length) return escapeHTML;
    const literals = terms.slice().sort((a, b) => b.length - a.length).map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`(${literals.join('|')})`, 'iu');
    return text => String(text).split(pattern).map((part, i) => i % 2 ? `<mark>${escapeHTML(part)}</mark>` : escapeHTML(part)).join('');
  }

  function press(button, active) {
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }

  function renderTags() {
    const counts = new Map();
    for (const post of indexedPosts) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    const tags = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
    if (!counts.has(selectedTag)) selectedTag = '';
    tagRail.innerHTML = ['', ...tags].map(tag => `<button type="button" class="filter-pill" data-tag="${escapeHTML(tag)}">${escapeHTML(tag || '全部')}</button>`).join('');
    syncTags();
    syncTagRail();
  }

  function syncTags() {
    tagRail.querySelectorAll('[data-tag]').forEach(button => press(button, button.dataset.tag === selectedTag));
  }

  function syncTagRail() {
    const expanded = tagRail.classList.contains('is-expanded');
    const width = tagRail.clientWidth;
    let overflowCount = 0;
    if (!expanded && width) {
      // Count pills beyond the first viewport, independent of the current scroll position.
      const edge = tagRail.getBoundingClientRect().left + tagRail.clientLeft + width - tagRail.scrollLeft;
      for (const pill of tagRail.querySelectorAll('.filter-pill')) {
        if (pill.getBoundingClientRect().right > edge + .5) overflowCount++;
      }
    }
    tagRail.classList.toggle('is-overflowing', !expanded && overflowCount > 0);
    if (!tagToggle) return;
    tagToggle.hidden = !expanded && !overflowCount;
    tagToggle.setAttribute('aria-expanded', String(expanded));
    const label = expanded ? '收起' : `展开全部 (+${overflowCount})`;
    if (tagToggle.textContent !== label) tagToggle.textContent = label;
  }

  let tagFrame = 0;
  function scheduleTagRail() {
    if (tagFrame) return;
    tagFrame = requestAnimationFrame(() => {
      tagFrame = 0;
      syncTagRail();
    });
  }

  if (tagToggle) {
    try { tagRail.classList.toggle('is-expanded', localStorage.getItem(tagsExpandedKey) === 'true'); } catch { /* Storage is optional. */ }
    tagToggle.addEventListener('click', () => {
      const expanded = tagRail.classList.toggle('is-expanded');
      syncTagRail();
      try { localStorage.setItem(tagsExpandedKey, String(expanded)); } catch { /* Keep this page's state. */ }
    });
  }
  if (window.ResizeObserver) new ResizeObserver(scheduleTagRail).observe(tagRail);
  window.addEventListener('resize', scheduleTagRail);
  document.fonts?.addEventListener('loadingdone', scheduleTagRail);
  document.addEventListener('sod:viewchange', event => {
    if (event.detail.view === 'intel') scheduleTagRail();
  });
  tagRail.addEventListener('wheel', event => {
    if (!tagRail.classList.contains('is-overflowing') || event.ctrlKey || event.metaKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const maxScroll = tagRail.scrollWidth - tagRail.clientWidth;
    if (event.deltaY > 0 ? tagRail.scrollLeft >= maxScroll - .5 : tagRail.scrollLeft <= .5) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? tagRail.clientWidth : 1;
    tagRail.scrollLeft += event.deltaY * unit;
  }, { passive: false });

  function renderForum() {
    const terms = [...new Set(search.value.toLowerCase().split(/\s+/).filter(Boolean))];
    const mark = highlighter(terms);
    const matches = indexedPosts.filter(post => {
      if (selectedTag && !post.tags.includes(selectedTag)) return false;
      const text = [post.title, post.date, post.description, post.excerpt, ...post.tags].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
    if (sort.value === 'readingMinutes') matches.sort((a, b) => b.readingMinutes - a.readingMinutes);
    const total = `${pad(indexedPosts.length)} 份记录`;
    byId('archive-count').textContent = selectedTag || terms.length ? `${pad(matches.length)} / ${total}` : total;
    const grid = list.classList.contains('is-grid');
    const searchHits = text => terms.some(term => text.toLowerCase().includes(term));
    list.innerHTML = matches.map((post, i) => {
      const description = post.description || post.excerpt || '';
      const summary = !searchHits(description) && post.excerpt && searchHits(post.excerpt) ? post.excerpt : description;
      const preview = summary && (grid || searchHits(summary)) ? `<span class="forum-description">${mark(summary)}</span>` : '';
      return `<a class="forum-row" href="./post.html?id=${encodeURIComponent(post.id)}" target="_self">
        <span class="forum-index">${pad(i + 1)}</span>
        <div class="forum-title"><strong>${mark(post.title)}</strong>${preview}
          <small>${mark(post.tags.join(' / ') || '未分类')} <span class="reading-time">约 ${post.readingMinutes} 分钟</span></small>
        </div>
        <time>${mark(post.date || '—')}</time>
        <span class="forum-status">${post === indexedPosts[0] ? 'NEW TRANSMISSION' : 'ARCHIVED'}</span>
      </a>`;
    }).join('') || '<div class="forum-loading">没有匹配的档案，请尝试其他关键词。</div>';
    window.applyLinkPolicy?.(list);
  }

  function setLayout(layout) {
    list.classList.toggle('is-grid', layout === 'grid');
    document.querySelectorAll('[data-layout]').forEach(button => press(button, button.dataset.layout === layout));
    if (indexedPosts.length) renderForum();
  }
  let layout;
  try { layout = localStorage.getItem(layoutKey); } catch { /* Storage is optional. */ }
  setLayout(layout === 'grid' ? 'grid' : 'list');
  document.querySelectorAll('[data-layout]').forEach(button => button.addEventListener('click', () => {
    setLayout(button.dataset.layout);
    try { localStorage.setItem(layoutKey, button.dataset.layout); } catch { /* Keep the current page's layout. */ }
  }));
  tagRail.addEventListener('click', event => {
    const button = event.target.closest('[data-tag]');
    if (!button) return;
    selectedTag = button.dataset.tag;
    syncTags();
    renderForum();
  });
  sort.addEventListener('change', renderForum);
  search.addEventListener('input', renderForum);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    if (search.value) {
      search.value = '';
      renderForum();
    } else search.blur();
  });

  function renderHome() {
    home.innerHTML = indexedPosts.slice(0, 3).map((post, i) => `<a class="dispatch-card" href="./post.html?id=${encodeURIComponent(post.id)}" target="_self">
      <div class="dispatch-head">
        <span class="dispatch-index">${pad(i + 1)}</span>
        <span class="dispatch-tag">${escapeHTML(post.tags[0] || 'NOTE')}</span>
        <span class="dispatch-read">约 ${post.readingMinutes} 分钟</span>
      </div>
      <strong>${escapeHTML(post.title)}</strong>
      <p class="dispatch-excerpt">${escapeHTML(post.excerpt || post.description)}</p>
      <div class="dispatch-foot">
        <time>${escapeHTML(post.date || 'UNFILED')}</time>
        <span class="dispatch-arrow">读取 →</span>
      </div>
    </a>`).join('');
    window.applyLinkPolicy?.(home);
  }

  function publish(posts) {
    indexedPosts = posts.slice().sort((a, b) => b.date.localeCompare(a.date));
    renderHome();
    renderTags();
    renderForum();
  }

  function normalize(records) {
    if (!Array.isArray(records)) return [];
    return records.filter(post => typeof post?.id === 'string' && /^[a-z0-9_-]+$/i.test(post.id)).map(post => {
      const tags = Array.isArray(post.tags) ? post.tags.map(tag => String(tag).trim()).filter(Boolean) : [];
      const chars = Number.isInteger(post.chars) && post.chars > 0 ? post.chars : 0;
      const readingMinutes = Number.isInteger(post.readingMinutes) && post.readingMinutes > 0 ? post.readingMinutes : Math.max(1, Math.round(chars / 300));
      return {
        ...post, title: String(post.title || post.id), date: String(post.date || ''), tags: [...new Set(tags)],
        description: String(post.description || ''), excerpt: String(post.excerpt || ''), chars, readingMinutes
      };
    });
  }

  function parsePost(id, markdown) {
    const text = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const header = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
    const unquote = value => value.trim().replace(/^(["'])(.*)\1$/, '$2');
    const meta = { id, tags: [] };
    let field;
    for (const line of (header?.[1] || '').split('\n')) {
      const entry = line.match(/^([\w-]+):\s*(.*)$/);
      if (entry) {
        field = entry[1];
        if (field === 'tags') meta.tags = entry[2].replace(/^\[|\]$/g, '').split(',').map(unquote).filter(Boolean);
        else if (['title', 'date', 'description'].includes(field)) meta[field] = unquote(entry[2]);
      } else if (field === 'tags' && /^\s*-\s+/.test(line)) meta.tags.push(unquote(line.replace(/^\s*-\s+/, '')));
    }
    const body = text.slice(header?.[0].length || 0).replace(/^#{1,6}\s+.*$|^---$/gm, '').trim();
    meta.chars = body.match(/\p{Script=Han}|[\p{Script=Latin}\d]+/gu)?.length || 0;
    meta.excerpt = body.split(/\n\s*\n/)[0].slice(0, 120);
    return meta;
  }

  async function get(url) {
    const response = await fetch(url, { signal: window.AbortSignal?.timeout?.(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
  }

  async function syncArchive(local) {
    try {
      const cache = JSON.parse(sessionStorage.getItem(cacheKey));
      if (cache?.savedAt > Date.now() - 15 * 60 * 1000 && Array.isArray(cache.posts)) return normalize(cache.posts);
    } catch { /* Ignore unavailable or invalid caches. */ }
    // The listing is enough for known IDs; never download each indexed article again.
    const known = new Set(local.map(post => post.id));
    const files = await (await get('https://api.github.com/repos/StarsofDeduce/StarsofDeduce.github.io/contents/posts')).json();
    const records = await Promise.allSettled(files.map(async file => {
      const id = file.name?.match(/^([a-z0-9_-]+)\.md$/i)?.[1];
      if (!id || known.has(id) || !file.download_url) return;
      if (new URL(file.download_url).origin !== 'https://raw.githubusercontent.com') return;
      return parsePost(id, await (await get(file.download_url)).text());
    }));
    const posts = normalize(records.filter(record => record.status === 'fulfilled' && record.value).map(record => record.value));
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), posts })); } catch { /* The directory remains usable. */ }
    return posts;
  }

  async function loadPosts() {
    let local = [];
    try { local = normalize(await (await get('./data/posts-index.json')).json()); } catch { /* Use the offline directory. */ }
    const base = local.length ? local : normalize(fallbackPosts);
    publish(base);
    try {
      const additions = await syncArchive(base);
      if (!additions.length) return;
      // A freshly deployed index supersedes cached additions, including their reading metrics.
      const posts = new Map([...additions, ...base].map(post => [post.id, post]));
      if (posts.size > base.length) publish([...posts.values()]);
    } catch { /* Offline, timeouts and rate limits leave the static directory untouched. */ }
  }
  loadPosts();

  const systemIndex = byId('system-index');
  const digits = '0123456789ABCDEF';
  function scramble() {
    if (document.hidden || reducedMotion.matches) return;
    let frame = 0;
    const timer = window.setInterval(() => {
      if (++frame < 7 && !document.hidden && !reducedMotion.matches) {
        systemIndex.textContent = Array.from({ length: 4 }, () => digits[Math.floor(Math.random() * 16)]).join('');
      } else {
        window.clearInterval(timer);
        systemIndex.textContent = String(Math.floor(2100 + Math.random() * 7700));
        systemIndex.closest('.signal-meter')?.setAttribute('aria-label', `系统索引 ${systemIndex.textContent}`);
      }
    }, 78);
  }
  scramble();
  window.setInterval(scramble, 2400);
  const clock = byId('clock');
  function updateClock() {
    const now = new Date();
    clock.textContent = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join(':');
  }
  updateClock();
  window.setInterval(updateClock, 1000);
})();
