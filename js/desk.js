(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const shell = byId('desk-shell');
  const stage = byId('desk-stage');
  if (!shell || !stage) return;
  const windows = new Map();
  const minW = 360, minH = 260;
  const dock = byId('dock-apps');
  const widgets = shell.querySelector('.desk-widgets');
  const compact = matchMedia('(max-width: 900px)');
  const hoverFine = matchMedia('(hover: hover) and (pointer: fine)');
  const autoHideDrawers = () => !compact.matches && hoverFine.matches;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const apps = {
    aplomb: { code: 'APL', label: '窗口居中', title: 'Aplomb', logo: './aplomb-logo.png', w: 760, h: 690, mount: mountAplomb },
    terminal: { code: 'TERM', label: '极客终端', title: 'Criterion & SKILL Terminal', w: 920, h: 600, mount: mountTerminal },
    reader: { code: 'DOC', label: '档案阅读', title: 'Archive Reader', w: 920, h: 640, mount: mountReader },
    systems: { code: 'SYS', label: '系统矩阵', title: 'Systems Matrix', w: 880, h: 600, mount: mountSystems },
    studio: { code: 'AV', label: '声学与外观', title: 'Interface Drift', w: 760, h: 620, mount: body => { if (studio) body.append(studio); } }
  };
  const pad = n => String(n).padStart(2, '0');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const validId = id => typeof id === 'string' && /^[a-z0-9_-]+$/i.test(id);
  const clone = name => byId(`${name}-template`)?.content?.firstElementChild?.cloneNode(true);
  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  const glyphPaths = {
    center: 'M1.5 5V1.5H5M11 1.5h3.5V5M14.5 11v3.5H11M5 14.5H1.5V11M4.5 5.5h7v5h-7Z',
    minimize: 'M3 9.5h10',
    maximize: 'M3 3h10v10H3Z',
    restore: 'M5.5 5.5v-3h8v8h-3M2.5 5.5h8v8h-8Z',
    close: 'M3.5 3.5l9 9m-9 0 9-9',
    command: 'M6 6H4a2 2 0 1 1 2-2v8a2 2 0 1 1-2-2h8a2 2 0 1 1-2 2V4a2 2 0 1 1 2 2H6Z',
    previous: 'M3 3v10m9-10-7 5 7 5Z',
    next: 'M13 3v10M4 3l7 5-7 5Z',
    play: 'M4.5 2.5 12.5 8l-8 5.5Z',
    pause: 'M5 3v10m6-10v10',
    single: 'm17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3M11 10h1v4',
    list: 'm17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
    shuffle: 'm18 14 4 4-4 4m0-16 4 4-4 4M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22M2 6h1.972a4 4 0 0 1 3.6 2.2M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45'
  };
  const lucide24 = new Set(['single', 'list', 'shuffle']);
  function chromeIcon(kind) {
    const svg = clone('control');
    const path = svg.querySelector('path');
    path.setAttribute('d', glyphPaths[kind]);
    if (lucide24.has(kind)) {
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
    }
    if (kind === 'play') path.setAttribute('fill', 'currentColor');
    return svg;
  }
  function cancelMotion(node) {
    if (node) window.SDMotion?.cancelWithin(node);
  }
  function playMotion(key, target, start, settle) {
    if (window.SDMotion) return window.SDMotion.play(key, target, start, settle);
    settle();
    return () => {};
  }
  const motionAdapter = instance => ({ stop: () => instance.pause(), finished: instance.then(() => undefined) });
  function springGlyph(icon) {
    const image = icon?.querySelector('.desk-icon-glyph > img, .tarv-tile-icon > img, .tarv-tile-icon > svg');
    if (!image) return;
    playMotion('icon-release', image, anime => motionAdapter(anime.animate(image, {
      scale: [.97, 1], ease: anime.spring({ mass: 1, stiffness: 285, damping: 25 })
    })), () => { image.style.transform = ''; });
  }
  function launcherEntrance() {
    const glyphs = [...grid.querySelectorAll('.tarv-tile-icon')];
    playMotion('launcher-in', grid, anime => {
      // Prime the first paint before Anime's first animation frame.
      for (const glyph of glyphs) glyph.style.opacity = '0';
      return motionAdapter(anime.createTimeline().add(glyphs, {
        opacity: [0, 1], translateY: [4, 0], duration: 120, delay: anime.stagger(24), ease: 'outQuad'
      }));
    }, () => glyphs.forEach(glyph => {
      glyph.style.opacity = '1';
      glyph.style.transform = '';
    }));
  }
  function deskChange(action, win) {
    if (win) document.dispatchEvent(new CustomEvent('sod:deskchange', {
      bubbles: true, detail: { action, app: win.app, windowId: win.id }
    }));
  }
  const arrivals = new Map();
  function dockArrival(app) {
    const item = dock?.querySelector('[data-app="' + app + '"]');
    if (!item || document.hidden) return;
    bottomDrawer.revealFor(1000);
    if (reducedMotion.matches) return;
    const prior = arrivals.get(item);
    if (prior) { clearTimeout(prior.timer); prior.cue.remove(); }
    const cue = element('span', 'dock-arrival');
    cue.inert = true;
    cue.setAttribute('aria-hidden', 'true');
    item.append(cue);
    const timer = setTimeout(() => { cue.remove(); arrivals.delete(item); }, 240);
    arrivals.set(item, { cue, timer });
  }
  function logo(src, className, size = 24) {
    const image = element('img', className);
    image.alt = '';
    image.draggable = false;
    image.width = image.height = size;
    image.src = src;
    return image;
  }
  function appLogoSrc(key) {
    if (!Object.hasOwn(apps, key)) return;
    if (apps[key].logo) return apps[key].logo;
    const { theme, darkVariant } = document.documentElement.dataset;
    const suffix = theme !== 'dark' ? '' : darkVariant === 'mono' ? '-mono' : '-volt';
    return `./assets/visuals/icons/app-${key}${suffix}.svg`;
  }
  function appGlyph(key, container, imageClass, size) {
    const src = appLogoSrc(key);
    if (src) {
      const image = logo(src, imageClass, size);
      image.dataset.appLogo = key;
      container.classList.add('has-logo');
      container.replaceChildren(image);
    } else setText(container, apps[key].code);
    return container;
  }
  function syncAppIcons() {
    for (const image of shell.querySelectorAll('img[data-app-logo]')) {
      const key = image.dataset.appLogo;
      if (!Object.hasOwn(apps, key)) continue;
      const src = appLogoSrc(key);
      if (src && image.getAttribute('src') !== src) image.src = src;
    }
  }
  function button(className, text, action) {
    const node = element('button', className, text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function pressed(node, active) {
    node.classList.toggle('is-active', active);
    node.setAttribute('aria-pressed', String(active));
  }
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Private browsing can disable storage. */ }
  }

  // Keep capture on the original node through reflows. Only pointerup commits a drop.
  let cancelDrag;
  function bindDrag(target, begin, move, end) {
    if (!target) return;
    let start;
    target.style.touchAction = 'none';
    function finish(event) {
      if (!start || (event && event.pointerId !== start.id)) return;
      const last = start;
      start = cancelDrag = null;
      if (target.hasPointerCapture?.(last.id)) target.releasePointerCapture(last.id);
      end?.(last, event?.type === 'pointerup');
    }
    target.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.isPrimary === false || cancelDrag) return;
      const data = begin(event);
      if (!data) return;
      start = { ...data, id: event.pointerId, clientX: event.clientX, clientY: event.clientY };
      cancelDrag = finish;
      leaveDrawers();
      resetDock();
      cancelMotion(target);
      try { target.setPointerCapture?.(start.id); } catch { /* The pointer may already be up. */ }
    });
    target.addEventListener('pointermove', event => {
      if (start && event.pointerId === start.id) move(start, event.clientX - start.clientX, event.clientY - start.clientY, event);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) target.addEventListener(type, finish);
  }
  window.addEventListener('blur', () => cancelDrag?.());

  // Each catalog can become available independently of the others or the first paint.
  let posts = [
    ['ai-agent-skills-library', 'SKILL 技能库实践'], ['project-criterion-engine', 'Project Criterion'],
    ['aplomb-window-centering', 'Aplomb：把 Windows 窗口真正摆到正中'], ['tar-v-design', 'Tar V 架构与设计'],
    ['windhawk-mods', '深入 WindHawk'], ['glassmorphism-web', '从毛玻璃拟物到 Bento Grid 现代化主页']
  ].map(([id, title]) => ({ id, title }));
  let projects = [
    ['aplomb', 'Aplomb', 2, 'desktop'], ['tar-v', 'Tar V', 3, 'interface'], ['windhawk', 'WindHawk Modules', 4, 'kernel'],
    ['publishing-node', 'Publishing Node', 5, 'cloud'], ['project-criterion', 'Project Criterion', 1, 'agent'], ['skill-library', 'SKILL', 0, 'agent']
  ].map(([id, name, index, layer], i) => ({ id, name, layer, code: 'SYS-' + pad(i + 1), postId: posts[index].id, summary: posts[index].title }));
  let skills = [
    { id: 'align-first', name: 'align-first', domain: 'thinking-planning', domainLabel: '思维与规划', summary: '开始前对齐目标、范围与验收条件。' }
  ];
  let domains = [];
  let skillsReady = false;
  async function loadIndex(file, accept) {
    try {
      const response = await fetch(`./data/${file}.json`);
      if (!response.ok) return;
      accept(await response.json());
    } catch { /* Keep the built-in index when a file is unavailable. */ }
  }
  const postsLoaded = loadIndex('posts-index', data => {
    const records = data.filter(post => validId(post?.id));
    if (records.length) posts = records;
    setText(byId('desk-post-count'), pad(posts.length));
  });
  const projectsLoaded = loadIndex('projects', data => {
    const records = data.projects.filter(project => validId(project?.id) && project.name);
    if (records.length) projects = records;
    setText(byId('desk-system-count'), pad(projects.length));
  });
  const skillsLoaded = loadIndex('skills', data => {
    const records = data.skills.filter(skill => validId(skill?.id) && validId(skill.domain));
    if (!records.length) return;
    skills = records;
    domains = Array.isArray(data.domains) ? data.domains.filter(domain => validId(domain?.id)) : [];
    skillsReady = true;
    setText(byId('desk-skill-count'), pad(skills.length));
  });

  // Normal geometry survives maximization and compact mode; only the rendered frame changes.
  let activeId = null;
  let topZ = 0;
  let readerNumber = 0;
  let arrangement = null;
  const visible = () => [...windows.values()].filter(win => !win.minimized).sort((a, b) => b.z - a.z);
  // Compact already excludes the Dock from the stage. Only a pinned desktop Dock needs clearance.
  const dockClearance = parseFloat(getComputedStyle(shell).getPropertyValue('--dock-clearance'));
  const fullStageArea = () => ({ w: stage.clientWidth, h: stage.clientHeight });
  const hintClearance = 52;
  const pinnedDesktopDock = () => !compact.matches && !hoverFine.matches;
  const workArea = () => ({
    w: stage.clientWidth, h: pinnedDesktopDock() ? Math.max(0, stage.clientHeight - dockClearance) : stage.clientHeight
  });
  const frameOf = win => compact.matches || win.maximized
    ? { x: 0, y: 0, w: stage.clientWidth, h: stage.clientHeight } : win;
  const layoutKey = 'sod-desk-layout-v1';
  const windowLimit = 8;
  let appFrames = Object.create(null);
  let layoutTimer;
  let restoring = false;
  const validFrame = frame => frame && [frame.x, frame.y, frame.w, frame.h].every(Number.isFinite) &&
    frame.w > 0 && frame.h > 0;
  function rememberFrame(win) {
    if (compact.matches || win.maximized || win.needsFrame || !validFrame(win)) return;
    const { x, y, w, h } = win;
    appFrames[win.app] = { x, y, w, h };
  }
  function saveLayout() {
    clearTimeout(layoutTimer);
    // Compact frames are presentation only. Keep the last desktop session intact.
    if (restoring || compact.matches || !stage.clientWidth || !stage.clientHeight) return;
    const frames = Array.from(windows.values(), ({ id, app, x, y, w, h, minimized, maximized, z, postId = null }) =>
      ({ id, app, x, y, w, h, minimized, maximized, z, postId }));
    save(layoutKey, JSON.stringify({ v: 1, activeId, windows: frames, appFrames }));
  }
  function scheduleLayout() {
    clearTimeout(layoutTimer);
    layoutTimer = setTimeout(saveLayout, 150);
  }
  function loadLayout() {
    let data;
    try { data = JSON.parse(read(layoutKey)); } catch { return null; }
    if (data?.v !== 1 || !Array.isArray(data.windows)) return null;
    for (const app of Object.keys(apps)) {
      const frame = data.appFrames?.[app];
      if (validFrame(frame)) {
        const { x, y, w, h } = frame;
        appFrames[app] = { x, y, w, h };
      }
    }
    const frames = new Map();
    for (const row of data.windows.slice(0, windowLimit)) {
      if (!validFrame(row) || typeof row.app !== 'string' || !Object.hasOwn(apps, row.app)) continue;
      const { id, app, x, y, w, h, minimized, maximized, z, postId } = row;
      if (app === 'reader' ? typeof id !== 'string' || !/^reader-[1-9]\d{0,8}$/.test(id) : id !== app) continue;
      const frame = { id, app, x, y, w, h, minimized: minimized === true, maximized: maximized === true,
        z: Number.isSafeInteger(z) && z >= 0 && z <= 1000000000 ? z : 0,
        postId: app === 'reader' && validId(postId) ? postId : null };
      if (!frames.has(id) || frames.get(id).z < frame.z) frames.set(id, frame);
    }
    const list = [...frames.values()].sort((a, b) => a.z - b.z);
    const active = frames.get(data.activeId);
    const fallback = list.findLast(row => !row.minimized);
    return { activeId: active && !active.minimized ? active.id : fallback?.id ?? null, windows: list };
  }
  function restoreLayout() {
    const layout = loadLayout();
    if (!layout) return openApp('terminal');
    restoring = true;
    for (const row of layout.windows) createWindow(row.app, { postId: row.postId }, row);
    activeId = layout.activeId;
    restoring = false;
    focusWindow(activeId);
    for (const win of windows.values()) deskChange('open', win);
  }
  window.addEventListener('pagehide', saveLayout);
  window.addEventListener('beforeunload', saveLayout);
  // Full-stage presentation does not change the saved MRU ordering.
  const layerOf = win => win.maximized && win.id === activeId ? 130 : win.z;
  // Commit the final layout immediately and animate only its inverse transform.
  // Each command can replace the current motion at its visible pose.
  const closingWindows = new Map();
  const springCurves = new Map();
  function springCurve(duration) {
    if (!window.anime?.spring || !CSS.supports('animation-timing-function', 'linear(0, 1)')) return 'cubic-bezier(.2,.8,.2,1)';
    if (!springCurves.has(duration)) {
      const { ease } = window.anime.spring({ duration, bounce: duration === 240 ? .12 : .10 });
      const samples = Array.from({ length: 41 }, (_, i) => ease(i / 40).toFixed(5));
      springCurves.set(duration, 'linear(' + samples.join(',') + ')');
    }
    return springCurves.get(duration);
  }
  function visualFrame(win) {
    if (!win.flight) return win.bounds;
    // Read the interpolated pose only on interruption, never while gliding.
    const style = getComputedStyle(win.el);
    if (style.transform === 'none') return win.bounds;
    const matrix = new DOMMatrixReadOnly(style.transform);
    const { x, y, w, h } = win.bounds;
    return { x: x + matrix.e, y: y + matrix.f, w: w * matrix.a, h: h * matrix.d, opacity: +style.opacity };
  }
  function stopFlight(win) {
    win.flight?.cancel();
    win.flight = null;
    if (win.minimized) win.el.hidden = true;
    if (closingWindows.get(win.id) !== win) return;
    closingWindows.delete(win.id);
    if (win.app === 'studio' && studio) byId('studio-host')?.append(studio);
    win.el.remove();
  }
  function fly(win, from, to = win.bounds, duration = 240) {
    const { x, y, w, h } = win.bounds;
    win.flight?.cancel();
    if (compact.matches || reducedMotion.matches || document.hidden || !win.el.animate || !w || !h ||
        (from.x === to.x && from.y === to.y && from.w === to.w && from.h === to.h && from.opacity === to.opacity)) {
      return stopFlight(win);
    }
    const pose = frame => ({
      transform: `translate3d(${frame.x - x}px, ${frame.y - y}px, 0) scale(${frame.w / w}, ${frame.h / h})`,
      opacity: frame.opacity ?? 1
    });
    const flight = win.flight = win.el.animate([pose(from), pose(to)], {
      duration, fill: 'both', easing: duration === 120 ? 'cubic-bezier(.4,0,.6,1)' : springCurve(duration)
    });
    flight.onfinish = () => { if (win.flight === flight) stopFlight(win); };
  }
  function insetFrame({ x, y, w, h }) {
    return { x: x + w * .01, y: y + h * .01 + 8, w: w * .98, h: h * .98, opacity: 0 };
  }
  function dockTarget(win) {
    const item = dock?.querySelector('[data-app="' + win.app + '"]');
    if (!item || compact.matches || document.hidden || reducedMotion.matches) return insetFrame(win.bounds);
    // Resolve the dock's open position independently of its current drawer translation.
    const rect = item.getBoundingClientRect();
    const origin = stage.getBoundingClientRect();
    const lift = dockSurface.getBoundingClientRect().top - dockSurface.offsetTop;
    const scale = Math.min(rect.width / win.bounds.w, rect.height / win.bounds.h);
    const w = win.bounds.w * scale, h = win.bounds.h * scale;
    return { x: rect.left - origin.left + (rect.width - w) / 2,
      y: rect.top - origin.top - lift + (rect.height - h) / 2, w, h, opacity: 0 };
  }
  function setMinimized(win, minimize, close = false) {
    const from = win.minimized && !win.flight ? dockTarget(win) : visualFrame(win);
    win.minimized = minimize;
    if (minimize) {
      stopCentering(win);
      cancelMotion(win.el);
      if (close) closingWindows.set(win.id, win);
      if (win.el.hidden) return stopFlight(win);
      fly(win, from, close ? insetFrame(win.bounds) : dockTarget(win), close ? 120 : 180);
    } else fly(win, from, win.bounds, 200);
  }
  function finishFlights() {
    for (const win of windows.values()) if (win.flight) stopFlight(win);
    for (const win of closingWindows.values()) stopFlight(win);
  }
  document.addEventListener('sod:motionchange', event => { if (event.detail.reduced) finishFlights(); });
  function paint(win) {
    stopCentering(win);
    const { x, y, w, h } = frameOf(win);
    const prior = win.bounds;
    if (win.flight && (prior.x !== x || prior.y !== y || prior.w !== w || prior.h !== h)) stopFlight(win);
    win.bounds = { x, y, w, h };
    win.el.style.zIndex = layerOf(win);
    win.el.style.left = `${x}px`;
    win.el.style.top = `${y}px`;
    win.el.style.width = `${w}px`;
    win.el.style.height = `${h}px`;
    const dockOverlapped = pinnedDesktopDock() && y + h > stage.clientHeight - dockClearance - 8;
    win.el.classList.toggle('is-dock-overlapped', dockOverlapped);
  }
  function constrain(win, { w, h } = fullStageArea()) {
    win.w = clamp(win.w, minW, w);
    win.h = clamp(win.h, minH, h);
    win.x = clamp(win.x, 0, w - win.w);
    win.y = clamp(win.y, 0, h - win.h);
  }
  function safeCanvasRect() {
    const { w, h } = workArea();
    // Leave equal gutters when compact landscape hides both shortcuts and widgets.
    const columns = icons?.offsetWidth ? Math.ceil(iconKeys.length / iconGridBounds().rows) : 0;
    const leftPad = Math.min(24 + columns * ICON_CELL_W, w - minW - 24);
    const rightPad = widgets?.offsetWidth ? widgets.offsetWidth + 18 : 24;
    const usableW = Math.max(minW, w - leftPad - rightPad);
    return { w, h, leftPad, rightPad, usableW };
  }
  function cascadeFrame(win, minX, maxX, minY, maxY) {
    const others = visible().filter(other => other !== win).map(frameOf);
    for (let step = 0; step < others.length; step++) {
      if (!others.some(other => Math.abs(other.x - win.x) <= 18 && Math.abs(other.y - win.y) <= 18)) break;
      const x = clamp(win.x + 24, minX, maxX), y = clamp(win.y + 24, minY, maxY);
      if (x === win.x && y === win.y) break;
      Object.assign(win, { x, y });
    }
  }
  function initialFrame(win, cascade = true) {
    const { w, h, leftPad, rightPad, usableW } = safeCanvasRect();
    win.needsFrame = compact.matches || !w || !h;
    if (win.needsFrame) return;
    const maxSafeW = Math.max(minW, usableW - 16);
    const defaults = apps[win.app];
    win.w = win.app === 'terminal'
      ? clamp(Math.round(usableW * .88), Math.min(720, maxSafeW), Math.min(1060, maxSafeW))
      : Math.min(defaults.w, maxSafeW);
    const preferredH = win.app === 'terminal' ? clamp(Math.round(h * .72), 460, 560) : defaults.h;
    // Keep newly placed windows clear of the resting hint without limiting manual placement.
    const marginY = autoHideDrawers() ? hintClearance : 16;
    const maxHeight = h - (autoHideDrawers() ? 2 * hintClearance : 48);
    win.h = Math.min(preferredH, Math.max(minH, maxHeight));
    const maxSafeX = Math.max(leftPad, w - rightPad - win.w);
    const minSafeY = Math.min(marginY, Math.max(0, (h - win.h) / 2));
    const maxSafeY = Math.max(minSafeY, h - win.h - minSafeY);
    Object.assign(win, {
      x: clamp(Math.round(leftPad + (usableW - win.w) / 2), leftPad, maxSafeX),
      y: clamp(Math.round((h - win.h) / 2), minSafeY, maxSafeY),
      autoPlaced: true
    });
    if (cascade) cascadeFrame(win, leftPad, maxSafeX, minSafeY, maxSafeY);
    constrain(win);
  }
  function syncWindows() {
    const active = windows.get(activeId);
    for (const win of windows.values()) {
      win.el.classList.toggle('is-focused', win === active);
      win.el.style.zIndex = layerOf(win);
      win.el.classList.toggle('is-minimized', win.minimized);
      const hide = win.minimized || (compact.matches && win !== active);
      if (hide && !win.el.inert) {
        stopCentering(win);
        cancelMotion(win.el);
      }
      win.el.hidden = hide && !(win.minimized && win.flight);
      win.el.querySelector('.win-min')?.setAttribute('aria-pressed', String(win.minimized));
      win.el.inert = hide;
    }
    for (const item of dock?.querySelectorAll('.dock-item') || []) {
      const app = item.dataset.app;
      const running = [...windows.values()].filter(win => win.app === app);
      const wrap = item.parentElement;
      wrap.classList.toggle('is-running', !!running.length);
      if (!running.length) hideDockPreview(wrap);
      setText(wrap.querySelector('.dock-preview-title'), latest(app)?.title || '');
      item.classList.toggle('is-running', !!running.length);
      item.classList.toggle('is-minimized', !!running.length && running.every(win => win.minimized));
      item.classList.toggle('is-open', !!running.length);
      item.classList.toggle('is-focused', app === active?.app);
      item.setAttribute('aria-pressed', String(app === active?.app));
      item.dataset.count = running.length;
      setText(wrap.querySelector('.dock-preview-state'), item.classList.contains('is-focused') ? 'CURRENT'
        : item.classList.contains('is-minimized') ? 'MINIMIZED' : 'RUNNING');
    }
    setText(byId('desk-active-app'), active ? active.app.toUpperCase() : 'DESKTOP');
    updateAplomb();
  }
  function focusWindow(id, keyboard = true, fallbackApp) {
    // Rebase long-running or restored sessions without changing their stacking order.
    if (topZ >= 120) {
      topZ = 0;
      for (const item of [...windows.values()].sort((a, b) => a.z - b.z)) {
        item.el.style.zIndex = item.z = ++topZ;
      }
    }
    const win = windows.get(id);
    const changed = activeId !== (win?.id ?? null);
    const restored = !!win?.minimized;
    if (win && (changed || restored)) {
      if (restored) setMinimized(win, false);
      win.el.style.zIndex = win.z = ++topZ;
    }
    activeId = win?.id ?? null;
    // Expose the destination and move focus before the outgoing window is hidden.
    if (keyboard && win) {
      win.el.hidden = false;
      win.el.inert = false;
      win.el.classList.remove('is-minimized');
      win.el.classList.add('is-focused');
      const input = win.el.querySelector('.term-input');
      (input && !compact.matches ? input : win.el).focus({ preventScroll: true });
    } else if (keyboard && !win) {
      // Transferring focus to a hidden Dock would pin it open after the last window leaves.
      const fallback = autoHideDrawers() ? stage
        : dock?.querySelector('[data-app="' + fallbackApp + '"]') || byId('tarv-launcher-toggle');
      fallback?.focus({ preventScroll: true });
    }
    saveLayout();
    syncWindows();
    if (restored) deskChange('restore', win);
    if (changed || restored) deskChange('focus', win);
    return win;
  }
  function toggleDesktop() {
    if (!windows.size) return;
    cancelDrag?.();
    const list = [...windows.values()];
    const minimize = visible().length > 0;
    const origin = windows.get(activeId)?.app;
    const changed = list.filter(win => win.minimized !== minimize);
    for (const win of changed) setMinimized(win, minimize);
    focusWindow(visible()[0]?.id, true, origin);
    for (const win of changed) deskChange(minimize ? 'minimize' : 'restore', win);
    if (minimize) dockArrival(origin);
  }
  function dismiss(win, close) {
    if (!win) return;
    cancelDrag?.();
    const preview = dock?.querySelector('[data-app="' + win.app + '"]')?.parentElement.querySelector('.dock-preview');
    const transfer = activeId === win.id || win.el.contains(document.activeElement) || preview?.contains(document.activeElement);
    if (arrangement?.includes(win.id)) arrangement = null;
    if (close) {
      rememberFrame(win);
      win.dispose?.();
      windows.delete(win.id);
    }
    setMinimized(win, true, close);
    if (transfer) focusWindow(visible()[0]?.id, true, win.app);
    else { syncWindows(); saveLayout(); }
    if (close) {
      win.el.inert = true;
      win.el.classList.remove('is-focused');
    }
    deskChange(close ? 'close' : 'minimize', win);
    if (!close) dockArrival(win.app);
  }
  function setMaximized(win, value) {
    if (win.maximized === value) return paint(win);
    if (value) rememberFrame(win);
    win.maximized = value;
    win.el.classList.toggle('is-maximized', value);
    const toggle = win.el.querySelector('.win-max');
    if (toggle) {
      toggle.title = value ? '还原' : '最大化';
      toggle.setAttribute('aria-label', toggle.title);
      toggle.setAttribute('aria-pressed', String(value));
      toggle.replaceChildren(chromeIcon(value ? 'restore' : 'maximize'));
    }
    paint(win);
  }
  function toggleMaximized(win) {
    if (compact.matches) return;
    arrangement = null;
    const restore = win.maximized;
    const from = visualFrame(win);
    setMaximized(win, !restore);
    fly(win, from);
    saveLayout();
    updateAplomb();
    deskChange(restore ? 'restore' : 'snap', win);
  }
  const snapLabels = { left: 'SNAP LEFT · 50%', right: 'SNAP RIGHT · 50%', max: 'MAXIMIZE · 100%' };
  function previewSnap(zone) {
    const preview = byId('snap-preview');
    if (!preview) return;
    if (preview.dataset.snap === zone || (!zone && !preview.dataset.snap)) return;
    preview.classList.toggle('is-visible', !!zone);
    if (zone) {
      preview.hidden = false;
      preview.dataset.snap = zone;
      setText(byId('snap-preview-label'), snapLabels[zone]);
    } else delete preview.dataset.snap;
  }
  function snapWindow(win, zone, from) {
    if (zone === 'max') setMaximized(win, true);
    else {
      const area = fullStageArea();
      const { w, h } = area;
      const half = Math.floor((w - 36) / 2);
      Object.assign(win, { x: zone === 'left' ? 12 : half + 24, y: 12, w: half, h: Math.max(minH, h - 24) });
      constrain(win, area);
      rememberFrame(win);
      setMaximized(win, false);
    }
    fly(win, from);
    updateAplomb();
    saveLayout();
    deskChange('snap', win);
  }
  // Cache both coordinate systems at pickup. The minimap tracks the same
  // displacement, while labels and persistent geometry are committed on drop.
  function dragBounds(win) {
    const { w, h } = workArea();
    const controller = windows.get('aplomb');
    const block = controller && !controller.el.hidden && controller.el.querySelector('.minimap-win[data-target="' + win.id + '"]');
    const map = block && block.parentElement.getBoundingClientRect();
    return { w, h, x: win.x, y: win.y, block, base: win.bounds,
      mapX: map && map.width / w, mapY: map && map.height / h };
  }
  function translateDrag(win, start, x, y) {
    start.left = clamp(x, 0, Math.max(0, start.w - win.w));
    start.top = clamp(y, 0, Math.max(0, start.h - win.h));
    win.el.style.transform = `translate3d(${start.left - win.x}px, ${start.top - win.y}px, 0)`;
    if (start.block) {
      const dx = (start.left - start.base.x) * start.mapX;
      const dy = (start.top - start.base.y) * start.mapY;
      start.block.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
  }
  function finishMove(win, start, commit) {
    win.el.classList.remove('is-dragging');
    if (start.left == null) return;
    win.el.style.transform = '';
    if (start.block) start.block.style.transform = '';
    if (!commit) {
      if (start.restored) setMaximized(win, true);
      return;
    }
    arrangement = null;
    win.autoPlaced = false;
    win.x = start.left;
    win.y = start.top;
    if (start.zone && !compact.matches) {
      snapWindow(win, start.zone, { ...win.bounds, x: win.x, y: win.y });
      return;
    }
    rememberFrame(win);
    paint(win);
    updateAplomb();
    saveLayout();
    if (start.restored) deskChange('restore', win);
  }
  function bindWindow(win) {
    const { el, id } = win;
    const titlebar = el.querySelector('.win-titlebar, [data-win-drag]');
    el.addEventListener('focusin', () => { if (activeId !== id) focusWindow(id, false); });
    el.addEventListener('pointerdown', event => {
      stopCentering(win);
      if (activeId !== id && !event.target.closest('.minimap-win')) focusWindow(id, false);
    }, true);
    titlebar?.querySelector('.win-controls')?.addEventListener('click', event => {
      switch (event.target.closest('[data-win-action]')?.dataset.winAction) {
        case 'center': centerWindow(win); break;
        case 'maximize': toggleMaximized(win); break;
        case 'minimize': dismiss(win, false); break;
        case 'close': dismiss(win, true); break;
      }
    });
    titlebar?.addEventListener('dblclick', event => {
      if (!event.target.closest('.win-controls')) toggleMaximized(win);
    });
    bindDrag(titlebar, event => {
      if (compact.matches || event.target.closest('.win-controls')) return;
      event.preventDefault();
      const rect = titlebar.getBoundingClientRect();
      const bounds = dragBounds(win);
      const origin = stage.getBoundingClientRect();
      el.classList.add('is-dragging');
      return { ...bounds, origin, inFlight: !!win.flight,
        grabX: (event.clientX - rect.left) / (rect.width || 1), grabY: event.clientY - rect.top };
    }, (start, dx, dy, event) => {
      if (compact.matches) return;
      const relX = event.clientX - start.origin.left;
      const relY = event.clientY - start.origin.top;
      if (start.left == null && (win.maximized || start.inFlight)) {
        if (win.maximized && Math.hypot(dx, dy) <= 8) return;
        // Restore with the same fractional grip, even during a spring reversal.
        start.x = relX - win.w * start.grabX - dx;
        start.y = relY - start.grabY - dy;
        stopFlight(win);
        if (win.maximized) {
          setMaximized(win, false);
          start.restored = true;
        }
      }
      translateDrag(win, start, start.x + dx, start.y + dy);
      start.zone = relX <= 18 ? 'left' : relX >= start.w - 18 ? 'right' : relY <= 14 ? 'max' : null;
      previewSnap(start.zone);
    }, (start, commit) => {
      previewSnap(null);
      finishMove(win, start, commit);
    });
    for (const edge of el.querySelectorAll('.win-resize-edge[data-win-resize]')) {
      const dir = edge.dataset.winResize;
      bindDrag(edge, event => {
        if (compact.matches || win.maximized) return;
        event.preventDefault();
        stopFlight(win);
        el.classList.add('is-resizing');
        return { left: win.x, top: win.y, right: win.x + win.w, bottom: win.y + win.h };
      }, (start, dx, dy) => {
        if (compact.matches || win.maximized) return;
        arrangement = null;
        win.autoPlaced = false;
        const { w, h } = workArea();
        let { left, top, right, bottom } = start;
        if (dir.includes('w')) left = clamp(left + dx, 0, right - minW);
        if (dir.includes('n')) top = clamp(top + dy, 0, bottom - minH);
        if (dir.includes('e')) right = clamp(right + dx, left + minW, w);
        if (dir.includes('s')) bottom = clamp(bottom + dy, top + minH, h);
        Object.assign(win, { x: left, y: top, w: right - left, h: bottom - top });
        constrain(win);
        rememberFrame(win);
        scheduleLayout();
        paint(win);
        updateAplomb();
      }, () => {
        el.classList.remove('is-resizing');
        saveLayout();
      });
    }
  }
  function latest(app) {
    return [...windows.values()].filter(win => win.app === app)
      .sort((a, b) => Number(a.minimized) - Number(b.minimized) || b.z - a.z)[0];
  }
  function openApp(app, options = {}) {
    if (!validId(app)) return null;
    if (app === 'tar-v') {
      showLauncher(panel?.hidden);
      return panel?.hidden === false;
    }
    if (app === 'archive') app = 'reader';
    if (app === 'audio') app = 'studio';
    if (!Object.hasOwn(apps, app)) return null;
    if (typeof options === 'string') options = { postId: options };
    showLauncher(false);
    const existing = latest(app);
    if (existing && !(app === 'reader' && options?.newWindow)) {
      focusWindow(existing.id);
      if (app === 'reader' && validId(options?.postId)) existing.readPost?.(options.postId);
      if (app === 'terminal' && options?.command) existing.exec?.(options.command);
      return existing;
    }
    if (windows.size >= windowLimit) return null;
    return createWindow(app, options);
  }
  function createWindow(app, options, saved) {
    const { code, title, w, h, mount } = apps[app];
    const id = saved?.id ?? (app === 'reader' ? `reader-${++readerNumber}` : app);
    const prior = closingWindows.get(id);
    const from = prior && visualFrame(prior);
    if (prior) stopFlight(prior);
    const el = clone('window');
    const body = el?.querySelector('.win-body');
    const host = byId('desk-windows');
    if (!body || !host) return null;
    const win = { id, app, code, title, el, w, h, x: 0, y: 0, z: 0, minimized: false, maximized: false };
    for (const control of el.querySelectorAll('[data-win-action]')) {
      control.replaceChildren(chromeIcon(control.dataset.winAction));
    }
    if (app === 'reader') {
      const number = Number(id.slice(7));
      readerNumber = Math.max(readerNumber, number);
      win.title += ' · ' + pad(number);
    }
    if (saved) {
      const { x, y, w, h, minimized } = saved;
      Object.assign(win, { x, y, w, h, minimized });
      el.style.zIndex = win.z = saved.z;
      topZ = Math.max(topZ, saved.z);
      if (!compact.matches) constrain(win);
      setMaximized(win, saved.maximized);
    } else if (validFrame(appFrames[app])) {
      Object.assign(win, appFrames[app], { autoPlaced: false });
      if (!compact.matches) {
        constrain(win);
        const { w, h } = workArea();
        cascadeFrame(win, 0, w - win.w, 0, h - win.h);
      }
    } else initialFrame(win);
    el.dataset.app = app;
    el.dataset.winId = el.id = id;
    el.setAttribute('aria-label', win.title);
    const badge = el.querySelector('.win-code');
    if (badge) appGlyph(app, badge, 'win-app-logo', 16);
    setText(el.querySelector('.win-title'), win.title);
    windows.set(id, win);
    paint(win);
    bindWindow(win);
    host.append(el);
    mount(body, win, options?.postId);
    if (app === 'studio') window.SDMotion?.bindSpotlights?.(body);
    if (app === 'terminal') win.exec?.(options?.command || 'criterion check');
    if (saved) return win;
    focusWindow(id);
    fly(win, from || insetFrame(win.bounds), win.bounds, 200);
    deskChange('open', win);
    return win;
  }

  // Aplomb operates on the same frames as pointer dragging, never on a mock list.
  function stopCentering(win) {
    if (!win.el.classList.contains('is-centering')) return;
    clearTimeout(win.pulse);
    win.el.classList.remove('is-centering');
    byId('dwm-guides')?.classList.remove('is-visible');
  }
  function settleCenters() {
    for (const win of windows.values()) stopCentering(win);
  }
  reducedMotion.addEventListener('change', settleCenters);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settleCenters(); });
  function centerWindow(win) {
    if (!win) return;
    cancelDrag?.();
    arrangement = null;
    focusWindow(win.id);
    const from = visualFrame(win);
    const restored = win.maximized;
    settleCenters();
    setMaximized(win, false);
    const { w, h } = workArea();
    if (!compact.matches) {
      win.autoPlaced = false;
      win.x = (w - win.w) / 2;
      win.y = (h - win.h) / 2;
      rememberFrame(win);
      paint(win);
      fly(win, from);
    }
    saveLayout();
    byId('dwm-guides')?.classList.add('is-visible');
    win.el.classList.add('is-centering');
    win.pulse = setTimeout(() => stopCentering(win), 1100);
    updateAplomb();
    if (restored) deskChange('restore', win);
  }
  const centerActive = () => centerWindow(windows.get(activeId));
  function arrange(list, notify = true) {
    if (!list.length || compact.matches || list.some(win => !win)) return;
    cancelDrag?.();
    const first = notify && list.map(visualFrame);
    arrangement = list.map(win => win.id);
    const area = fullStageArea();
    const { w, h } = area;
    const pad = 12;
    const gap = 12;
    const innerW = Math.max(minW, w - pad * 2);
    const padY = autoHideDrawers() ? 0 : pad;
    const innerH = Math.max(minH, h - padY * 2);
    const count = list.length;
    const maxCols = Math.max(1, Math.floor((innerW + gap) / (minW + gap)));
    const preferred = count <= 3 ? count : Math.ceil(Math.sqrt(count));
    const cols = Math.min(preferred, maxCols);
    const rows = Math.ceil(count / cols);
    const height = (innerH - (rows - 1) * gap) / rows;
    list.forEach((win, index) => {
      win.autoPlaced = false;
      const row = Math.floor(index / cols);
      const cells = Math.min(cols, count - row * cols);
      const width = (innerW - (cells - 1) * gap) / cells;
      Object.assign(win, { x: pad + (index % cols) * (width + gap), y: padY + row * (height + gap), w: width, h: height });
      constrain(win, area);
      setMaximized(win, false);
      rememberFrame(win);
    });
    if (first) list.forEach((win, index) => {
      const from = first[index];
      if (count === 1) return fly(win, from);
      // Keep grouped panes at native resolution. Settle the focused pane in
      // place while the others move from their previous centers behind it.
      const { x, y, w, h } = win.bounds;
      if (win.id === activeId) {
        if (from.x !== x || from.y !== y || from.w !== w || from.h !== h) {
          fly(win, { ...win.bounds, opacity: from.opacity ?? .86 });
        }
      } else fly(win, { x: from.x + (from.w - w) / 2, y: from.y + (from.h - h) / 2, w, h, opacity: from.opacity });
    });
    updateAplomb();
    saveLayout();
    if (notify) for (const win of list) deskChange('snap', win);
  }
  function splitDual() {
    let pair = visible().slice(0, 2);
    if (!pair.length) return;
    if (pair.length === 1) {
      const reader = openApp('reader', { newWindow: pair[0].app === 'reader' });
      if (!reader) return;
      pair.push(reader);
    } else pair.reverse();
    const minimized = [...windows.values()].filter(win => !pair.includes(win) && !win.minimized);
    for (const win of minimized) setMinimized(win, true);
    syncWindows();
    arrange(pair);
    for (const win of minimized) deskChange('minimize', win);
  }
  const tileGrid = () => arrange(visible().reverse());
  function resetLayout() {
    if (compact.matches) return;
    cancelDrag?.();
    arrangement = null;
    appFrames = Object.create(null);
    try { localStorage.removeItem(layoutKey); } catch { /* Storage may be disabled. */ }
    if (!windows.size) openApp('terminal');
    const current = activeId || [...windows.values()].sort((a, b) => b.z - a.z)[0]?.id;
    const restored = [...windows.values()].filter(win => win.minimized || win.maximized);
    for (const win of windows.values()) {
      win.minimized = false;
      initialFrame(win, false);
      setMaximized(win, false);
    }
    focusWindow(current);
    for (const win of restored) deskChange('restore', win);
  }
  const actions = { center: centerActive, split: splitDual, grid: tileGrid, reset: resetLayout };
  function mountAplomb(body) {
    const app = clone('aplomb');
    if (!app) return;
    app.querySelectorAll('[data-arrange]').forEach(control => {
      const action = control.dataset.arrange;
      if (Object.hasOwn(actions, action)) control.addEventListener('click', actions[action]);
    });
    body.append(app);
  }
  function minimapBlock(map, win, controller) {
    const block = button('minimap-win', '', () => focusWindow(win.id));
    appGlyph(win.app, block, 'win-app-logo', 16);
    block.dataset.target = win.id;
    block.title = win.title;
    block.setAttribute('aria-label', win.title);
    bindDrag(block, event => {
      if (compact.matches) return;
      event.preventDefault();
      const rect = map.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const bounds = dragBounds(win);
      const { w, h } = bounds;
      const scaleX = w / rect.width, scaleY = h / rect.height;
      // A maximized proxy fills the map. Restore under the grip on first movement.
      const x = win.maximized ? (event.clientX - rect.left) / rect.width * (w - win.w) : win.x;
      const y = win.maximized ? (event.clientY - rect.top) / rect.height * (h - win.h) : win.y;
      return { ...bounds, x, y, scaleX, scaleY };
    }, (start, dx, dy) => {
      if (compact.matches || win.minimized || (!dx && !dy && !start.moved)) return;
      if (!start.moved) {
        start.moved = true;
        block.classList.add('is-dragging');
        block.style.cursor = 'grabbing';
        focusWindow(win.id);
        // Keep the map and its live offsets visible until the pointer is released.
        controller.el.style.zIndex = topZ + 1;
        stopFlight(win);
        win.el.classList.add('is-dragging');
        if (win.maximized) {
          setMaximized(win, false);
          start.restored = true;
        }
      }
      translateDrag(win, start, start.x + dx * start.scaleX, start.y + dy * start.scaleY);
    }, (start, commit) => {
      finishMove(win, start, commit);
      controller.el.style.zIndex = layerOf(controller);
      block.style.cursor = 'grab';
      block.classList.remove('is-dragging');
    });
    map.append(block);
    return block;
  }
  function updateAplomb() {
    const active = windows.get(activeId);
    const frame = active && frameOf(active);
    setText(byId('widget-win-telemetry'), frame
      ? `${active.code} · ${Math.round(frame.w)}×${Math.round(frame.h)} @ ${Math.round(frame.x)},${Math.round(frame.y)}`
      : 'DESKTOP · IDLE');
    const controller = windows.get('aplomb');
    if (!controller || controller.el.hidden) return;
    const root = controller.el;
    const { w, h } = workArea();
    const delta = n => `${Math.round(n)}px`;
    setText(root.querySelector('[data-metric="stage"]'), `${w} × ${h}`);
    setText(root.querySelector('[data-metric="windows"]'), `${pad(visible().length)} / ${pad(windows.size)}`);
    const centerH = active?.maximized ? stage.clientHeight : h;
    setText(root.querySelector('[data-metric="offset"]'), frame
      ? `${delta(frame.x - (w - frame.w) / 2)} / ${delta(frame.y - (centerH - frame.h) / 2)}` : '—');
    const map = root.querySelector('.aplomb-minimap');
    if (map && w && h) {
      map.style.aspectRatio = `${w} / ${h}`;
      map.style.maxWidth = `${184 * w / h}px`;
      // Patch proxies in place: reparenting or replacing a captured node loses the drag.
      const blocks = new Map();
      for (const block of map.querySelectorAll('.minimap-win')) {
        const win = windows.get(block.dataset.target);
        if (!win || win.minimized) block.remove();
        else blocks.set(win, block);
      }
      for (const win of windows.values()) {
        if (win.minimized) continue;
        const block = blocks.get(win) || minimapBlock(map, win, controller);
        const rect = frameOf(win);
        block.classList.toggle('is-focused', win === active);
        block.setAttribute('aria-pressed', String(win === active));
        Object.assign(block.style, {
          left: `${rect.x / w * 100}%`, top: `${rect.y / h * 100}%`,
          width: `${rect.w / w * 100}%`, height: win.maximized ? '100%' : `${rect.h / h * 100}%`, zIndex: win === active ? topZ + 2 : win.z
        });
      }
    }
    const list = root.querySelector('.aplomb-list');
    if (!list) return;
    // Keep the controls in place across focus changes, including pointerdown → click.
    for (const row of [...list.children]) if (!windows.has(row.dataset.target)) row.remove();
    for (const win of windows.values()) {
      let row = [...list.children].find(r => r.dataset.target === win.id);
      if (!row) {
        row = element('div', 'aplomb-win-row aplomb-row');
        row.dataset.target = win.id;
        const info = element('div', 'aplomb-win-info');
        info.append(element('strong', '', win.title), element('small'));
        row.append(info, button('aplomb-mini-btn', '居中', () => centerWindow(win)),
          button('aplomb-mini-btn', '置顶', () => focusWindow(win.id)));
        list.append(row);
      }
      const rect = frameOf(win);
      row.classList.toggle('is-active', win === active);
      setText(row.querySelector('small'), win.minimized ? '已最小化' :
        `${Math.round(rect.w)} × ${Math.round(rect.h)} · X ${Math.round(rect.x)} / Y ${Math.round(rect.y)}`);
    }
  }
  function resizeStage() {
    cancelDrag?.();
    if (compact.matches) closeSwitcher();
    renderIcons();
    document.body.dataset.layoutMode = compact.matches ? 'compact' : 'desktop';
    for (const win of windows.values()) {
      if (win.needsFrame || (!compact.matches && win.autoPlaced && !win.maximized)) initialFrame(win);
      else if (!compact.matches) constrain(win);
      paint(win);
    }
    if (arrangement) arrange(arrangement.map(id => windows.get(id)), false);
    syncWindows();
    if (!compact.matches) scheduleLayout();
  }

  // Reader code blocks and Terminal install commands share clipboard feedback.
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* HTTP previews may only offer legacy copy. */ }
    const previous = document.activeElement;
    const field = element('textarea', 'sr-only');
    field.readOnly = true;
    field.value = text;
    document.body.append(field);
    try {
      field.select();
      return document.execCommand('copy');
    } catch { return false; }
    finally {
      field.remove();
      previous?.focus({ preventScroll: true });
    }
  }
  function copyButton(className, label, text) {
    let timer;
    const control = button(className, label, async () => {
      const success = await copyText(text);
      control.textContent = success ? '已复制 ✓' : '复制失败，请手动复制';
      control.classList.toggle('is-copied', success);
      clearTimeout(timer);
      timer = setTimeout(() => {
        control.classList.remove('is-copied');
        control.textContent = label;
      }, 1600);
    });
    control.setAttribute('aria-live', 'polite');
    control.title = text;
    return control;
  }
  const bookmarkKey = 'sod-reader-bookmarks-v1';
  const progressKey = 'sod-reader-progress-v1';
  const bookmarkChanges = new EventTarget();
  function readPreference(key) {
    try { return JSON.parse(read(key)); } catch { return null; }
  }
  function loadBookmarks() {
    const ids = readPreference(bookmarkKey);
    return new Set(Array.isArray(ids) ? ids.filter(validId) : []);
  }
  let bookmarks = loadBookmarks();
  window.addEventListener('storage', event => {
    if (event.key !== bookmarkKey && event.key !== null) return;
    bookmarks = loadBookmarks();
    bookmarkChanges.dispatchEvent(new Event('change'));
  });
  const readerTopics = [
    ['desktop', '桌面与系统', /windows|win32|pyside6|windhawk|c\+\+|electron/i],
    ['ai', 'AI 工程化', /ai[\s_-]*agent|skills|工程规范|mcp|typescript|工作流/i],
    ['design', '交互与设计', /交互设计|毛玻璃拟物|设计系统|web[\s_-]*前端|bento[\s_-]*grid|极客文化/i]
  ];
  const readerCategories = [['all', '全部'], ['bookmarked', '收藏'], ...readerTopics];
  const postTags = post => Array.isArray(post.tags) ? post.tags : [];
  const inTopic = (post, pattern) => [post.id, ...postTags(post)].some(tag => pattern.test(tag));

  function readerItem(post, activeId, select) {
    const item = button('reader-item', '', () => select(post.id));
    item.dataset.postId = post.id;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(post.id === activeId));
    item.classList.toggle('is-active', post.id === activeId);
    const title = element('strong', 'reader-item-title', post.title || post.id);
    if (bookmarks.has(post.id)) title.prepend(element('span', 'reader-item-star', '★ '));
    const meta = [post.date, postTags(post)[0]].filter(Boolean);
    item.append(title, element('small', 'reader-item-meta', meta.join(' · ')),
      element('span', 'reader-item-excerpt', (post.excerpt || post.description || '').slice(0, 90)));
    return item;
  }
  function renderPostInfo(app, post, readPost) {
    const topic = readerTopics.find(([, , pattern]) => inTopic(post, pattern));
    setText(app.querySelector('.reader-active-meta'), topic?.[1] || '全部');
    const header = app.querySelector('.reader-doc-header');
    if (header) {
      const facts = [post.date, post.chars && `${post.chars} 字`].filter(Boolean);
      header.replaceChildren(element('span', 'reader-doc-meta', facts.join(' · ')),
        ...postTags(post).map(tag => element('span', 'reader-tag', tag)));
    }
    const pager = app.querySelector('.reader-pager');
    if (!pager) return;
    const index = posts.findIndex(item => item.id === post.id);
    pager.replaceChildren();
    for (const [dir, label, neighbor] of [['prev', '← 上一篇', posts[index - 1]], ['next', '下一篇 →', posts[index + 1]]]) {
      const control = button(`reader-${dir}`, label, () => readPost(neighbor?.id));
      control.disabled = !neighbor;
      if (neighbor) control.title = neighbor.title || neighbor.id;
      pager.append(control);
    }
  }

  function articleContent(source) {
    const markdown = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
      .replace(/^---[ \t]*\n(?:[\s\S]*?\n)?---[ \t]*(?:\n|$)/, '');
    const html = window.marked.parse(markdown, {
      walkTokens(token) {
        // Avoid parsing inline styles or loading remote media even in a detached document.
        const blockedImage = token.type === 'image' && (!/^(?:\.\/)?[\w-][\w./-]*$/.test(token.href) || token.href.includes('../'));
        if (token.type === 'html' || blockedImage) {
          token.type = 'text';
          token.escaped = false;
        }
      }
    });
    const fragment = window.DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true },
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'option', 'meta', 'link', 'base', 'dialog'],
      FORBID_ATTR: ['style', 'srcdoc', 'autofocus'], ALLOW_DATA_ATTR: false,
      SANITIZE_NAMED_PROPS: true, RETURN_DOM_FRAGMENT: true
    });
    for (const image of fragment.querySelectorAll('img')) {
      image.loading = 'lazy';
      image.decoding = 'async';
      if (image.src.endsWith('/aplomb-general-dark.webp')) { image.width = 860; image.height = 664; }
      if (image.src.endsWith('/aplomb-picker-dark.webp')) { image.width = 925; image.height = 473; }
    }
    return fragment;
  }
  function enhanceArticle(article, toc, id) {
    article.querySelectorAll('pre').forEach(block => {
      const code = block.querySelector('code') || block;
      const language = code.className.match(/(?:^|\s)language-([\w.+#-]+)/i)?.[1] || 'CODE';
      const header = element('span', 'code-head code-header');
      header.append(element('span', 'code-lang', language.toUpperCase()), copyButton('copy-code', 'COPY', code.textContent));
      block.prepend(header);
    });
    if (!toc) return;
    const headings = [...article.querySelectorAll('h2, h3')];
    toc.hidden = !headings.length;
    if (!headings.length) return;
    const links = headings.map((heading, i) => {
      heading.id = `${id}-section-${i + 1}`;
      const link = element('a', `toc-${heading.localName}`, heading.textContent.trim() || `第 ${i + 1} 节`);
      link.href = `#${heading.id}`;
      link.addEventListener('click', event => {
        event.preventDefault();
        const top = article.scrollTop + heading.getBoundingClientRect().top - article.getBoundingClientRect().top - 16;
        article.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      });
      return link;
    });
    toc.replaceChildren(...links);
    let current;
    return () => {
      const threshold = article.getBoundingClientRect().top + 24;
      const atEnd = article.scrollTop > 0 && article.scrollTop + article.clientHeight >= article.scrollHeight - 1;
      const index = atEnd ? headings.length - 1 : headings.findLastIndex(heading => heading.getBoundingClientRect().top <= threshold);
      const next = links[Math.max(0, index)];
      if (current === next) return;
      current?.removeAttribute('aria-current');
      current?.classList.remove('is-active');
      current = next;
      current.setAttribute('aria-current', 'location');
      current.classList.add('is-active');
    };
  }

  // Share pending ratios so switching windows during the throttle interval cannot lose a position.
  function loadProgress() {
    const saved = readPreference(progressKey);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return new Map();
    return new Map(Object.entries(saved).filter(([id, ratio]) =>
      validId(id) && Number.isFinite(ratio) && ratio >= 0 && ratio <= 1));
  }
  const progress = loadProgress();
  let progressTimer;
  function flushProgress() {
    if (!progressTimer) return;
    clearTimeout(progressTimer);
    progressTimer = null;
    save(progressKey, JSON.stringify(Object.fromEntries(progress)));
  }
  window.addEventListener('pagehide', flushProgress);
  function trackReading(article) {
    let postId, updateToc, pendingRatio, lastTop, frame;
    function refresh() {
      frame = null;
      if (!postId || !article.clientHeight) return;
      // Images, web fonts and the initial split layout can all change the scroll range.
      if (pendingRatio != null) {
        article.scrollTop = pendingRatio * (article.scrollHeight - article.clientHeight);
        lastTop = article.scrollTop;
      }
      updateToc?.();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(refresh);
    }
    function record() {
      if (!postId || !article.clientHeight || article.scrollTop === lastTop) return;
      const range = article.scrollHeight - article.clientHeight;
      if (range <= 0) return;
      pendingRatio = null;
      lastTop = article.scrollTop;
      progress.set(postId, clamp(lastTop / range, 0, 1));
      if (!progressTimer) progressTimer = setTimeout(flushProgress, 200);
      schedule();
    }
    const observer = window.ResizeObserver && new ResizeObserver(schedule);
    observer?.observe(article);
    article.addEventListener('scroll', record, { passive: true });
    article.addEventListener('load', schedule, true);
    document.fonts?.ready.then(schedule);
    function reset() {
      record();
      flushProgress();
      cancelAnimationFrame(frame);
      frame = postId = updateToc = pendingRatio = null;
      lastTop = article.scrollTop = 0;
    }
    return {
      reset, schedule,
      start(id, highlight) {
        postId = id;
        updateToc = highlight;
        pendingRatio = progress.get(id) || 0;
        refresh();
      },
      dispose() {
        reset();
        observer?.disconnect();
      }
    };
  }

  function bindReaderPanes(app) {
    const sidebar = app.querySelector('.reader-sidebar');
    const navToggle = app.querySelector('.reader-nav-toggle');
    const tocToggle = app.querySelector('.reader-toc-toggle');
    const toc = app.querySelector('.reader-toc');
    const spawn = app.querySelector('.reader-spawn-btn');
    const spawnLabel = spawn?.textContent;
    if (spawn) spawn.setAttribute('aria-label', spawn.title || spawnLabel);
    const floating = node => node && getComputedStyle(node).position === 'absolute';
    const shown = node => !!node && !node.hidden && getComputedStyle(node).display !== 'none';
    let outlineFloats;
    function sync() {
      if (!app.clientWidth) return;
      if (!floating(sidebar)) sidebar?.classList.remove('is-open');
      // The same CSS toggle hides a docked outline and reveals a floating one.
      const overlay = floating(toc);
      if (outlineFloats !== overlay) app.classList.remove('is-toc-collapsed');
      outlineFloats = overlay;
      navToggle?.setAttribute('aria-expanded', String(shown(sidebar)));
      tocToggle?.setAttribute('aria-expanded', String(shown(toc)));
      setText(spawn, app.clientWidth < 350 ? '◫' : spawnLabel);
    }
    const resize = window.ResizeObserver && new ResizeObserver(sync);
    resize?.observe(app);
    navToggle?.addEventListener('click', () => {
      if (floating(sidebar)) {
        sidebar.classList.toggle('is-open');
        if (floating(toc)) app.classList.remove('is-toc-collapsed');
      } else app.classList.toggle('is-sidebar-collapsed');
      sync();
    });
    tocToggle?.addEventListener('click', () => {
      sidebar?.classList.remove('is-open');
      app.classList.toggle('is-toc-collapsed');
      sync();
    });
    function closeDrawer() {
      if (sidebar?.classList.contains('is-open')) {
        sidebar.classList.remove('is-open');
        navToggle?.focus({ preventScroll: true });
      }
      if (floating(toc) && app.classList.contains('is-toc-collapsed')) {
        app.classList.remove('is-toc-collapsed');
        tocToggle?.focus({ preventScroll: true });
      }
      sync();
    }
    app.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeDrawer();
    });
    toc?.addEventListener('click', event => { if (event.target.closest('a')) closeDrawer(); });
    app.querySelector('.reader-main')?.addEventListener('pointerdown', closeDrawer);
    return { sync, closeDrawer, dispose: () => resize?.disconnect() };
  }

  function bindLibrary(app, win, select) {
    const search = app.querySelector('.reader-search');
    const categories = app.querySelector('.reader-categories');
    const list = app.querySelector('.reader-list');
    const bookmark = app.querySelector('.reader-bookmark-btn');
    let category = 'all';
    function populate() {
      if (bookmark) {
        const active = bookmarks.has(win.postId);
        pressed(bookmark, active);
        setText(bookmark, active ? '★ 已收藏' : '☆ 收藏');
        bookmark.title = active ? '取消收藏此篇档案' : '收藏此篇档案';
      }
      const query = search?.value.trim().toLowerCase();
      const matches = posts.filter(post => !query || [post.title, post.description, post.excerpt, ...postTags(post)]
        .some(value => String(value || '').toLowerCase().includes(query)));
      for (const [key, label, pattern] of readerCategories) {
        const group = matches.filter(post => key === 'all' || (key === 'bookmarked' ? bookmarks.has(post.id) : inTopic(post, pattern)));
        const control = categories?.querySelector(`[data-category="${key}"]`);
        if (control) {
          pressed(control, category === key);
          setText(control, `${label} ${group.length}`);
        }
        if (key !== category || !list) continue;
        const focused = list.contains(document.activeElement);
        list.replaceChildren(...group.map(post => readerItem(post, win.postId, select)));
        if (!group.length) list.append(element('p', 'reader-empty', '没有匹配的档案。'));
        if (focused) list.querySelector('.is-active')?.focus({ preventScroll: true });
      }
    }
    for (const [key] of readerCategories) {
      const item = button('reader-cat-btn', '', () => {
        category = key;
        populate();
        if (list) list.scrollTop = 0;
      });
      item.dataset.category = key;
      categories?.append(item);
    }
    search?.addEventListener('input', populate);
    list?.addEventListener('keydown', event => {
      const item = event.target.closest('.reader-item');
      if (!item) return;
      const next = { ArrowUp: item.previousElementSibling, ArrowDown: item.nextElementSibling,
        Home: list.firstElementChild, End: list.lastElementChild }[event.key];
      if (next && !event.altKey) {
        event.preventDefault();
        next.focus();
      }
    });
    bookmark?.addEventListener('click', () => {
      if (!validId(win.postId)) return;
      if (bookmarks.has(win.postId)) bookmarks.delete(win.postId);
      else bookmarks.add(win.postId);
      save(bookmarkKey, JSON.stringify([...bookmarks]));
      bookmarkChanges.dispatchEvent(new Event('change'));
    });
    bookmarkChanges.addEventListener('change', populate);
    function revealSelected() {
      list?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
    }
    app.querySelector('.reader-nav-toggle')?.addEventListener('click', revealSelected);
    return { populate, revealSelected, dispose: () => bookmarkChanges.removeEventListener('change', populate) };
  }

  function mountReader(body, win, initialId) {
    const app = clone('reader');
    const article = app?.querySelector('.reader-article, article');
    if (!article) return;
    const toc = app.querySelector('.reader-toc');
    body.append(app);
    const panes = bindReaderPanes(app);
    const reading = trackReading(article);
    const library = bindLibrary(app, win, readPost);
    let request;
    function updateInfo() {
      library.populate();
      library.revealSelected();
      const post = posts.find(item => item.id === win.postId);
      if (post) renderPostInfo(app, post, readPost);
      panes.sync();
    }
    async function readPost(id) {
      if (!validId(id)) return;
      panes.closeDrawer();
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      reading.reset();
      win.postId = id;
      if (activeId === win.id || win.z > 0) saveLayout();
      cancelMotion(article);
      toc?.replaceChildren();
      article.setAttribute('aria-busy', 'true');
      article.replaceChildren(element('p', 'article-loading', '正在读取档案内容……'));
      updateInfo();
      try {
        const response = await fetch(`./posts/${id}.md`, { signal });
        if (!response.ok) throw new Error('Archive unavailable');
        const source = await response.text();
        if (signal.aborted) return;
        article.replaceChildren(articleContent(source));
        window.applyLinkPolicy?.(article);
        const highlight = enhanceArticle(article, toc, win.id);
        panes.sync();
        reading.start(id, highlight);
      } catch {
        if (signal.aborted) return;
        const link = element('a', '', '在经典视图打开 →');
        link.href = `./post.html?id=${encodeURIComponent(id)}`;
        article.replaceChildren(element('p', 'article-error', '档案暂时无法读取。'), button('reader-retry', '重试', () => readPost(id)), link);
      } finally {
        if (!signal.aborted) article.removeAttribute('aria-busy');
      }
    }
    win.readPost = readPost;
    win.dispose = () => {
      request?.abort();
      reading.dispose();
      library.dispose();
      panes.dispose();
    };
    app.querySelector('.reader-spawn-btn')?.addEventListener('click', () => {
      const index = posts.findIndex(post => post.id === win.postId);
      const next = posts[(index + 1) % posts.length];
      arrange([win, openApp('reader', { newWindow: true, postId: next.id })]);
    });
    const sizes = app.querySelectorAll('.reader-font [data-font-size]');
    sizes.forEach(control => control.addEventListener('click', () => {
      if (control.getAttribute('aria-pressed') === 'true') return;
      // Hold the first readable block at the same inset when lines reflow.
      const top = article.getBoundingClientRect().top;
      const anchor = article.scrollTop > 0 && [...article.children].find(node => node.getBoundingClientRect().bottom > top + 16);
      const before = anchor && anchor.getBoundingClientRect().top;
      sizes.forEach(item => {
        if (!['sm', 'md', 'lg'].includes(item.dataset.fontSize)) return;
        pressed(item, item === control);
        article.classList.toggle(`is-font-${item.dataset.fontSize}`, item === control);
      });
      if (anchor) article.scrollTop += anchor.getBoundingClientRect().top - before;
      reading.schedule();
    }));
    const initialPosts = posts;
    readPost(validId(initialId) ? initialId : posts[0].id);
    postsLoaded.then(() => { if (app.isConnected && posts !== initialPosts) updateInfo(); });
  }

  function projectPost(project) {
    // Publishing Node has no dedicated post; point to the site's frontend design notes.
    if (validId(project.postId)) return project.postId;
    return project.id === 'publishing-node' ? 'glassmorphism-web' : null;
  }
  function articleButton(project) {
    const postId = projectPost(project);
    return button('desk-sys-read', postId ? '阅读档案 →' : '打开档案库 →', () => openApp('reader', { postId }));
  }
  const systemLayers = [
    ['all', '全部'], ['desktop', '桌面工具'], ['interface', '交互界面'],
    ['kernel', '系统交互'], ['agent', '智能体工程'], ['cloud', '云端发布']
  ];
  function systemHead(project, inspecting = false) {
    const head = element('div', inspecting ? 'sys-inspector-head' : 'desk-sys-head');
    const src = project.id === 'aplomb' ? apps.aplomb.logo : project.id === 'tar-v' ? './tar-v-logo.png' : project.icon;
    if (typeof src === 'string' && /^\.\/[\w./-]+\.(png|webp|svg)$/i.test(src) && !src.includes('../')) {
      head.classList.add('has-logo');
      head.append(logo(src, 'sys-app-logo'));
    }
    head.append(element('span', 'sys-code', project.code), element('strong', 'sys-name', project.name));
    if (inspecting) head.append(element('span', 'sys-version', project.version));
    head.append(element('small', 'sys-status', project.status));
    return head;
  }
  function systemActions(project, sysWin, inspecting = false) {
    const actions = element('div', inspecting ? 'sys-inspector-actions' : 'desk-sys-actions');
    if (!inspecting) {
      const inspect = button('sys-inspect-btn', '架构检视', () => sysWin.inspect(project.id));
      inspect.setAttribute('aria-expanded', 'false');
      actions.append(inspect);
    }
    const live = (label, app, command) => actions.append(button('sys-live-btn', label, () => openApp(app, { command })));
    switch (project.id) {
      case 'aplomb': live('居中窗口', 'aplomb'); break;
      case 'tar-v': live('唤出 Tar V', 'tar-v'); break;
      case 'project-criterion': live('运行自检', 'terminal', 'criterion check'); break;
      case 'skill-library': live('浏览技能', 'terminal', 'skills'); break;
    }
    if (typeof project.repository === 'string' && /^https:\/\/github\.com\//i.test(project.repository)) {
      const repo = element('a', 'sys-repo-link', 'GitHub ↗');
      repo.href = project.repository;
      repo.target = '_blank';
      repo.rel = 'noopener noreferrer';
      actions.append(repo);
    }
    const postId = projectPost(project);
    if (postId) {
      if (inspecting) actions.append(button('sys-compare-btn', '双窗对照手记', () => {
        focusWindow(sysWin.id);
        arrange([sysWin, openApp('reader', { postId })]);
      }));
      else actions.append(button('sys-note-link', '手记 ↗', () => openApp('reader', { postId })));
    }
    if (inspecting) (actions.querySelector('.sys-live-btn, .sys-compare-btn') || actions.firstElementChild)?.classList.add('is-primary');
    return actions;
  }
  function systemCard(project, sysWin) {
    const card = element('section', 'desk-sys-card sd-spotlight');
    card.dataset.spotlightCard = '';
    card.dataset.systemId = project.id;
    const metrics = element('div', 'desk-sys-metrics');
    for (const metric of (project.metrics || []).slice(0, 3)) {
      const stat = element('div');
      stat.append(element('strong', '', metric.value), element('span', '', metric.label));
      metrics.append(stat);
    }
    const stack = element('div', 'desk-sys-stack');
    for (const tag of project.stack || []) stack.append(element('span', '', tag));
    card.append(systemHead(project), element('p', 'sys-summary', project.summary), metrics, stack, systemActions(project, sysWin));
    return card;
  }
  function renderInspector(inspector, project, sysWin, close) {
    const head = systemHead(project, true);
    const dismiss = button('sys-inspector-close', '', close);
    dismiss.append(chromeIcon('close'));
    dismiss.setAttribute('aria-label', '关闭架构检视');
    head.append(dismiss);
    const summary = element('div', 'sys-inspector-summary');
    summary.append(element('strong', '', project.subtitle), element('p', '', project.summary));
    inspector.dataset.systemId = project.id;
    inspector.setAttribute('aria-label', `${project.name} · 架构检视`);
    inspector.replaceChildren(head, summary);
    function section(title, content) {
      const part = element('section', 'sys-inspector-section');
      part.append(element('h3', '', title), content);
      inspector.append(part);
    }
    if (project.problem) section('使用场景', element('p', '', project.problem));
    if (project.architecture?.length) {
      const list = element('ol', 'sys-arch-list');
      for (const step of project.architecture) list.append(element('li', '', step));
      section('架构拆解', list);
    }
    if (project.hotkeys?.length) {
      const table = element('table', 'sys-hotkey-table');
      const rows = element('tbody');
      for (const { keys, action } of project.hotkeys) {
        const row = element('tr');
        const key = element('th');
        key.scope = 'row';
        key.append(element('kbd', '', keys));
        row.append(key, element('td', '', action));
        rows.append(row);
      }
      table.append(rows);
      section('快捷操作', table);
    }
    inspector.append(systemActions(project, sysWin, true));
  }
  function mountSystems(body, sysWin) {
    const app = element('div', 'desk-systems-app');
    const toolbar = element('div', 'sys-toolbar');
    const filters = element('div', 'sys-filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', '按系统层筛选');
    const count = element('span', 'sys-count');
    count.setAttribute('aria-live', 'polite');
    const workspace = element('div', 'sys-workspace');
    const grid = element('div', 'sys-cards-grid');
    const inspector = element('aside', 'sys-inspector');
    inspector.hidden = true;
    inspector.tabIndex = -1;
    toolbar.append(filters, count);
    workspace.append(grid, inspector);
    app.append(toolbar, workspace);
    body.append(app);

    let layer = 'all';
    function selectCard(id) {
      let selected;
      for (const card of grid.children) {
        const active = card.dataset.systemId === id;
        card.classList.toggle('is-highlighted', active);
        card.querySelector('.sys-inspect-btn').setAttribute('aria-expanded', String(active));
        if (active) selected = card;
      }
      sysWin.projectId = selected ? id : null;
      if (!selected) cancelMotion(inspector);
      inspector.hidden = !selected;
      app.classList.toggle('is-inspecting', !!selected);
      if (!selected) {
        inspector.replaceChildren();
        delete inspector.dataset.systemId;
        inspector.removeAttribute('aria-label');
      }
      return selected;
    }
    function closeInspector() {
      const trigger = grid.querySelector('.is-highlighted .sys-inspect-btn');
      selectCard(null);
      app.classList.remove('is-inspecting');
      trigger?.focus({ preventScroll: true });
      trigger?.scrollIntoView({ block: 'nearest' });
    }
    function filterBy(next) {
      layer = next;
      const matches = projects.filter(project => layer === 'all' || project.layer === layer);
      for (const item of filters.children) pressed(item, item.dataset.layer === layer);
      setText(count, `${pad(matches.length)} / ${pad(projects.length)} SYSTEMS`);
      grid.replaceChildren(...matches.map(project => systemCard(project, sysWin)));
      window.SDMotion?.bindSpotlights?.(grid);
      grid.scrollTop = 0;
      selectCard(sysWin.projectId);
    }
    sysWin.inspect = id => {
      if (!validId(id)) return;
      const project = projects.find(item => item.id === id);
      if (!project) return;
      if (layer !== 'all' && layer !== project.layer) filterBy('all');
      const card = selectCard(id);
      cancelMotion(inspector);
      renderInspector(inspector, project, sysWin, closeInspector);
      app.classList.add('is-inspecting');
      inspector.scrollTop = 0;
      card?.scrollIntoView({ block: 'nearest' });
      inspector.focus({ preventScroll: true });
      inspector.scrollIntoView({ block: 'nearest' });
    };
    inspector.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeInspector();
    });
    for (const [key, label] of systemLayers) {
      const item = button('sys-filter-btn', label, () => filterBy(key));
      item.dataset.layer = key;
      filters.append(item);
    }
    const initialProjects = projects;
    filterBy(layer);
    projectsLoaded.then(() => {
      if (!app.isConnected || projects === initialProjects) return;
      filterBy(layer);
      if (sysWin.projectId) sysWin.inspect(sysWin.projectId);
    });
  }

  // Criterion & SKILL Terminal. Commands only dispatch to local, named actions.
  const quickCommands = ['criterion', 'skills', 'projects', 'status', 'theme', 'help', 'clear'];
  const themes = ['light', 'volt', 'mono'];
  const legacyThemes = new Map([['obsidian', 'volt'], ['titanium', 'mono']]);
  const line = (text, tone = '') => element('div', `term-line ${tone}`, text);
  function renderAudit(output) {
    const head = element('div', 'audit-heading');
    head.append(element('strong', '', 'Project Criterion'), element('span', '', 'L1 Fast-Path · 本地审查模拟'));
    output.append(head);
    for (const [group, detail] of [
      ['git-sync', '分支与远端同步'], ['scope-guard', '变更范围符合约定'],
      ['security-gate', '敏感文件检查通过'], ['pr-craft', '提交说明与交付清单完整']
    ]) {
      const row = line('', 'term-audit');
      row.append(element('strong', '', group), element('span', 'term-muted', detail), element('span', 'term-ok', 'PASS'));
      output.append(row);
    }
    const summary = element('div', 'term-summary');
    summary.append(element('strong', '', '19/19 rules'), element('span', 'rule-meter'), element('span', '', '< 38 ms · 0 Token'));
    output.append(summary);
  }
  function renderSkills(output, domain, query) {
    const matches = skills.filter(skill => {
      if (domain && domain !== skill.domain) return false;
      return !query || [skill.id, skill.name, skill.domain, skill.domainLabel, skill.summary, skill.triggers]
        .join(' ').toLowerCase().includes(query);
    });
    if (!skillsReady) output.append(line('技能索引暂不可用 · 显示内置样例', 'term-warn'));
    output.append(line(`SKILL / ${pad(matches.length)} 个技能 · ${domain || `${domains.length || 1} 个功能域`}`, 'term-accent'));
    if (domains.length && !domain && !query) {
      const filters = element('div', 'term-chips');
      for (const item of domains) {
        const chip = button('term-chip', item.name || item.id, () => {
          output.replaceChildren();
          renderSkills(output, item.id, '');
        });
        chip.title = `skills --domain ${item.id}`;
        filters.append(chip);
      }
      output.append(filters);
    }
    if (!matches.length) {
      output.append(line('没有匹配项。输入 skills 查看功能域，或用 skill <关键词> 搜索。', 'term-warn'));
      return;
    }
    for (const skill of matches) {
      const row = element('div', 'term-card term-skill-row');
      const info = element('div', 'term-skill-info');
      info.append(element('span', 'term-skill-domain', skill.domainLabel || skill.domain),
        element('strong', '', skill.name || skill.id), element('p', 'term-muted', skill.summary));
      const install = skill.install?.all || `node scripts/install.mjs --skill ${skill.id}`;
      row.append(info, copyButton('term-copy-btn', '复制安装命令', install));
      output.append(row);
    }
  }
  function renderProjects(output) {
    for (const project of projects) {
      const card = element('div', 'term-card term-system-row');
      const info = element('div');
      info.append(element('strong', 'term-accent', `${project.code} · ${project.name}`), line(project.summary, 'term-muted'));
      const open = articleButton(project);
      open.classList.add('term-copy-btn');
      card.append(info, open);
      output.append(card);
    }
  }
  function renderFetch(output) {
    const theme = window.SodTheme?.get?.() || document.documentElement.dataset.theme || 'light';
    const variant = document.documentElement.dataset.darkVariant || 'volt';
    const energy = window.SodAudio?.getEnergy?.();
    const track = window.SodAudio?.getTrack?.() ?? 0;
    output.append(element('pre', 'term-ascii term-accent', [
      '  ╱╱╱   S / D E D U C E',
      ' ╱╱╱    DESK OS  v3.0',
      '╱╱╱     ───────────────'
    ].join('\n')), line(`Theme     ${theme} · ${variant}`),
    line(`Desktop   ${stage.clientWidth} × ${stage.clientHeight} · ${windows.size} windows`),
    line(`Library   ${projects.length} systems · ${byId('desk-skill-count')?.textContent || pad(skills.length)} skills · ${posts.length} dispatches`),
    line(`Audio     ${energy?.playing ? 'PLAYING' : 'STANDBY'} · ${pad(track + 1)} · ${byId('audio-level')?.value || 0}%`));
  }
  function runCommand(raw, output) {
    const [cmd, ...args] = raw.toLowerCase().split(/\s+/);
    const arg = args.join(' ');
    switch (cmd) {
      case 'help':
        for (const [name, explanation] of [
          ['criterion check', '模拟 Project Criterion 快路径审查'], ['skills [--domain <id>]', '列出全部技能或按功能域筛选'],
          ['skill <关键词>', '检索技能并复制安装命令'], ['projects · systems', '查看系统与关联档案'],
          ['read <ID 或关键词>', '按档案 ID、标题或标签阅读'], ['inspect <ID 或关键词>', '定位系统矩阵中的项目'],
          ['wall <壁纸>', wallpapers.join(' / ')], ['desktop', '显示桌面或还原窗口'],
          ['open <应用>', Object.keys(apps).join(' / ')], ['center · split · grid', '居中、双栏或平铺窗口'],
          ['theme <样式>', themes.join(' / ')], ['status · neofetch', '查看实时工作区信息'], ['clear', '清空输出']
        ]) {
          const row = line('');
          row.append(element('strong', 'term-accent', name), element('span', 'term-muted', `  ·  ${explanation}`));
          output.append(row);
        }
        return;
      case 'criterion':
        if (!arg || arg === 'check') return renderAudit(output);
        break;
      case 'skills':
      case 'skill': {
        if (cmd === 'skills' && arg && !(args.length === 2 && args[0] === '--domain')) break;
        const render = () => renderSkills(output, cmd === 'skills' ? args[1] : '', cmd === 'skill' ? arg : '');
        render();
        if (!skillsReady) skillsLoaded.then(() => {
          if (!output.isConnected || !skillsReady) return;
          output.replaceChildren();
          render();
        });
        return;
      }
      case 'projects':
      case 'systems':
        renderProjects(output);
        projectsLoaded.then(() => {
          if (!output.isConnected) return;
          output.replaceChildren();
          renderProjects(output);
        });
        return;
      case 'read':
      case 'inspect': {
        if (!arg) break;
        const reading = cmd === 'read';
        (reading ? postsLoaded : projectsLoaded).then(() => {
          if (!output.isConnected) return;
          const index = reading ? posts : projects;
          const match = index.find(record => record.id.toLowerCase() === arg) || index.find(record => {
            const fields = reading ? [record.id, record.title, record.tags]
              : [record.id, record.code, record.name, record.subtitle, record.stack, record.summary];
            return fields.some(value => String(value ?? '').toLowerCase().includes(arg));
          });
          if (!match) {
            output.append(line(`没有匹配的${reading ? '档案' : '系统'}：${arg}`, 'term-warn'));
            return;
          }
          if (reading) openApp('reader', { postId: match.id });
          else openApp('systems')?.inspect?.(match.id);
          output.append(line(`✓ ${match.title || match.name || match.id}`, 'term-ok'));
        });
        return;
      }
      case 'wall':
        if (!setWallpaper(arg)) break;
        output.append(line(`Wallpaper · ${arg}`, 'term-ok'));
        return;
      case 'desktop':
        toggleDesktop();
        return;
      case 'status':
      case 'neofetch': return renderFetch(output);
      case 'open':
        if (Object.hasOwn(apps, arg)) {
          openApp(arg);
          output.append(line(`✓ ${apps[arg].title}`, 'term-ok'));
          return;
        }
        break;
      case 'center': case 'split': case 'grid':
        actions[cmd]();
        output.append(line(`Aplomb · ${cmd} · ${compact.matches ? '紧凑模式' : 'OK'}`, 'term-ok'));
        return;
      case 'theme': {
        if (!arg) {
          const choices = element('div', 'term-chips');
          for (const theme of themes) {
            choices.append(button('term-chip', theme, () => applyTheme(theme)));
          }
          output.append(choices);
          return;
        }
        const selected = legacyThemes.get(arg) ?? arg;
        if (themes.includes(selected)) {
          applyTheme(selected);
          output.append(line(`Theme · ${selected}`, 'term-ok'));
          return;
        }
        break;
      }
    }
    output.append(line(`无法识别命令：${raw}。输入 help 查看用法。`, 'term-error'));
  }
  function mountTerminal(body, termWin) {
    const app = clone('terminal');
    if (!app) return;
    // Static contours stay sharp across zoom levels without a continuous animation.
    const wave = app.querySelector('.term-wave');
    for (let i = 0; i < 22; i++) {
      const path = document.createElementNS(wave.namespaceURI, 'path');
      path.setAttribute('d', `M0 ${54 - i} C65 ${4 + i * 4} 88 ${122 - i * 5} 162 ${42 - i} S244 ${98 - i * 5} 360 ${26 + i * 2}`);
      wave.append(path);
    }
    const chips = app.querySelector('.term-chips');
    const log = app.querySelector('.term-output');
    const input = app.querySelector('.term-input');
    if (!input || !chips || !log) return;
    const history = [];
    let cursor = 0;
    let draft = '';
    function submit(value, keepDraft = false) {
      if (typeof value !== 'string') return;
      const command = value.trim();
      if (!command) return;
      if (command !== history.at(-1)) history.push(command);
      cursor = history.length;
      if (!keepDraft) draft = input.value = '';
      if (command.toLowerCase() === 'clear') {
        log.replaceChildren();
        return;
      }
      const entry = element('div', 'term-entry');
      const output = element('div', 'term-result');
      entry.append(line(`❯ ${command}`, 'term-cmd'), output);
      log.append(entry);
      while (log.childElementCount > 60) log.firstElementChild.remove();
      runCommand(command, output);
      // Keep the start of long listings in view, rather than jumping to their last row.
      log.scrollTop += entry.getBoundingClientRect().top - log.getBoundingClientRect().top - 8;
    }
    for (const command of quickCommands) {
      const chip = button('term-chip', command, () => {
        submit(command);
        if (!compact.matches && activeId === 'terminal') input.focus({ preventScroll: true });
      });
      chip.dataset.command = command;
      chips.append(chip);
    }
    app.querySelector('form')?.addEventListener('submit', event => {
      event.preventDefault();
      submit(input.value);
    });
    input.addEventListener('keydown', event => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        if (cursor === history.length) draft = input.value;
        cursor = clamp(cursor + (event.key === 'ArrowUp' ? -1 : 1), 0, history.length);
        input.value = history[cursor] ?? draft;
      } else if (event.key === 'Tab' && !event.shiftKey && input.value.trim()) {
        const prefix = input.value.trimStart().toLowerCase();
        const completions = [
          'criterion check', ...quickCommands, 'systems', 'desktop', 'neofetch', 'center', 'split', 'grid', ...Object.keys(apps).map(name => `open ${name}`),
          ...posts.map(post => `read ${post.id}`), ...projects.map(project => `inspect ${project.id}`),
          ...wallpapers.map(name => `wall ${name}`),
          ...themes.map(name => `theme ${name}`), ...domains.map(item => `skills --domain ${item.id}`),
          ...skills.map(skill => `skill ${skill.id}`)
        ];
        const match = completions.find(value => value.startsWith(prefix));
        if (!match || match === input.value) return;
        event.preventDefault();
        input.value = match;
      }
    });
    body.append(app);
    function syncChipFade() {
      chips.classList.toggle('has-more', chips.scrollWidth - chips.clientWidth - chips.scrollLeft > 1);
    }
    chips.addEventListener('scroll', syncChipFade, { passive: true });
    function fitTerminal() {
      const height = app.clientHeight;
      if (!height) return;
      syncChipFade();
      app.style.setProperty('--term-client-h', height + 'px');
      app.classList.toggle('is-short', height < 300);
    }
    function revealChip(chip) {
      if (!chip || chip.parentElement !== chips) return;
      const strip = chips.getBoundingClientRect();
      const rect = chip.getBoundingClientRect();
      const clearEdge = strip.right - strip.width * .12 - 6;
      if (chip === chips.firstElementChild) chips.scrollLeft = 0;
      else if (rect.left < strip.left + 6) chips.scrollLeft -= strip.left + 6 - rect.left;
      else if (rect.right > clearEdge) chips.scrollLeft += rect.right - clearEdge;
    }
    chips.addEventListener('wheel', event => {
      if (event.ctrlKey || event.deltaX || !event.deltaY || chips.scrollWidth <= chips.clientWidth) return;
      event.preventDefault();
      chips.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    }, { passive: false });
    chips.addEventListener('focusin', event => revealChip(event.target.closest('.term-chip')));
    chips.addEventListener('keydown', event => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      const children = [...chips.children];
      const index = children.indexOf(event.target);
      if (index < 0) return;
      event.preventDefault();
      const next = event.key === 'Home' ? children[0] : event.key === 'End' ? children.at(-1)
        : children[clamp(index + (event.key === 'ArrowLeft' ? -1 : 1), 0, children.length - 1)];
      next.focus({ preventScroll: true });
      revealChip(next);
    });
    const observer = window.ResizeObserver && new ResizeObserver(fitTerminal);
    observer?.observe(app);
    observer?.observe(chips.lastElementChild);
    fitTerminal();
    termWin.dispose = () => observer?.disconnect();
    termWin.exec = command => submit(command, true);
  }

  // Studio keeps the controls already bound by audio.js, including its analyser canvas.
  const studio = byId('studio-app');
  const tracks = byId('audio-deck')?.querySelector('.studio-tracks');
  if (tracks) studio?.querySelector('.studio-audio')?.append(tracks);
  const trackNames = ['01 Original', '02 Restrained', '03 Tactical Groove'];
  const widgetPlay = byId('widget-audio-play');
  const spectrum = byId('widget-audio-canvas');
  const spectrumCtx = spectrum?.getContext?.('2d');
  const widgetEnergy = {};
  let spectrumFrame = 0;
  let spectrumVisible = !window.SodSignal?.observeCanvas;
  let track = 0;
  let playing = false;
  let spectrumAccent;
  function cacheSpectrumColor() {
    if (document.documentElement.dataset.theme === 'dark' && spectrumCtx) {
      const style = getComputedStyle(document.documentElement);
      const scale = spectrumCtx.createLinearGradient(0, 0, spectrum.width, 0);
      scale.addColorStop(0, style.getPropertyValue('--sd-action').trim());
      scale.addColorStop(1, style.getPropertyValue('--sd-sem-info').trim());
      spectrumAccent = scale;
      return;
    }
    spectrumAccent = getComputedStyle(document.body).getPropertyValue('--desk-accent').trim();
  }
  let lastSpectrum = 0;
  function drawSpectrum(now) {
    spectrumFrame = 0;
    if (!spectrumCtx || document.hidden || compact.matches || !spectrumVisible) return;
    if (lastSpectrum && now - lastSpectrum < 1000 / 60 - 1) {
      spectrumFrame = requestAnimationFrame(drawSpectrum);
      return;
    }
    lastSpectrum = now;
    const { width, height } = spectrum;
    const energy = playing && window.SodAudio?.getEnergy?.(widgetEnergy);
    const bars = 36;
    const step = width / bars;
    const bar = Math.max(1, Math.round(step * .64));
    const base = Math.max(1, Math.round(height * .09));
    spectrumCtx.clearRect(0, 0, width, height);
    spectrumCtx.fillStyle = spectrumAccent;
    for (let i = 0; i < bars; i++) {
      const band = i < bars / 3 ? energy?.bass : i < 2 * bars / 3 ? energy?.mid : energy?.overall;
      const gain = .85 + .22 * Math.sin(i * 2.3 + now * .005);
      const level = clamp(((band || 0) + (energy?.overall || 0) * .55) * gain, 0, 1);
      const h = base + Math.round(level * (height - base));
      spectrumCtx.fillRect(Math.round((i + .5) * step - bar / 2), height - h, bar, h);
    }
    if (energy?.playing && !reducedMotion.matches) spectrumFrame = requestAnimationFrame(drawSpectrum);
  }
  function refreshSpectrum() {
    if (spectrumFrame) cancelAnimationFrame(spectrumFrame);
    spectrumFrame = lastSpectrum = 0;
    if (!spectrum || !spectrumVisible || document.hidden || compact.matches) return;
    if (spectrum.clientWidth && spectrum.clientHeight) {
      const scale = clamp(window.devicePixelRatio || 1, 1, 2);
      const w = Math.round(spectrum.clientWidth * scale), h = Math.round(spectrum.clientHeight * scale);
      if (spectrum.width !== w) spectrum.width = w;
      if (spectrum.height !== h) spectrum.height = h;
    }
    cacheSpectrumColor();
    drawSpectrum(performance.now());
  }
  const widgetMode = byId('widget-audio-mode');
  function syncAudio(state) {
    playing = state?.playing ?? window.SodAudio?.getEnergy?.()?.playing ?? false;
    track = state?.track ?? window.SodAudio?.getTrack?.() ?? 0;
    const mode = state?.mode ?? window.SodAudio?.getMode?.() ?? 'list';
    const label = playing ? '暂停' : '播放';
    setText(byId('desk-signal-state'), playing ? 'LIVE' : 'STANDBY');
    byId('studio-play-label')?.replaceChildren(chromeIcon(playing ? 'pause' : 'play'), document.createTextNode(label));
    setText(byId('widget-audio-track'), trackNames[track] || trackNames[0]);
    widgetPlay?.replaceChildren(chromeIcon(playing ? 'pause' : 'play'));
    widgetPlay?.setAttribute('aria-label', label);
    widgetPlay?.setAttribute('aria-pressed', String(playing));
    if (widgetMode) {
      widgetMode.replaceChildren(chromeIcon(mode));
      widgetMode.dataset.mode = mode;
    }
    refreshSpectrum();
  }
  byId('widget-audio-prev')?.replaceChildren(chromeIcon('previous'));
  byId('widget-audio-next')?.replaceChildren(chromeIcon('next'));
  widgetPlay?.addEventListener('click', () => window.SodAudio?.toggle?.());
  byId('widget-audio-prev')?.addEventListener('click', () => window.SodAudio?.prevTrack?.(true));
  byId('widget-audio-next')?.addEventListener('click', () => window.SodAudio?.nextTrack?.(true));
  widgets?.querySelector('[data-open-app="studio"]')?.addEventListener('click', () => openApp('studio'));
  window.SodAudio?.subscribe?.(syncAudio);
  document.addEventListener('visibilitychange', refreshSpectrum);
  reducedMotion.addEventListener('change', refreshSpectrum);
  if (spectrum) window.SodSignal?.observeCanvas?.(spectrum, visible => {
    spectrumVisible = visible;
    refreshSpectrum();
  });
  if (spectrum && window.ResizeObserver) new ResizeObserver(refreshSpectrum).observe(spectrum);
  else window.addEventListener('resize', refreshSpectrum);
  syncAudio();

  let leavingDesk = false;
  for (const link of document.querySelectorAll('.desk-brand, .capsule-portal')) {
    link.addEventListener('click', async event => {
      const audio = window.SodAudio;
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          link.getAttribute('href') !== './#overview' || typeof audio?.fadeOut !== 'function' ||
          !(audio.getEnergy?.()?.playing ?? playing)) return;
      event.preventDefault();
      if (leavingDesk) return;
      leavingDesk = true;
      let timer;
      try {
        const cap = new Promise(resolve => { timer = setTimeout(resolve, 180); });
        await Promise.race([audio.fadeOut(120), cap]);
      } catch { /* Navigation still works if the audio device goes away. */ }
      finally {
        clearTimeout(timer);
        leavingDesk = false;
        location.assign(link.href);
      }
    });
  }

  const polyhedron = byId('desk-polyhedron');
  if (polyhedron) {
    polyhedron.style.cursor = 'grab';
    function adjustSignal(params) {
      const signal = window.SodSignal;
      if (signal?.setParams) signal.setParams(params);
      else if (signal?.setLabConfig && signal.syncLabToHeader) {
        // Older signal renderers expose the same parameters through the lab bridge.
        signal.setLabConfig(params);
        signal.syncLabToHeader();
      }
    }
    bindDrag(polyhedron, event => {
      event.preventDefault();
      polyhedron.style.cursor = 'grabbing';
      const config = window.SodSignal?.getHeaderConfig?.();
      return { speed: config?.speed ?? 1, stretch: config?.stretch ?? .18, audioGain: config?.audioGain ?? .65 };
    }, (start, dx, dy) => {
      const pulse = clamp(Math.hypot(dx, dy) / 100, 0, 1);
      adjustSignal({ speed: clamp(start.speed + dx / 60, .1, 3), stretch: clamp(start.stretch - dy / 240, 0, .6),
        pulse, audioGain: clamp(start.audioGain + pulse, 0, 1) });
    }, start => {
      polyhedron.style.cursor = 'grab';
      adjustSignal({ pulse: 0, audioGain: start.audioGain });
    });
  }
  let currentCharacter = 'architect';
  function syncWallpaperPreviews() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const suffix = dark ? '-thumb.webp' : '-light-thumb.webp';
    for (const name of ['aurora', 'void', 'char']) {
      const thumb = byId(`studio-${name}-thumb`);
      // The two dark geometric wallpapers and their samples share CSS artwork.
      if (dark && name !== 'char') continue;
      const asset = name === 'char' ? `char-${currentCharacter}` : name;
      const src = `./assets/visuals/wallpapers/wp-${asset}${suffix}`;
      if (thumb && thumb.getAttribute('src') !== src) thumb.src = src;
    }
    setText(byId('studio-aurora-label'), dark ? '折线光轨' : '晴空弥散流光');
    setText(byId('studio-void-label'), dark ? '纯净零纹暗室' : '纯净零纹光室');
  }
  function syncTheme() {
    syncAppIcons();
    syncWallpaperPreviews();
    refreshSpectrum();
    const dark = window.SodTheme?.get?.() === 'dark';
    const variant = document.documentElement.dataset.darkVariant || 'volt';
    studio?.querySelectorAll('.theme-sample-card').forEach(item => {
      pressed(item, dark ? item.dataset.darkVariant === variant : item.dataset.setTheme === 'light');
    });
  }
  function applyTheme(theme) {
    if (!themes.includes(theme)) return;
    if (theme === 'light') window.SodTheme?.set?.('light');
    else window.SodTheme?.setVariant?.(theme, true);
  }
  studio?.querySelector('[data-set-theme="light"]')?.addEventListener('click', () => applyTheme('light'));
  document.addEventListener('sod:themechange', syncTheme);
  const wallpaperKey = 'sod-desk-wallpaper-v1';
  const characterKey = 'sod-desk-character-v1';
  const wallpapers = ['grid', 'aurora', 'void', 'character'];
  const characters = ['engineer', 'analyst', 'architect'];
  function setWallpaper(name, character) {
    if (!wallpapers.includes(name)) return false;
    if (characters.includes(character)) {
      currentCharacter = character;
      const art = byId('desk-character-art');
      if (art) art.src = `./assets/visuals/hero-${character}.webp`;
      studio?.querySelectorAll('[data-character]').forEach(item => pressed(item, item.dataset.character === character));
      save(characterKey, character);
    }
    document.body.dataset.wallpaper = name;
    syncWallpaperPreviews();
    studio?.querySelectorAll('[data-set-wallpaper]').forEach(item => pressed(item, item.dataset.setWallpaper === name));
    save(wallpaperKey, name);
    return true;
  }
  studio?.querySelectorAll('[data-set-wallpaper]').forEach(item => {
    item.addEventListener('click', () => setWallpaper(item.dataset.setWallpaper));
  });
  studio?.querySelectorAll('[data-character]').forEach(item => {
    item.addEventListener('click', () => setWallpaper('character', item.dataset.character));
  });
  const wallpaper = read(wallpaperKey);
  const character = read(characterKey);
  setWallpaper(wallpapers.includes(wallpaper) ? wallpaper : 'grid', characters.includes(character) ? character : 'architect');

  // Tar V: dock order is stable; the launcher grid has an independently saved order.
  const launcher = byId('tarv-launcher-toggle');
  const panel = byId('tarv-panel');
  const grid = byId('tarv-grid');
  const orderKey = 'sod-tarv-order-v1';
  let previousFocus;
  function showLauncher(show) {
    if (!panel || !launcher || !grid || show === !panel.hidden) return;
    resetDock();
    if (!show) cancelMotion(panel);
    panel.hidden = !show;
    leaveDrawers();
    launcher.setAttribute('aria-expanded', String(show));
    if (show) {
      previousFocus = document.activeElement;
      grid.firstElementChild?.focus({ preventScroll: true });
      launcherEntrance();
    } else if (panel.contains(document.activeElement) || document.activeElement === document.body) {
      (previousFocus?.isConnected && previousFocus !== document.body && !previousFocus.closest('[hidden], [inert]') ? previousFocus : launcher).focus({ preventScroll: true });
    }
  }
  launcher?.addEventListener('click', () => showLauncher(panel?.hidden));
  panel?.addEventListener('click', event => { if (event.target === panel) showLauncher(false); });
  window.addEventListener('blur', () => showLauncher(false));
  document.addEventListener('focusin', event => {
    if (panel && !panel.hidden && !panel.contains(event.target) && event.target !== launcher) showLauncher(false);
  });
  panel?.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || event.altKey || !grid) return;
    const first = grid.firstElementChild;
    const last = grid.lastElementChild;
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  for (const [key, app] of Object.entries(apps)) {
    const item = button('dock-item', '', () => {
      const current = windows.get(activeId);
      if (current?.app === key) dismiss(current, false);
      else openApp(key);
    });
    item.dataset.app = item.dataset.openApp = key;
    item.title = `${app.code} · ${app.label}`;
    item.setAttribute('aria-label', item.title);
    item.append(appGlyph(key, element('span', 'dock-glyph dock-icon'), 'dock-app-logo'), element('span', 'dock-label', app.label));
    const wrap = element('div', 'dock-item-wrap');
    const preview = element('div', 'dock-preview');
    const info = element('div', 'dock-preview-info');
    info.append(element('strong', 'dock-preview-title'), element('span', 'dock-preview-state'));
    const center = button('dock-preview-btn dock-preview-center', '', () => centerWindow(latest(key)));
    center.append(chromeIcon('center'));
    const close = button('dock-preview-btn dock-preview-close', '', () => dismiss(latest(key), true));
    close.append(chromeIcon('close'));
    center.setAttribute('aria-label', `居中 ${app.label}`);
    close.setAttribute('aria-label', `关闭 ${app.label}`);
    preview.append(info, center, close);
    wrap.append(item, preview);
    dock?.append(wrap);
    bindDockPreview(wrap);
  }

  const dockSurface = byId('tarv-dock');
  // A wider exit band lets the pointer travel from the edge to a control or its preview.
  function edgeDrawer(surface, className, enter, stay, grace) {
    const isDock = surface === dockSurface;
    let near = false;
    let timer = 0;
    let holdUntil = 0;
    function cancelRetract() {
      clearTimeout(timer);
      timer = 0;
    }
    function retract() {
      timer = 0;
      shell.classList.remove(className);
      if (isDock) resetDock();
    }
    function sync() {
      if (!autoHideDrawers()) {
        cancelRetract();
        near = false;
        holdUntil = 0;
        if (shell.classList.contains(className)) retract();
        return;
      }
      if (near || surface.contains(document.activeElement) || (isDock && !panel.hidden)) {
        cancelRetract();
        shell.classList.add(className);
      } else if (!timer && shell.classList.contains(className)) {
        timer = setTimeout(retract, Math.max(grace, holdUntil - performance.now()));
      }
    }
    surface.addEventListener('focusin', sync);
    surface.addEventListener('focusout', () => queueMicrotask(sync));
    return {
      track(distance, target) {
        // Remember the wider band even when focus or a minimize action opens the drawer later.
        const wasNear = near;
        near = distance <= stay || surface.contains(target);
        const open = shell.classList.contains(className);
        if (open ? near !== wasNear : distance <= enter) sync();
      },
      leave() {
        if (holdUntil > performance.now()) cancelRetract();
        near = false;
        holdUntil = 0;
        sync();
      },
      revealFor(ms) {
        if (!autoHideDrawers()) return;
        cancelRetract();
        holdUntil = performance.now() + ms;
        shell.classList.add(className);
        sync();
      }
    };
  }
  const topDrawer = edgeDrawer(shell.querySelector('.desk-capsule'), 'is-top-drawer-open', 24, 76, 260);
  const bottomDrawer = edgeDrawer(dockSurface, 'is-bottom-drawer-open', 26, 96, 300);
  function leaveDrawers() {
    topDrawer.leave();
    bottomDrawer.leave();
  }
  document.addEventListener('pointermove', event => {
    if (!autoHideDrawers() || event.pointerType === 'touch' || cancelDrag || event.buttons) return;
    if (!panel.hidden || !menu.hidden || !overlay.hidden || byId('cmd-palette')?.open) return;
    topDrawer.track(event.clientY, event.target);
    bottomDrawer.track(innerHeight - event.clientY, event.target);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', leaveDrawers);
  window.addEventListener('blur', leaveDrawers);
  compact.addEventListener('change', leaveDrawers);
  hoverFine.addEventListener('change', leaveDrawers);

  let dockCenters = [];
  let dockFrame = 0;
  let dockPointer = null;
  const dockPreviewTimers = new Map();
  function hideDockPreview(wrap) {
    clearTimeout(dockPreviewTimers.get(wrap));
    dockPreviewTimers.delete(wrap);
    wrap.classList.remove('is-previewing');
    const preview = wrap.querySelector('.dock-preview');
    if (preview) preview.inert = true;
  }
  function resetDock(keepFocus = false) {
    if (dockFrame) cancelAnimationFrame(dockFrame);
    dockSurface?.classList.add('is-proximity-reset');
    dockFrame = 0;
    dockPointer = null;
    for (const { glyph } of dockCenters) glyph.style.transform = '';
    for (const wrap of dock?.children || []) {
      if (keepFocus !== true && wrap.querySelector('.dock-preview')?.contains(document.activeElement)) {
        wrap.querySelector('.dock-item').focus({ preventScroll: true });
      }
      if (keepFocus !== true || !wrap.contains(document.activeElement)) hideDockPreview(wrap);
    }
  }
  function cacheDockCenters() {
    resetDock(true);
    dockCenters = [...dockSurface.querySelectorAll('.dock-item, .dock-launcher-btn')].map(item => {
      const rect = item.getBoundingClientRect();
      return { glyph: item.querySelector('.dock-glyph, img'), center: rect.left + rect.width / 2 };
    }).filter(item => item.glyph);
    const preview = dock.querySelector('.is-previewing');
    if (preview) {
      if (compact.matches) {
        if (preview.contains(document.activeElement)) preview.querySelector('.dock-item').focus({ preventScroll: true });
        hideDockPreview(preview);
      } else showDockPreview(preview);
    }
  }
  function showDockPreview(wrap) {
    if (compact.matches || cancelDrag || !panel.hidden || byId('cmd-palette')?.open ||
        !byId('desk-context-menu').hidden || !byId('alt-tab-overlay').hidden || !wrap.classList.contains('is-running')) return;
    const preview = wrap.querySelector('.dock-preview');
    preview.style.setProperty('--preview-offset', '0px');
    const rect = preview.getBoundingClientRect();
    const offset = rect.left < 8 ? 8 - rect.left : rect.right > innerWidth - 8 ? innerWidth - 8 - rect.right : 0;
    preview.style.setProperty('--preview-offset', offset + 'px');
    preview.inert = false;
    wrap.classList.add('is-previewing');
  }
  function bindDockPreview(wrap) {
    wrap.querySelector('.dock-preview').inert = true;
    wrap.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      clearTimeout(dockPreviewTimers.get(wrap));
      dockPreviewTimers.set(wrap, setTimeout(() => { dockPreviewTimers.delete(wrap); showDockPreview(wrap); }, 180));
    });
    wrap.addEventListener('pointerleave', () => {
      if (!wrap.contains(document.activeElement)) hideDockPreview(wrap);
    });
    wrap.addEventListener('focusin', () => {
      clearTimeout(dockPreviewTimers.get(wrap));
      showDockPreview(wrap);
    });
    wrap.addEventListener('focusout', event => {
      if (!wrap.contains(event.relatedTarget)) hideDockPreview(wrap);
    });
  }
  dockSurface?.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.target.closest('.dock-preview')) return;
    if (compact.matches || event.pointerType === 'touch' || event.buttons ||
        cancelDrag || !panel.hidden || !byId('desk-context-menu').hidden || !byId('alt-tab-overlay').hidden ||
        byId('cmd-palette')?.open) return resetDock();
    dockSurface.classList.remove('is-proximity-reset');
    dockPointer = event.clientX;
    if (dockFrame) return;
    dockFrame = requestAnimationFrame(() => {
      dockFrame = 0;
      for (const { glyph, center } of dockCenters) {
        const weight = Math.max(0, 1 - Math.abs(dockPointer - center) / 92) ** 2;
        glyph.style.transform = 'translateY(' + (-2 * weight).toFixed(3) + 'px) scale(' + (1 + .1 * weight).toFixed(4) + ')';
      }
    });
  }, { passive: true });
  dockSurface?.addEventListener('pointerleave', () => resetDock(true));
  dockSurface?.addEventListener('pointercancel', resetDock);
  dockSurface?.addEventListener('focusout', event => {
    if (!dockSurface.contains(event.relatedTarget)) resetDock();
  });
  dockSurface?.addEventListener('pointerdown', () => resetDock(true));
  window.addEventListener('blur', resetDock);
  window.addEventListener('resize', cacheDockCenters);
  reducedMotion.addEventListener('change', resetDock);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetDock(); });
  document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') resetDock(); }, true);
  document.addEventListener('focusin', event => {
    if (event.target.closest('#cmd-palette, #desk-context-menu, #alt-tab-overlay')) leaveDrawers();
    if (event.target.closest('#cmd-palette')) resetDock();
  });
  window.addEventListener('pagehide', () => {
    resetDock();
    cancelMotion(shell);
    for (const { cue, timer } of arrivals.values()) { clearTimeout(timer); cue.remove(); }
    arrivals.clear();
  });
  if (window.ResizeObserver) new ResizeObserver(cacheDockCenters).observe(dockSurface);
  document.fonts?.ready.then(cacheDockCenters);
  cacheDockCenters();

  // Launcher tiles retain their own linear order.
  function savedOrder(key, defaults) {
    try {
      const saved = JSON.parse(read(key));
      if (Array.isArray(saved)) return [...new Set([...saved.filter(id => defaults.includes(id)), ...defaults])];
    } catch { /* A damaged preference cannot prevent app launch. */ }
    return defaults;
  }
  function bindTile(tile, host, storageKey) {
    let suppressClick = false;
    function reorder(target) {
      if (!target || tile === target || target.parentElement !== host) return;
      const items = [...host.children];
      if (items.indexOf(tile) < items.indexOf(target)) target.after(tile);
      else target.before(tile);
      tile.focus({ preventScroll: true });
      save(storageKey, JSON.stringify([...host.children].map(item => item.dataset.app)));
      const position = [...host.children].indexOf(tile) + 1;
      setText(byId('tarv-order-status'), tile.querySelector('strong').textContent + '，第 ' + position + ' 位');
      tile.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      springGlyph(tile);
    }
    tile.addEventListener('keydown', event => {
      const keys = ['ArrowLeft', 'ArrowRight'];
      if (!event.altKey || !keys.includes(event.key)) return;
      event.preventDefault();
      reorder(event.key === keys[0] ? tile.previousElementSibling : tile.nextElementSibling);
    });
    bindDrag(tile, () => {
      suppressClick = false;
      return {};
    }, (start, dx, dy, event) => {
      if (!start.moved && Math.hypot(dx, dy) <= 6) return;
      start.moved = true;
      tile.classList.add('is-dragging');
      const target = document.elementFromPoint?.(event.clientX, event.clientY)?.closest('.tarv-tile');
      if (target === start.target) return;
      start.target?.classList.remove('is-drop-target');
      start.target = target?.parentElement === host && target !== tile ? target : null;
      start.target?.classList.add('is-drop-target');
    }, (start, commit) => {
      tile.classList.remove('is-dragging');
      start.target?.classList.remove('is-drop-target');
      suppressClick = start.moved;
      if (commit && start.moved) reorder(start.target);
    });
    tile.addEventListener('click', event => {
      if (suppressClick && (event.detail || event.pointerType)) event.stopImmediatePropagation();
      suppressClick = false;
    }, true);
  }
  for (const key of savedOrder(orderKey, [...Object.keys(apps), 'command'])) {
    if (!grid) break;
    const command = key === 'command';
    const app = command ? { title: 'Command Palette', label: '全局命令' } : apps[key];
    const tile = button('tarv-tile sd-spotlight', '', () => {
      if (!command) return openApp(key);
      showLauncher(false);
      byId('cmd-trigger')?.click();
    });
    tile.dataset.spotlightCard = '';
    tile.dataset.app = key;
    if (!command) tile.dataset.openApp = key;
    tile.setAttribute('aria-keyshortcuts', 'Alt+ArrowLeft Alt+ArrowRight');
    tile.title = `${app.title} · Alt+← / → 调整顺序`;
    const icon = element('span', 'tarv-tile-icon tarv-icon');
    if (command) icon.append(chromeIcon('command'));
    else appGlyph(key, icon, 'tarv-app-logo');
    tile.append(icon, element('strong', '', app.label), element('small', '', app.title));
    bindTile(tile, grid, orderKey);
    grid.append(tile);
  }
  window.SDMotion?.bindSpotlights?.(shell);
  const icons = byId('desk-icons');
  const ICON_ORIGIN_X = 16, ICON_ORIGIN_Y = 66;
  const iconOriginY = () => autoHideDrawers() ? (stage.clientHeight >= 660 ? ICON_ORIGIN_Y : 20) : 16;
  const ICON_CELL_W = 100, ICON_CELL_H = 98;
  const ICON_W = 88, ICON_H = 86;
  const iconKeys = ['aplomb', 'terminal', 'reader', 'systems', 'studio'];
  const iconPositionKey = 'sod-desk-icons-pos-v1';
  const iconNodes = new Map();
  const renderedCells = new Map();
  const iconGhost = element('div', 'desk-icon-ghost');
  iconGhost.hidden = true;
  iconGhost.setAttribute('aria-hidden', 'true');
  icons?.append(iconGhost);
  const defaultIconPositions = () => Object.fromEntries(iconKeys.map((key, row) => [key, { col: 0, row }]));
  const cellKey = ({ col, row }) => col + ',' + row;
  const sameCell = (a, b) => a.col === b.col && a.row === b.row;
  let iconPositions = defaultIconPositions();
  try {
    const saved = JSON.parse(read(iconPositionKey));
    if (saved?.v === 1) {
      for (const key of iconKeys) {
        const cell = saved.positions?.[key];
        if (Number.isSafeInteger(cell?.col) && cell.col >= 0 && Number.isSafeInteger(cell.row) && cell.row >= 0) {
          iconPositions[key] = { col: cell.col, row: cell.row };
        }
      }
    }
  } catch { /* Keep default positions when storage is invalid. */ }
  function iconGridBounds() {
    const { w, h } = workArea();
    const bottomMargin = autoHideDrawers() ? hintClearance : 40;
    return {
      cols: Math.max(1, Math.floor((w - ICON_ORIGIN_X * 2 + ICON_CELL_W - ICON_W) / ICON_CELL_W)),
      rows: Math.max(1, Math.floor((h - iconOriginY() - bottomMargin + ICON_CELL_H - ICON_H) / ICON_CELL_H))
    };
  }
  function clampCell({ col, row }, { cols, rows } = iconGridBounds()) {
    return { col: clamp(col, 0, cols - 1), row: clamp(row, 0, rows - 1) };
  }
  function placeIcon(node, { col, row }) {
    node.style.left = (ICON_ORIGIN_X + col * ICON_CELL_W) + 'px';
    node.style.top = (iconOriginY() + row * ICON_CELL_H) + 'px';
  }
  function nearestFreeCell(target, occupied, { cols, rows }) {
    let nearest, distance = Infinity;
    // A nearest free cell cannot be more than one step per occupied cell away.
    const n = occupied.size;
    for (let row = Math.max(0, target.row - n); row <= Math.min(rows - 1, target.row + n); row++) {
      for (let col = Math.max(0, target.col - n); col <= Math.min(cols - 1, target.col + n); col++) {
        const cell = { col, row };
        const cost = ((col - target.col) * ICON_CELL_W) ** 2 + ((row - target.row) * ICON_CELL_H) ** 2;
        if (cost < distance && !occupied.has(cellKey(cell))) {
          nearest = cell;
          distance = cost;
        }
      }
    }
    return nearest;
  }
  function renderIcons() {
    if (compact.matches) return;
    const limits = iconGridBounds();
    const occupied = new Set();
    renderedCells.clear();
    function reserve(key, cell) {
      if (!cell || occupied.has(cellKey(cell))) return;
      occupied.add(cellKey(cell));
      renderedCells.set(key, cell);
    }
    // Reserve valid cells first so icons displaced by a resize cannot take them.
    for (const key of iconKeys) {
      const cell = iconPositions[key];
      if (sameCell(cell, clampCell(cell, limits))) reserve(key, cell);
    }
    for (const key of iconKeys) {
      if (!renderedCells.has(key)) reserve(key, nearestFreeCell(clampCell(iconPositions[key], limits), occupied, limits));
      const node = iconNodes.get(key), cell = renderedCells.get(key);
      if (!node) continue;
      node.hidden = !cell;
      if (cell) placeIcon(node, cell);
    }
  }
  function moveIcon(key, requested) {
    if (compact.matches || !requested) return;
    const from = renderedCells.get(key);
    if (!from) return;
    const target = clampCell(requested);
    // Commit repairs for duplicate cells while retaining off-screen preferences.
    for (const [other, cell] of renderedCells) {
      const saved = iconPositions[other];
      if (sameCell(saved, clampCell(saved))) iconPositions[other] = cell;
    }
    const occupant = [...renderedCells].find(([other, cell]) => other !== key && sameCell(cell, target));
    if (occupant) iconPositions[occupant[0]] = from;
    iconPositions[key] = target;
    renderIcons();
    save(iconPositionKey, JSON.stringify({ v: 1, positions: iconPositions }));
  }
  function resetIcons() {
    cancelDrag?.();
    iconPositions = defaultIconPositions();
    try { localStorage.removeItem(iconPositionKey); } catch { /* Defaults remain in effect for this page. */ }
    renderIcons();
  }
  function selectIcon(selected) {
    for (const icon of iconNodes.values()) {
      icon.classList.toggle('is-selected', icon === selected);
      icon.setAttribute('aria-pressed', String(icon === selected));
    }
  }
  const arrowSteps = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  for (const key of iconKeys) {
    if (!icons) break;
    const app = apps[key];
    const icon = button('desk-icon-item', '', () => selectIcon(icon));
    icon.dataset.app = icon.dataset.desktopIcon = key;
    icon.title = app.title + ' · 双击打开 · 拖拽可自由摆放 · Alt+方向键微调';
    icon.setAttribute('aria-pressed', 'false');
    icon.append(appGlyph(key, element('span', 'desk-icon-glyph'), 'desk-app-logo', 32), element('span', 'desk-icon-name', app.label));
    let suppressClick = false;
    icon.addEventListener('click', event => {
      if (suppressClick && (event.detail || event.pointerType)) event.stopImmediatePropagation();
    }, true);
    icon.addEventListener('dblclick', () => { if (!suppressClick) { openApp(key); springGlyph(icon); } });
    icon.addEventListener('keydown', event => {
      cancelMotion(icon);
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) { openApp(key); springGlyph(icon); }
      } else if (event.altKey && Object.hasOwn(arrowSteps, event.key) && renderedCells.has(key)) {
        event.preventDefault();
        const [dx, dy] = arrowSteps[event.key];
        const { col, row } = renderedCells.get(key);
        moveIcon(key, { col: col + dx, row: row + dy });
      }
    });
    bindDrag(icon, event => {
      if (compact.matches) return;
      suppressClick = false;
      const rect = icon.getBoundingClientRect();
      const area = stage.getBoundingClientRect();
      return { x: rect.left - area.left, y: rect.top - area.top, touch: event.pointerType === 'touch' };
    }, (start, dx, dy) => {
      if (!start.moved && Math.hypot(dx, dy) <= 6) return;
      if (!start.moved) {
        start.moved = true;
        icon.classList.add('is-dragging');
        icon.style.left = start.x + 'px';
        icon.style.top = start.y + 'px';
      }
      icon.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
      start.target = clampCell({
        col: Math.round((start.x + dx - ICON_ORIGIN_X) / ICON_CELL_W),
        row: Math.round((start.y + dy - iconOriginY()) / ICON_CELL_H)
      });
      placeIcon(iconGhost, start.target);
      iconGhost.hidden = false;
    }, (start, commit) => {
      icon.classList.remove('is-dragging');
      icon.style.transform = '';
      iconGhost.hidden = true;
      suppressClick = start.moved || start.touch;
      if (commit && start.moved) { moveIcon(key, start.target); springGlyph(icon); }
      else if (start.moved) renderIcons();
      else if (commit && start.touch) {
        selectIcon(icon);
        openApp(key);
      }
    });
    iconNodes.set(key, icon);
    icons.append(icon);
  }

  const menu = byId('desk-context-menu');
  const contextActions = {
    'open-launcher': () => showLauncher(true),
    'open-terminal': () => openApp('terminal'),
    'open-reader': () => openApp('reader', { newWindow: true }),
    'center-active': centerActive,
    'split-dual': splitDual,
    'tile-grid': tileGrid,
    'reset-layout': resetLayout,
    'reset-icons': resetIcons,
    'toggle-desktop': toggleDesktop,
    'switch-window': () => { if (windows.size) cycleSwitcher(false); },
    'next-wallpaper': () => setWallpaper(wallpapers[(wallpapers.indexOf(document.body.dataset.wallpaper) + 1) % wallpapers.length]),
    'toggle-theme': () => window.SodTheme?.toggle?.(),
    'open-studio': () => openApp('studio')
  };
  let menuFocus;
  function closeMenu() {
    if (!menu || menu.hidden) return;
    const restoreFocus = menu.contains(document.activeElement);
    cancelMotion(menu);
    menu.hidden = true;
    if (restoreFocus) (menuFocus?.isConnected && menuFocus !== document.body && !menuFocus.closest('[hidden], [inert]') ? menuFocus : launcher)?.focus({ preventScroll: true });
  }
  shell.addEventListener('contextmenu', event => {
    if (!menu || event.target.closest('.os-window, .desk-capsule, .tarv-dock, .tarv-panel-card, .desk-widget, input, textarea')) return;
    event.preventDefault();
    showLauncher(false);
    closeSwitcher();
    resetDock();
    if (menu.hidden) menuFocus = document.activeElement;
    menu.scrollTop = 0;
    menu.hidden = false;
    menu.style.left = `${clamp(event.clientX, 8, Math.max(8, innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${clamp(event.clientY, 8, Math.max(8, innerHeight - menu.offsetHeight - 8))}px`;
    menu.querySelector('[data-ctx-action]')?.focus({ preventScroll: true });
  });
  menu?.addEventListener('click', event => {
    const action = event.target.closest('[data-ctx-action]')?.dataset.ctxAction;
    if (!Object.hasOwn(contextActions, action)) return;
    closeMenu();
    contextActions[action]();
  });
  menu?.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
    items[next]?.focus({ preventScroll: true });
    items[next]?.scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('pointerdown', event => {
    if (!menu?.contains(event.target)) closeMenu();
    if (!icons?.contains(event.target)) selectIcon(null);
  }, true);
  document.addEventListener('click', event => { if (!menu?.contains(event.target)) closeMenu(); });
  window.addEventListener('scroll', event => {
    if (event.target !== menu) closeMenu();
  }, true);
  window.addEventListener('resize', closeMenu);
  menu?.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) queueMicrotask(closeMenu);
  });
  window.addEventListener('blur', closeMenu);

  // Freeze MRU order until Alt is released. Cycling alone never changes focus or z.
  const overlay = byId('alt-tab-overlay');
  const switchList = byId('alt-tab-list');
  let switchIndex = -1;
  function closeSwitcher(id) {
    const restoreFocus = overlay?.contains(document.activeElement);
    if (overlay) { cancelMotion(overlay); overlay.hidden = true; }
    switchIndex = -1;
    if (windows.has(id)) focusWindow(id);
    else if (restoreFocus) focusWindow(activeId);
  }
  function cycleSwitcher(backward) {
    if (switchIndex < 0) {
      closeMenu();
      showLauncher(false);
      resetDock();
      const ordered = [...windows.values()].sort((a, b) => b.z - a.z);
      switchList.replaceChildren(...ordered.map(win => {
        const item = button('alt-tab-item', '', () => closeSwitcher(win.id));
        item.dataset.winId = win.id;
        item.append(appGlyph(win.app, element('span', 'alt-tab-code'), 'win-app-logo', 18), element('strong', 'alt-tab-title', win.title),
          element('small', 'alt-tab-state', win.minimized ? 'MINIMIZED' : win.id === activeId ? 'CURRENT' : 'RUNNING'),
          element('span', 'alt-tab-candidate', 'SELECTED'));
        return item;
      }));
      overlay.hidden = false;
      switchIndex = activeId || backward ? 0 : ordered.length - 1;
    }
    const items = [...switchList.children];
    switchIndex = (switchIndex + (backward ? -1 : 1) + items.length) % items.length;
    items.forEach((item, index) => {
      item.classList.toggle('is-selected', index === switchIndex);
      item.setAttribute('aria-pressed', String(index === switchIndex));
    });
    items[switchIndex]?.focus({ preventScroll: true });
    items[switchIndex]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  document.addEventListener('keyup', event => {
    if (event.key === 'Alt' && switchIndex >= 0) closeSwitcher(switchList?.children[switchIndex]?.dataset.winId);
  });
  window.addEventListener('blur', () => closeSwitcher());
  overlay?.addEventListener('click', event => { if (event.target === overlay) closeSwitcher(); });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || byId('cmd-palette')?.open) return;
    if (event.key === 'Escape' && (switchIndex >= 0 || menu?.hidden === false || panel?.hidden === false)) {
      event.preventDefault();
      closeSwitcher();
      closeMenu();
      showLauncher(false);
      return;
    }
    if (!event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Tab' && !compact.matches && windows.size && overlay && switchList) {
      event.preventDefault();
      cycleSwitcher(event.shiftKey);
      return;
    }
    if (event.repeat || event.shiftKey || switchIndex >= 0) return;
    if (event.code === 'KeyV' || event.key.toLowerCase() === 'v') {
      event.preventDefault();
      closeMenu();
      showLauncher(panel?.hidden);
      return;
    }
    if (panel?.hidden === false) return;
    const action = { c: centerActive, d: splitDual, g: tileGrid }[event.key.toLowerCase()];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  const fullscreen = byId('fullscreen-toggle');
  function syncFullscreen() {
    if (!fullscreen) return;
    const on = !!document.fullscreenElement;
    pressed(fullscreen, on);
    fullscreen.title = on ? '退出全屏显示' : '切换全屏显示';
    fullscreen.setAttribute('aria-label', fullscreen.title);
  }
  fullscreen?.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      syncFullscreen();
    } catch { fullscreen.title = '当前环境无法切换全屏'; }
  });
  document.addEventListener('fullscreenchange', syncFullscreen);
  syncFullscreen();
  function tick() {
    const time = new Date();
    setText(byId('desk-clock'), [time.getHours(), time.getMinutes(), time.getSeconds()].map(pad).join(':'));
  }
  tick();
  setInterval(tick, 1000);
  function parallax(x, y) {
    shell.style.setProperty('--px', x.toFixed(3));
    shell.style.setProperty('--py', y.toFixed(3));
  }
  shell.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch' || event.buttons) return;
    parallax((event.clientX / innerWidth - .5) * 2, (event.clientY / innerHeight - .5) * 2);
  }, { passive: true });
  shell.addEventListener('pointerleave', () => parallax(0, 0));
  reducedMotion.addEventListener('change', () => parallax(0, 0));
  compact.addEventListener('change', resizeStage);
  hoverFine.addEventListener('change', resizeStage);
  if (window.ResizeObserver) new ResizeObserver(resizeStage).observe(stage);
  else window.addEventListener('resize', resizeStage);
  resizeStage();
  window.SodDesk = { openApp, centerActive, splitDual, tileGrid, setWallpaper, toggleDesktop, resetLayout, resetIcons };
  restoreLayout();
  syncTheme();
})();
