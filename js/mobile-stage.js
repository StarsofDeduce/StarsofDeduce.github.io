(() => {
  'use strict';

  const devices = new Map([
    ['iphone', [393, 852]],
    ['android', [412, 915]],
    ['se', [375, 667]]
  ]);
  // Only these local presets can become iframe sources, never a query string value.
  const routes = new Map([
    ['overview', './#overview'],
    ['intel', './#intel'],
    ['post', './post.html?id=aplomb-window-centering&from=overview'],
    ['systems', './#systems'],
    ['lab', './#lab'],
    ['desk', './desk.html']
  ]);
  const base = new URL('./', location.href);
  const params = new URLSearchParams(location.search);
  const byId = id => document.getElementById(id);
  const stage = document.querySelector('.mobile-stage');
  const bay = byId('stage-bay');
  const chassis = stage.querySelector('.stage-chassis');
  const screen = byId('stage-screen');
  const frame = screen.content.querySelector('iframe');
  const rotate = byId('stage-rotate');
  const open = byId('stage-open');
  const deviceButtons = stage.querySelectorAll('[data-stage-device]');
  const routeButtons = stage.querySelectorAll('[data-stage-route]');
  const themeButtons = stage.querySelectorAll('[data-stage-theme]');
  let device = devices.has(params.get('device')) ? params.get('device') : 'iphone';
  let route = routes.has(params.get('route')) ? params.get('route') : 'overview';
  let landscape = false;

  function mark(buttons, property, active) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset[property] === active)));
  }

  function rememberSelection() {
    const url = new URL(location.href);
    url.searchParams.set('device', device);
    url.searchParams.set('route', route);
    history.replaceState(history.state, '', url);
  }

  function fitFrame() {
    if (!bay.clientWidth || !bay.clientHeight) return;
    // offsetWidth / offsetHeight include the hardware rim but not its transform.
    const scale = Math.min(1, bay.clientWidth / chassis.offsetWidth, bay.clientHeight / chassis.offsetHeight);
    stage.style.setProperty('--frame-scale', String(scale));
    byId('stage-scale').textContent = `SCALE ${Math.round(scale * 100)}%`;
  }

  function sizeDevice() {
    const [w, h] = devices.get(device);
    const [width, height] = landscape ? [h, w] : [w, h];
    stage.classList.toggle('is-landscape', landscape);
    stage.style.setProperty('--frame-w', `${width}px`);
    stage.style.setProperty('--frame-h', `${height}px`);
    byId('stage-viewport').textContent = `${width} × ${height} CSS px`;
    rotate.setAttribute('aria-pressed', String(landscape));
    rotate.title = landscape ? '切换至竖屏' : '切换至横屏';
    mark(deviceButtons, 'stageDevice', device);
    fitFrame();
  }

  function showRoute(key, path) {
    if (key && key !== route) {
      route = key;
      rememberSelection();
    }
    mark(routeButtons, 'stageRoute', key);
    byId('stage-route').textContent = path || '非预览页面';
    if (path) open.setAttribute('href', path);
    else open.removeAttribute('href');
  }

  function readFrameRoute() {
    const current = frame.contentDocument?.location;
    if (!current || current.origin !== base.origin || !current.pathname.startsWith(base.pathname)) {
      return showRoute(null, null);
    }
    const path = `./${current.pathname.slice(base.pathname.length)}${current.search}${current.hash}`;
    for (const [key, preset] of routes) {
      if (preset === path) return showRoute(key, path);
    }
    // The live site also links to individual articles, TOC anchors and the profile.
    if (/^\.\/post\.html\?id=[a-z0-9_-]+(?:&from=(?:overview|intel))?(?:#section-\d+)?$/i.test(path)) {
      return showRoute('post', path);
    }
    showRoute(null, path === './#identity' ? path : null);
  }

  function navigate(key) {
    if (!routes.has(key)) return;
    const path = routes.get(key);
    showRoute(key, path);
    frame.setAttribute('src', path);
  }

  // Apply changes in both directions, even if shared storage is unavailable.
  function syncTheme(source) {
    const theme = source.get();
    const variant = source.getVariant() === 'titanium' ? 'titanium' : 'obsidian';
    const preview = frame.contentDocument && frame.contentWindow?.SodTheme;
    for (const api of [window.SodTheme, preview]) {
      if (!api) continue;
      if (api.getVariant() !== variant) api.setVariant(variant, theme === 'dark');
      if (api.get() !== theme) api.set(theme);
    }
    mark(themeButtons, 'stageTheme', theme === 'dark' ? variant : 'light');
  }

  frame.addEventListener('load', () => {
    readFrameRoute();
    if (!frame.contentDocument) return;
    const child = frame.contentWindow;
    syncTheme(window.SodTheme);
    child.SodTheme?.subscribe(() => syncTheme(child.SodTheme));
    child.document.addEventListener('sod:viewchange', readFrameRoute);
    child.addEventListener('hashchange', readFrameRoute);
    child.addEventListener('popstate', readFrameRoute);
    // TOC jumps use history.pushState rather than native hash navigation.
    child.navigation?.addEventListener('currententrychange', readFrameRoute);
  });

  deviceButtons.forEach(button => button.addEventListener('click', () => {
    if (!devices.has(button.dataset.stageDevice)) return;
    device = button.dataset.stageDevice;
    sizeDevice();
    rememberSelection();
  }));
  rotate.addEventListener('click', () => {
    landscape = !landscape;
    sizeDevice();
  });
  routeButtons.forEach(button => button.addEventListener('click', () => navigate(button.dataset.stageRoute)));
  byId('stage-refresh').addEventListener('click', () => {
    if (frame.contentDocument && open.hasAttribute('href')) frame.contentWindow.location.reload();
    else navigate(route);
  });
  themeButtons.forEach(button => button.addEventListener('click', () => {
    const selection = button.dataset.stageTheme;
    if (selection === 'light') window.SodTheme.set('light');
    else if (selection === 'obsidian' || selection === 'titanium') window.SodTheme.setVariant(selection, true);
  }));
  window.SodTheme.subscribe(() => syncTheme(window.SodTheme));
  syncTheme(window.SodTheme);

  // Keep the nested site inert when this page is opened directly on a phone.
  function mount() {
    navigate(route);
    screen.replaceWith(frame);
    sizeDevice();
    new ResizeObserver(fitFrame).observe(bay);
  }
  const narrow = matchMedia('(max-width: 860px)');
  if (narrow.matches) narrow.addEventListener('change', mount, { once: true });
  else mount();
})();
