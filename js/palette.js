(() => {
  'use strict';

  const inReader = () => document.body.classList.contains('article-page');
  const isDesk = document.body.classList.contains('desk-page');

  let departing = false;
  function leavePage(href, warp = false) {
    if (departing || document.body.matches('.is-leaving, .is-leaving-back')) return;
    departing = true;
    if (warp && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.body.classList.add('is-leaving', 'is-warping');
    }
    // The existing audio fade runs independently of the committed navigation.
    try { window.SodAudio?.fadeOut?.(120)?.catch?.(() => {}); }
    catch { /* A failed optional fade must not block departure. */ }
    location.assign(href);
  }
  window.addEventListener('pageshow', () => {
    departing = false;
    document.body.classList.remove('is-leaving', 'is-leaving-back', 'is-warping');
  });

  // Both classic pages share the signal meter and the page departure overlay.
  if (!isDesk) {
    document.querySelector('.desk-portal-btn')?.addEventListener('click', event => {
      const link = event.currentTarget;
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          link.origin !== location.origin || link.target === '_blank' || link.hasAttribute('download')) return;
      event.preventDefault();
      leavePage(link.href);
    });
    document.querySelector('.topbar .signal-meter')?.addEventListener('dblclick', event => {
      if (event.button === 0) leavePage('./desk.html', true);
    });
  }

  const dialog = document.getElementById('cmd-palette');
  const input = document.getElementById('cmd-input');
  const results = document.getElementById('cmd-results');
  if (!dialog || !input || !results) return;

  const isOpen = () => dialog.open;
  const hints = dialog.querySelector('.cmd-hints');
  let posts = [];
  let projects = [];
  let loaded = false;
  let entries = [];
  let active = -1;
  let returnFocus;
  let composing = false;

  function escapeHTML(value) {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function navigate(view) {
    if (!window.SodSite) return leavePage(`./#${view}`);
    if (document.getElementById('system-drawer')?.open) window.SodSystems?.closeDrawer();
    window.SodSite.setView(view);
  }

  function cycleFont() {
    const sizes = ['sm', 'md', 'lg'];
    const current = sizes.indexOf(window.SodPost?.getFontSize?.());
    window.SodPost?.setFontSize(sizes[(current + 1) % sizes.length]);
  }

  function visitProfile() {
    const link = document.querySelector('[data-github="StarsofDeduce"][href]');
    if (link) return link.click();
    // Reuse a locally configured repository origin, without a runtime URL literal.
    const repository = projects.find(project => typeof project.repository === 'string')?.repository;
    if (repository) {
      const url = new URL(repository, location.href);
      if (url.protocol === 'https:' && url.hostname === 'github.com' && /^\/starsofdeduce\//i.test(url.pathname)) {
        return window.open(new URL('./', url).href, '_blank', 'noopener,noreferrer');
      }
    }
    navigate('identity');
  }

  const navigation = [
    ['关于本站', 'overview', '首页 总览 home about'],
    ['文章档案', 'intel', '文章目录 archive posts'],
    ['解决方案', 'systems', '系统节点 projects'],
    ['实验终端', 'lab', '实验室 sandbox'],
    ['个人档案', 'identity', '个人资料 profile']
  ].map(([label, view, keywords]) => ({ label, hint: view.toUpperCase(), keywords, run: () => navigate(view) }));

  navigation.unshift(isDesk
    ? { label: '返回经典档案主站', hint: 'CLASSIC', keywords: 'home 主页 返回', run: () => leavePage('./#overview') }
    : { label: '进入虚拟桌面工作站 · Desk OS', hint: 'DESK OS', keywords: 'desk os desktop 桌面 工作站 平行空间', run: () => leavePage('./desk.html') });

  navigation.push({
    label: '移动端同步展示台 · Mobile Preview', hint: 'MOBILE', keywords: 'mobile phone 手机 移动端 预览 展台',
    run: () => leavePage('./mobile.html')
  });

  const deskApps = [
    ['Tar V', 'tar-v', '启动器 快捷入口'],
    ['Aplomb', 'aplomb', '窗口 居中'],
    ['Terminal', 'terminal', '终端 命令行'],
    ['Archive Reader', 'archive', '档案 文章 阅读器'],
    ['Audio Studio', 'audio', '音乐 音频 工作室']
  ].map(([label, id, keywords]) => ({ label, hint: 'DESK APP', keywords, run: () => window.SodDesk.openApp(id) }));

  const controls = [
    { label: '切换蓝图浅色 / 战术深色主题', hint: 'THEME', keywords: 'light dark blueprint tactical 明暗', run: () => window.SodTheme?.toggle() },
    { label: '切换蓝图浅色 · Blueprint Light', hint: 'LIGHT', keywords: 'theme 主题 明亮', run: () => window.SodTheme?.set('light') },
    ...[
      ['暗色样例 A · 黑曜石墨 (Obsidian)', 'obsidian'],
      ['暗色样例 B · 钛金暖炭 (Titanium)', 'titanium']
    ].map(([label, variant]) => ({ label, hint: 'DARK', keywords: 'theme 主题 深色', run: () => window.SodTheme?.setVariant(variant, true) })),
    { label: '播放 / 暂停背景音乐', hint: 'MUSIC', keywords: 'audio play pause BGM 音频', run: () => window.SodAudio?.toggle() },
    ...['01 Original', '02 Restrained', '03 Tactical Groove'].map((label, i) => ({
      label, hint: '切换音轨', keywords: 'track music audio 音乐', run: () => window.SodAudio?.setTrack(i, true)
    })),
    { label: '打开 Sveltia CMS', hint: 'ADMIN', keywords: '内容管理 后台 写作', run: () => leavePage('./admin/') },
    { label: '访问 GitHub', hint: 'STARSOFDEDUCE', keywords: '主页 仓库', run: visitProfile }
  ];
  const readerControls = [
    { label: '专注阅读模式', hint: 'FOCUS', keywords: '阅读器 reader', run: () => window.SodPost?.toggleFocus() },
    { label: '切换字号', hint: 'FONT SIZE', keywords: '字体 大小 阅读', run: cycleFont }
  ];
  const classicControls = isDesk ? [] : [
    { label: '重播开机建设序列', hint: 'REPLAY', keywords: 'intro boot 开场动画', run: () => window.SodIntro?.replay() }
  ];

  // Each source becomes searchable independently, even when the other is offline.
  async function read(url) {
    try {
      const response = await fetch(url, { signal: window.AbortSignal?.timeout?.(8000) });
      if (response.ok) return await response.json();
    } catch { /* Keep the built-in commands and any available page data. */ }
  }

  function loadData() {
    if (loaded) return;
    loaded = true;
    if (!window.SodSite?.getPosts?.()?.length) {
      read('./data/posts-index.json').then(data => {
        if (Array.isArray(data)) posts = data;
        if (isOpen()) render(true);
      });
    }
    read('./data/projects.json').then(data => {
      projects = Array.isArray(data?.projects) ? data.projects :
        [...document.querySelectorAll('.system-card[data-system]')].map(card => ({
          id: card.dataset.system, name: card.querySelector('h3')?.textContent.trim(), subtitle: card.querySelector('p')?.textContent
        }));
      if (isOpen()) render(true);
    });
  }

  function groups() {
    const latest = window.SodSite?.getPosts?.();
    const archive = (latest?.length ? latest : posts).filter(post =>
      typeof post?.id === 'string' && /^[a-z0-9_-]+$/i.test(post.id) && post.title).map(post => ({
      label: post.title, hint: post.date, keywords: [post.tags, post.description, post.excerpt, post.id].flat(),
      run: () => {
        const href = `./post.html?id=${encodeURIComponent(post.id)}`;
        const currentView = window.SodSite?.getView() || window.SodPost?.origin;
        const destination = ['overview', 'intel', 'systems', 'lab', 'identity'].includes(currentView)
          ? `${href}&from=${encodeURIComponent(currentView)}` : href;
        if (window.SodSite) window.SodSite.openPost(destination);
        else leavePage(destination);
      }
    }));
    const systems = projects.filter(project => project?.id && project.name).map(project => ({
      label: project.name, hint: project.code || project.id, keywords: [project.stack, project.subtitle, project.id].flat(),
      run: () => {
        navigate('systems');
        if (window.SodSite) window.SodSystems?.openDrawer(project.id);
      }
    }));
    return [
      ['视图导航 / NAVIGATION', navigation],
      ['桌面应用 / DESK APPS', isDesk && window.SodDesk?.openApp ? deskApps : []],
      ['文章档案 / ARCHIVES', archive],
      ['系统节点 / SYSTEMS', systems], ['快捷控制 / COMMANDS', controls.concat(inReader() ? readerControls : classicControls)]
    ];
  }

  // Prefer a contiguous hit to a compact subsequence (e.g. "tarv" → "Tar V").
  function matchField(text, term) {
    const start = text.indexOf(term);
    if (start >= 0) {
      return { score: text === term ? 0 : start === 0 ? 1 : 2, ranges: [[start, start + term.length]] };
    }
    if (term.length < 2 || term.length > text.length) return;
    const ranges = [];
    let cursor = 0;
    for (const char of term) {
      const at = text.indexOf(char, cursor);
      if (at < 0 || (cursor && at - cursor > 5)) return;
      cursor = at + char.length;
      ranges.push([at, cursor]);
    }
    const gaps = cursor - ranges[0][0] - term.length;
    if (gaps <= term.length * 3) return { score: 6 + gaps / term.length, ranges };
  }

  function highlight(text, ranges) {
    let html = '', cursor = 0;
    for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
      if (end <= cursor) continue;
      html += escapeHTML(text.slice(cursor, start));
      html += `<mark>${escapeHTML(text.slice(Math.max(start, cursor), end))}</mark>`;
      cursor = end;
    }
    return html + escapeHTML(text.slice(cursor));
  }

  function match(command, terms) {
    const keywords = Array.isArray(command.keywords) ? command.keywords : command.keywords.split(' ');
    const fields = [command.label, command.hint || '', ...keywords].map(value => String(value || ''));
    const hits = fields.map(() => []);
    let score = 0;
    for (const term of terms) {
      let best;
      fields.forEach((field, i) => {
        const hit = matchField(field.toLowerCase(), term);
        if (!hit) return;
        const cost = hit.score + (i === 0 ? 0 : i === 1 ? 1 : 3);
        if (!best || cost < best.cost) best = { cost, i, ranges: hit.ranges };
      });
      if (!best) return;
      score += best.cost;
      hits[best.i].push(...best.ranges);
    }
    // An exact project name should beat a longer article title starting with that name.
    if (fields[0].toLowerCase().replace(/\s+/g, '') === terms.join('')) score = -1;
    // Standalone search aliases are redundant below the matching command.
    const details = fields.slice(2).flatMap((text, i) =>
      hits[i + 2].length && !terms.includes(text.toLowerCase()) ? [highlight(text, hits[i + 2])] : []);
    return { command, score, label: highlight(fields[0], hits[0]), hint: highlight(fields[1], hits[1]), details: details.join(' · ') };
  }

  function select(index, scroll = true) {
    if (!entries.length) {
      if (hints) hints.dataset.count = '00';
      return;
    }
    entries[active]?.option.setAttribute('aria-selected', 'false');
    active = (index + entries.length) % entries.length;
    const option = entries[active].option;
    option.setAttribute('aria-selected', 'true');
    if (hints) hints.dataset.count = [active + 1, entries.length].map(n => String(n).padStart(2, '0')).join(' / ');
    input.setAttribute('aria-activedescendant', option.id);
    if (scroll) {
      const list = results.getBoundingClientRect();
      const row = option.getBoundingClientRect();
      if (row.top < list.top + 10) results.scrollTop -= list.top + 10 - row.top;
      else if (row.bottom > list.bottom - 10) results.scrollTop += row.bottom - list.bottom + 10;
    }
  }

  function render(refresh = false) {
    if (composing || !isOpen()) return;
    const terms = [...new Set(input.value.toLowerCase().split(/\s+/).filter(Boolean))];
    const previous = entries[active];
    const scrollTop = results.scrollTop;
    // Anchor the first visible row on a late network response, even if the
    // user scrolled the keyboard selection completely out of the viewport.
    const top = results.getBoundingClientRect().top;
    const anchor = refresh && scrollTop > 0
      ? entries.find(item => item.option.getBoundingClientRect().bottom > top)
      : previous;
    const offset = anchor && anchor.option.getBoundingClientRect().top - top;
    const sections = groups().map(([title, commands]) => ({
      title, items: commands.map(command => {
        const item = match(command, terms);
        if (item) item.key = `${title}::${command.label}::${command.hint || ''}`;
        return item;
      }).filter(Boolean).sort((a, b) => a.score - b.score)
    })).filter(group => group.items.length).sort((a, b) => a.items[0].score - b.items[0].score);

    entries = [];
    active = -1;
    input.removeAttribute('aria-activedescendant');
    results.innerHTML = sections.map(({ title, items }, group) => {
      const options = items.map(item => {
        const index = entries.push(item) - 1;
        const detail = item.details ? `<br><small>${item.details}</small>` : '';
        return `<div class="cmd-item" role="option" id="cmd-option-${index}" data-index="${index}" aria-selected="false"><span>${item.label}${detail}</span><small>${item.hint}</small></div>`;
      }).join('');
      return `<div role="group" aria-labelledby="cmd-group-${group}"><div class="cmd-group-title" id="cmd-group-${group}">${escapeHTML(title)}</div>${options}</div>`;
    }).join('') || '<div class="cmd-empty" role="status">没有匹配的命令</div>';
    results.querySelectorAll('[role="option"]').forEach((option, i) => { entries[i].option = option; });
    const restored = previous ? entries.findIndex(item => item.key === previous.key) : -1;
    const target = anchor && entries.find(item => item.key === anchor.key);
    if (target && scrollTop > 0) {
      results.scrollTop += target.option.getBoundingClientRect().top - results.getBoundingClientRect().top - offset;
    } else results.scrollTop = 0;
    select(Math.max(0, restored), !refresh || !target);
  }

  function open(initialQuery = '') {
    window.SodIntro?.skip?.();
    if (isOpen() && composing) return;
    if (!isOpen()) {
      composing = false;
      if (document.activeElement?.closest('#audio-deck')) {
        document.getElementById('audio-deck-toggle')?.focus({ preventScroll: true });
      }
      window.SodAudio?.toggleDeck?.(false);
      returnFocus = document.activeElement;
      entries = [];
      active = -1;
      results.scrollTop = 0;
      dialog.showModal();
    }
    document.querySelectorAll('[data-cmd-open]').forEach(button => button.setAttribute('aria-expanded', 'true'));
    input.value = initialQuery;
    input.setAttribute('aria-expanded', 'true');
    input.focus({ preventScroll: true });
    render();
    loadData();
  }

  function close() {
    if (!isOpen() && !returnFocus) return;
    composing = false;
    const restore = returnFocus;
    returnFocus = null;
    window.SDMotion?.cancelWithin(dialog);
    if (isOpen()) dialog.close();
    if (isOpen()) return; // A focus handler reopened the dialog.
    document.querySelectorAll('[data-cmd-open]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    if (restore?.isConnected && !restore.closest('[inert], [hidden]') && document.activeElement !== restore) {
      restore.focus({ preventScroll: true });
    }
  }

  function toggle() { if (isOpen()) close(); else open(); }

  function execute(index) {
    const entry = entries[index];
    if (!entry || composing || !isOpen()) return;
    close();
    entry.command.run();
  }

  input.setAttribute('aria-expanded', 'false');
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; render(); });
  input.addEventListener('input', event => { if (!event.isComposing) render(); });
  input.addEventListener('keydown', event => {
    if (composing || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
    const keys = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: entries.length - 1 };
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) execute(active);
    } else if (!event.shiftKey && !event.metaKey && !event.ctrlKey && Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      select(keys[event.key]);
    }
  });
  results.addEventListener('click', event => {
    const option = event.target.closest('[role="option"]');
    if (option) execute(Number(option.dataset.index));
  });
  document.getElementById('cmd-close')?.addEventListener('click', close);
  // A queued native close event may arrive after the next open().
  dialog.addEventListener('close', () => { if (!isOpen()) close(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); if (!composing) close(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-cmd-open]')) open();
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || composing || event.keyCode === 229) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!event.repeat) toggle();
    } else if (isOpen() && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }, true);
  window.SodPalette = { open, close, toggle, isOpen };
})();
