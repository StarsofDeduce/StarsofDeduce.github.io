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
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.hidden || window.SDMotion?.reduced?.();
  const hints = dialog.querySelector('.cmd-hints');
  let posts = [];
  let projects = [];
  let skills = [];
  let skillsRepository = '';
  let loaded = false;
  let entries = [];
  let active = -1;
  let returnFocus;
  let composing = false;
  let closing = null;
  let selection;
  preference.addEventListener('change', () => { if (preference.matches) selection?.cancel(); });

  // Geometry is local and fixed. Search results only supply escaped text.
  const glyphs = {
    'DESK OS': 'M3 4h18v13H3zM8 21h8m-4-4v4M3 8h18M9 8v9',
    OVERVIEW: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    INTEL: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h4',
    SYSTEMS: 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
    SKILLS: 'M12 6v15M12 6C9 3 5 3 3 4v15c3-1 6 0 9 2 3-2 6-3 9-2V4c-2-1-6-1-9 2M6 8h3M15 8h3M6 12h3M15 12h3',
    RSS: 'M4 4a16 16 0 0 1 16 16M4 10a10 10 0 0 1 10 10M6 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    LAB: 'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8',
    IDENTITY: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
    MOBILE: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2',
    MUSIC: 'M9 17V6l11-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    THEME: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18M15 5v14M18 7v10',
    COMMANDS: 'M5 6l6 6-6 6M13 18h7'
  };
  const aliases = { LIGHT: 'THEME', DARK: 'THEME', '切换音轨': 'MUSIC', CLASSIC: 'OVERVIEW' };
  function glyph(hint, section) {
    const name = aliases[hint] || hint;
    const fallback = section.endsWith('ARCHIVES') ? glyphs.INTEL : section.endsWith('SYSTEMS') ? glyphs.SYSTEMS :
      section.endsWith('SKILLS') ? glyphs.SKILLS : glyphs.COMMANDS;
    const path = Object.hasOwn(glyphs, name) ? glyphs[name] : fallback;
    return `<svg class="cmd-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  }
  const enter = hints?.querySelector('span:nth-child(2) kbd');
  if (enter) {
    enter.textContent = '↵';
    enter.setAttribute('aria-label', 'Enter');
  }

  // The shared exit holds its final frame until the owner hides the surface.
  function clearMotion() {
    dialog.classList.remove('sd-revealing');
    dialog.style.removeProperty('--sd-arrival');
    dialog.style.removeProperty('transform');
    dialog.style.removeProperty('opacity');
  }

  function show() {
    // Cancellation can settle an exit synchronously. Retire its callback first.
    closing = null;
    window.SDMotion?.cancelWithin?.(dialog);
    dialog.classList.remove('is-closing');
    if (!isOpen()) dialog.showModal();
    if (!isOpen() || closing) return;
    if (reduced() || !window.SDMotion?.animateIn) return clearMotion();
    window.SDMotion?.animateIn?.(dialog, { y: -6, scale: .98, duration: 190, bounce: .10 })?.catch?.(() => {});
  }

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
    { label: '切换浅色 / 深色主题', hint: 'THEME', keywords: 'light dark blueprint tactical 明暗', run: () => window.SodTheme?.toggle() },
    { label: '陶瓷浅色 · Ceramic Light', hint: 'LIGHT', keywords: 'theme 主题 明亮 蓝图 blueprint', run: () => window.SodTheme?.set('light') },
    ...[
      ['萤碳暗色 · Volt', 'volt', 'theme 主题 深色 暗色 萤碳 volt lattice'],
      ['消色暗色 · Mono', 'mono', 'theme 主题 深色 暗色 消色 无彩 mono achromatic caliper']
    ].map(([label, variant, keywords]) => ({ label, hint: 'DARK', keywords, run: () => window.SodTheme?.setVariant(variant, true) })),
    { label: '播放 / 暂停背景音乐', hint: 'MUSIC', keywords: 'audio play pause BGM 音频', run: () => window.SodAudio?.toggle() },
    ...['01 Original', '02 Restrained', '03 Tactical Groove'].map((label, i) => ({
      label, hint: '切换音轨', keywords: 'track music audio 音乐', run: () => window.SodAudio?.setTrack(i, true)
    })),
    { label: '打开 Sveltia CMS', hint: 'ADMIN', keywords: '内容管理 后台 写作', run: () => leavePage('./admin/') },
    { label: '订阅 RSS · feed.xml', hint: 'RSS', keywords: 'rss atom feed xml 订阅 推送 更新', run: () => leavePage('./feed.xml') },
    { label: '访问 GitHub', hint: 'STARSOFDEDUCE', keywords: '主页 仓库', run: visitProfile }
  ];
  const readerControls = [
    { label: '专注阅读模式', hint: 'FOCUS', keywords: '阅读器 reader', run: () => window.SodPost?.toggleFocus() },
    { label: '切换字号', hint: 'FONT SIZE', keywords: '字体 大小 阅读', run: cycleFont }
  ];
  const classicControls = isDesk ? [] : [
    { label: '重播开机建设序列', hint: 'REPLAY', keywords: 'intro boot 开场动画', run: () => window.SodIntro?.replay() }
  ];

  // Each source becomes searchable independently, even when another is offline.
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
    read('./data/skills.json').then(data => {
      skills = Array.isArray(data?.skills) ? data.skills.filter(skill =>
        typeof skill?.id === 'string' && /^[a-z0-9_-]+$/i.test(skill.id) &&
        typeof skill.name === 'string' && skill.name.trim()) : [];
      skillsRepository = '';
      try {
        const repository = new URL(data?.meta?.repository);
        if (repository.origin === 'https://github.com' && !repository.username && !repository.password &&
            !repository.search && !repository.hash && /^\/StarsofDeduce\/[a-z0-9_-][a-z0-9_.-]*\/?$/i.test(repository.pathname)) {
          skillsRepository = repository.href.replace(/\/$/, '');
        }
      } catch { /* Invalid or missing repositories fall back to the skill library. */ }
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
    const skillEntries = skills.map(skill => ({
      label: skill.name,
      hint: [skill.domainLabel, skill.domain].find(value => typeof value === 'string' && value.trim()) || 'SKILL',
      showKeywordMatches: true,
      keywords: [skill.id, skill.domain, skill.domainLabel, skill.summary,
        ...(Array.isArray(skill.triggers) ? skill.triggers : []), 'skill', 'skills', '技能']
        .flat().filter(value => typeof value === 'string' && value.trim()),
      run: () => {
        if (isDesk && window.SodDesk?.openApp) {
          return window.SodDesk.openApp('terminal', { command: 'skill ' + skill.id });
        }
        if (skillsRepository && typeof skill.path === 'string' && !skill.path.includes('..') &&
            /^skills\/[a-z0-9_-]+\/[a-z0-9_-]+\/SKILL\.md$/i.test(skill.path)) {
          return window.open(`${skillsRepository}/blob/main/${skill.path}`, '_blank', 'noopener,noreferrer');
        }
        navigate('systems');
        window.SodSystems?.openDrawer?.('skill-library');
      }
    }));
    return [
      ['视图导航 / NAVIGATION', navigation],
      ['桌面应用 / DESK APPS', isDesk && window.SodDesk?.openApp ? deskApps : []],
      ['文章档案 / ARCHIVES', archive],
      ['系统节点 / SYSTEMS', systems], ['快捷控制 / COMMANDS', controls.concat(inReader() ? readerControls : classicControls)],
      ['技能库 / SKILLS', skillEntries]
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
    // Keep skill triggers visible; other standalone aliases need no extra detail.
    const details = fields.slice(2).flatMap((text, i) =>
      hits[i + 2].length && (command.showKeywordMatches || !terms.includes(text.toLowerCase())) ? [highlight(text, hits[i + 2])] : []);
    return { command, score, label: highlight(fields[0], hits[0]), hint: highlight(fields[1], hits[1]), details: details.join(' · ') };
  }

  function select(index, scroll = true) {
    if (!entries.length) {
      if (hints) hints.dataset.count = '00';
      return;
    }
    selection?.cancel();
    const previous = entries[active]?.option;
    previous?.setAttribute('aria-selected', 'false');
    active = (index + entries.length) % entries.length;
    const option = entries[active].option;
    option.setAttribute('aria-selected', 'true');
    if (hints) hints.dataset.count = [active + 1, entries.length].map(n => String(n).padStart(2, '0')).join(' / ');
    input.setAttribute('aria-activedescendant', option.id);
    if (scroll) {
      const list = results.getBoundingClientRect();
      const row = option.getBoundingClientRect();
      const scale = list.height / results.offsetHeight || 1;
      const instant = reduced() || !previous;
      if (!instant && previous !== option && window.KeyframeEffect && 'pseudoElement' in KeyframeEffect.prototype) {
        // Slide just the selection rail. Text and hit targets stay in place.
        const offset = (previous.getBoundingClientRect().top - row.top) / scale;
        if (Math.abs(offset) < list.height / scale) {
          selection = option.animate?.([{ translate: `0 ${offset}px` }, { translate: '0 0' }], {
            pseudoElement: '::before', duration: 150, easing: 'cubic-bezier(.22, 1, .36, 1)'
          });
        }
      }
      const delta = row.top < list.top + 10 ? row.top - list.top - 10 : Math.max(0, row.bottom - list.bottom + 10);
      if (delta || previous) {
        results.scrollTo({ top: results.scrollTop + delta / scale, behavior: instant ? 'instant' : 'smooth' });
      }
    }
  }

  function render(refresh = false) {
    if (composing || closing || !isOpen()) return;
    const terms = [...new Set(input.value.toLowerCase().split(/\s+/).filter(Boolean))];
    const previous = entries[active];
    const scrollTop = results.scrollTop;
    // Anchor the first visible row on a late network response, even if the
    // user scrolled the keyboard selection completely out of the viewport.
    const { top, height } = results.getBoundingClientRect();
    const scale = height / results.offsetHeight || 1;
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
        return `<div class="cmd-item" role="option" id="cmd-option-${index}" data-index="${index}" aria-selected="false">${glyph(item.command.hint, title)}<span>${item.label}${detail}</span><small>${item.hint}</small></div>`;
      }).join('');
      return `<div role="group" aria-labelledby="cmd-group-${group}"><div class="cmd-group-title" id="cmd-group-${group}">${escapeHTML(title)}</div>${options}</div>`;
    }).join('') || '<div class="cmd-empty" role="status">没有匹配的命令</div>';
    results.querySelectorAll('[role="option"]').forEach((option, i) => { entries[i].option = option; });
    const restored = previous ? entries.findIndex(item => item.key === previous.key) : -1;
    const target = anchor && entries.find(item => item.key === anchor.key);
    if (target && scrollTop > 0) {
      results.scrollTop += (target.option.getBoundingClientRect().top - results.getBoundingClientRect().top - offset) / scale;
    } else results.scrollTop = 0;
    select(Math.max(0, restored), !refresh || !target);
  }

  function open(initialQuery = '') {
    window.SodIntro?.skip?.();
    if (isOpen() && composing && !closing) return;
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
    }
    if (!isOpen() || closing) show();
    document.querySelectorAll('[data-cmd-open]').forEach(button => button.setAttribute('aria-expanded', 'true'));
    input.value = initialQuery;
    input.setAttribute('aria-expanded', 'true');
    input.focus({ preventScroll: true });
    render();
    loadData();
  }

  function finishClose() {
    closing = null;
    selection?.cancel();
    selection = null;
    const restore = returnFocus;
    returnFocus = null;
    window.SDMotion?.cancelWithin?.(dialog);
    if (isOpen()) dialog.close();
    if (isOpen()) return; // A focus handler reopened the dialog.
    clearMotion();
    dialog.classList.remove('is-closing');
    document.querySelectorAll('[data-cmd-open]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    if (restore?.isConnected && !restore.closest('[inert], [hidden]') && document.activeElement !== restore) {
      restore.focus({ preventScroll: true });
    }
  }

  function close(immediate = false) {
    if (!isOpen() && !returnFocus) return;
    composing = false;
    if (immediate || !isOpen() || reduced() || !window.SDMotion?.animateOut) return finishClose();
    if (closing) return;
    const finish = () => { if (closing === finish) finishClose(); };
    closing = finish;
    window.SDMotion?.cancelWithin?.(dialog);
    dialog.classList.add('is-closing');
    try {
      const exit = window.SDMotion?.animateOut?.(dialog, { y: -5, scale: .98, duration: 120 });
      Promise.resolve(exit).then(finish, finish);
    } catch { finish(); }
  }

  function toggle() { if (isOpen() && !closing) close(); else open(); }

  function execute(index) {
    const entry = entries[index];
    if (!entry || composing || closing || !isOpen()) return;
    close(true);
    entry.command.run();
  }

  input.setAttribute('aria-expanded', 'false');
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; render(); });
  input.addEventListener('input', event => { if (!event.isComposing) render(); });
  input.addEventListener('keydown', event => {
    if (closing || composing || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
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
  document.getElementById('cmd-close')?.addEventListener('click', () => close());
  // A queued native close event may arrive after the next open().
  dialog.addEventListener('close', () => { if (!isOpen()) close(true); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); if (!composing) close(); });
  window.addEventListener('popstate', () => close(true), true);
  window.addEventListener('pagehide', () => close(true));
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
