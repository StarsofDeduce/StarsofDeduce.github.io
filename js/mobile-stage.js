(() => {
  'use strict';

  const devices = new Map([
    ['iphone', [393, 852]], ['android', [412, 915]], ['se', [375, 667]]
  ]);
  // This map is also the complete enum of permitted article origins.
  const routes = new Map([
    ['overview', './#overview'], ['intel', './#intel'], ['systems', './#systems'],
    ['lab', './#lab'], ['identity', './#identity'],
    ['post', './post.html?id=aplomb-window-centering&from=overview'], ['desk', './desk.html']
  ]);
  const base = new URL('./', location.href);
  const params = new URLSearchParams(location.search);
  const byId = id => document.getElementById(id);
  const stage = document.querySelector('.mobile-stage');
  if (!stage) return;
  const bay = byId('stage-bay');
  const chassis = stage.querySelector('.stage-chassis');
  const screen = byId('stage-screen');
  const rotate = byId('stage-rotate');
  const open = byId('stage-open');
  const direct = byId('stage-direct');
  const deviceButtons = stage.querySelectorAll('[data-stage-device]');
  const routeButtons = stage.querySelectorAll('[data-stage-route]');
  const themeButtons = stage.querySelectorAll('[data-stage-theme]');
  const narrow = matchMedia('(max-width: 860px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let device = devices.has(params.get('device')) ? params.get('device') : 'iphone';
  let route = routes.has(params.get('route')) ? params.get('route') : 'overview';
  let currentPath = routes.get(route);
  let landscape = params.get('orientation') === 'landscape';
  let frame = null;
  let observer = null;
  let childCleanup = () => {};
  let syncingTheme = false;
  let cueTimer;
  let lastScale = 0;

  function mark(buttons, property, active) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset[property] === active)));
  }
  function rememberSelection() {
    const url = new URL(location.href);
    url.searchParams.set('device', device);
    url.searchParams.set('route', route);
    url.searchParams.set('orientation', landscape ? 'landscape' : 'portrait');
    history.replaceState(history.state, '', url);
  }
  function registrationCue() {
    clearTimeout(cueTimer);
    bay.classList.remove('is-registering');
    if (reduced.matches || !frame || document.hidden) return;
    void bay.offsetWidth;
    bay.classList.add('is-registering');
    cueTimer = setTimeout(() => bay.classList.remove('is-registering'), 160);
  }
  function fitFrame() {
    if (!frame || !bay.clientWidth || !bay.clientHeight) return;
    const scale = Math.min(1, bay.clientWidth / chassis.offsetWidth, bay.clientHeight / chassis.offsetHeight);
    if (scale === lastScale) return;
    lastScale = scale;
    stage.style.setProperty('--frame-scale', String(scale));
    byId('stage-scale').textContent = 'SCALE ' + Math.round(scale * 100) + '%';
  }
  function sizeDevice() {
    const [w, h] = devices.get(device);
    const [width, height] = landscape ? [h, w] : [w, h];
    stage.classList.toggle('is-landscape', landscape);
    stage.style.setProperty('--frame-w', width + 'px');
    stage.style.setProperty('--frame-h', height + 'px');
    byId('stage-viewport').textContent = width + ' × ' + height + ' CSS px';
    rotate.setAttribute('aria-pressed', String(landscape));
    rotate.title = landscape ? '切换至竖屏' : '切换至横屏';
    rotate.setAttribute('aria-label', rotate.title);
    mark(deviceButtons, 'stageDevice', device);
    const name = stage.querySelector('[data-stage-device][aria-pressed="true"]').firstChild.textContent.trim();
    byId('stage-preset').textContent = name + (landscape ? ' / LANDSCAPE' : ' / PORTRAIT');
    fitFrame();
  }
  function showRoute(key, path) {
    // Invalid navigation must never replace the last validated direct destination.
    if (!routes.has(key) || !path) {
      byId('stage-route').textContent = '非预览页面 · 返回预设继续';
      mark(routeButtons, 'stageRoute', null);
      return;
    }
    route = key;
    currentPath = path;
    rememberSelection();
    mark(routeButtons, 'stageRoute', key);
    byId('stage-route').textContent = path;
    open.setAttribute('href', path);
    direct.setAttribute('href', path);
  }
  function validateRoute(current) {
    const url = new URL(current.href);
    if (url.origin !== base.origin || url.username || url.password) return null;
    const relative = url.pathname.slice(base.pathname.length);
    if (!url.pathname.startsWith(base.pathname)) return null;
    if ((relative === '' || relative === 'index.html') && !url.search) {
      const key = url.hash.slice(1) || 'overview';
      if (routes.has(key) && key !== 'post' && key !== 'desk') return [key, routes.get(key)];
    }
    if (relative === 'desk.html' && !url.search && !url.hash) return ['desk', routes.get('desk')];
    if (relative !== 'post.html') return null;
    const entries = [...url.searchParams];
    const id = url.searchParams.get('id');
    const origin = url.searchParams.get('from');
    if (!id || !/^[a-z0-9_-]+$/i.test(id) || (origin !== null && !routes.has(origin)) ||
        entries.some(([key]) => key !== 'id' && key !== 'from') ||
        url.searchParams.getAll('id').length !== 1 || url.searchParams.getAll('from').length > 1 ||
        (url.hash && !/^#section-\d+$/.test(url.hash))) return null;
    return ['post', './post.html' + url.search + url.hash];
  }
  function readFrameRoute() {
    if (!frame) return;
    try {
      const match = validateRoute(frame.contentWindow.location);
      showRoute(...(match || [null, null]));
    } catch { showRoute(null, null); }
  }
  function navigate(key) {
    if (!routes.has(key)) return;
    showRoute(key, routes.get(key));
    if (frame) frame.setAttribute('src', currentPath);
  }
  function syncTheme(source) {
    if (!source || syncingTheme) return;
    syncingTheme = true;
    try {
      const theme = source.get();
      const variant = source.getVariant() === 'titanium' ? 'titanium' : 'obsidian';
      let preview;
      try { preview = frame?.contentWindow?.SodTheme; } catch { /* A nonlocal page cannot control the parent. */ }
      for (const api of [window.SodTheme, preview]) {
        if (!api) continue;
        if (api.getVariant() !== variant) api.setVariant(variant, theme === 'dark');
        if (api.get() !== theme) api.set(theme);
      }
      mark(themeButtons, 'stageTheme', theme === 'dark' ? variant : 'light');
    } finally { syncingTheme = false; }
  }
  function frameLoaded(event) {
    if (event.currentTarget !== frame) return;
    childCleanup();
    childCleanup = () => {};
    if (!frame) return;
    readFrameRoute();
    try {
      const child = frame.contentWindow;
      if (child.location.origin !== base.origin) return;
      syncTheme(window.SodTheme);
      const unsubscribe = child.SodTheme?.subscribe(() => syncTheme(child.SodTheme));
      const listeners = [[child.document, 'sod:viewchange'], [child.document, 'sod:readerchange'],
        [child, 'hashchange'], [child, 'popstate']];
      if (child.navigation) listeners.push([child.navigation, 'currententrychange']);
      listeners.forEach(([target, type]) => target.addEventListener(type, readFrameRoute));
      childCleanup = () => {
        unsubscribe?.();
        listeners.forEach(([target, type]) => target.removeEventListener(type, readFrameRoute));
      };
    } catch { /* Unrecognized frame locations stay outside the route allowlist. */ }
  }
  function mount() {
    if (frame || narrow.matches) return;
    frame = screen.content.querySelector('iframe').cloneNode(false);
    frame.addEventListener('load', frameLoaded);
    frame.setAttribute('src', currentPath);
    chassis.append(frame);
    sizeDevice();
    if (window.ResizeObserver) {
      observer = new ResizeObserver(fitFrame);
      observer.observe(bay);
    } else window.addEventListener('resize', fitFrame);
  }
  function unmount(event) {
    const active = document.activeElement;
    if (event?.type !== 'pagehide' && (active === document.body || active === frame ||
        active?.closest('.stage-board, .stage-group'))) {
      direct.focus({ preventScroll: true });
      direct.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    childCleanup();
    childCleanup = () => {};
    observer?.disconnect();
    observer = null;
    lastScale = 0;
    window.removeEventListener('resize', fitFrame);
    if (frame) {
      frame.removeEventListener('load', frameLoaded);
      frame.remove();
      frame = null;
    }
    clearTimeout(cueTimer);
    bay.classList.remove('is-registering');
    byId('stage-scale').textContent = 'PREVIEW SUSPENDED';
  }
  deviceButtons.forEach(button => button.addEventListener('click', () => {
    if (!devices.has(button.dataset.stageDevice) || device === button.dataset.stageDevice) return;
    device = button.dataset.stageDevice;
    sizeDevice();
    rememberSelection();
    registrationCue();
  }));
  rotate.addEventListener('click', () => {
    landscape = !landscape;
    sizeDevice();
    rememberSelection();
    registrationCue();
  });
  routeButtons.forEach(button => button.addEventListener('click', () => navigate(button.dataset.stageRoute)));
  byId('stage-refresh').addEventListener('click', () => {
    // Reload only the last validated route, including the current article and anchor.
    if (!frame) return;
    try {
      if (frame.contentWindow.location.href === new URL(currentPath, base).href) {
        frame.contentWindow.location.reload();
        return;
      }
    } catch { /* Reload only a validated, local destination. */ }
    frame.setAttribute('src', currentPath);
  });
  themeButtons.forEach(button => button.addEventListener('click', () => {
    const selection = button.dataset.stageTheme;
    if (selection === 'light') window.SodTheme?.set('light');
    else if (selection === 'obsidian' || selection === 'titanium') window.SodTheme?.setVariant(selection, true);
  }));
  window.SodTheme?.subscribe(() => syncTheme(window.SodTheme));
  narrow.addEventListener('change', () => narrow.matches ? unmount() : mount());
  reduced.addEventListener('change', () => {
    clearTimeout(cueTimer);
    bay.classList.remove('is-registering');
  });
  window.addEventListener('pagehide', unmount);
  window.addEventListener('pageshow', mount);
  showRoute(route, currentPath);
  sizeDevice();
  syncTheme(window.SodTheme);
  if (narrow.matches) unmount();
  else mount();
})();
