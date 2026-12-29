(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const grid = byId('systems-grid');
  const drawer = byId('system-drawer');
  const canvas = byId('systems-topology');
  const nodeList = byId('topology-nodes');
  if (!grid || !drawer || !canvas || !nodeList) return;

  const panel = grid.closest('[data-panel]');
  const filterRail = byId('systems-filters');
  const filters = [...filterRail.querySelectorAll('[data-layer]')];
  const count = byId('topology-count') || document.querySelector('.topology-stage .instrument-label span');
  const pad = value => String(value).padStart(2, '0');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px)');
  const classicDesktop = () => desktop.matches && document.body.classList.contains('classic-page');
  const ring = 'a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0';
  const emblems = new Map([
    ['aplomb', 'M12 2L21 7V17L12 22L3 17V7Z M12 2V7M12 17V22M3 12H7M17 12H21M9 9H15V15H9Z'],
    ['tar-v', 'M8 3H16L22 10L18 20L12 22L6 20L2 10Z M2 10H22M8 3L6 10L12 22L18 10L16 3M6 10L12 3L18 10'],
    ['windhawk', 'M7 3H3v12h3M17 3h4v12h-3M11 8H8v13h3v-3M13 8h3v13h-3v-3'],
    ['publishing-node', `M6 15l4.5-7m3 0 4.5 7M2 17${ring}M9.5 6${ring}M17 17${ring}`],
    ['project-criterion', `M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM9.5 11${ring}M12 6.5v2m0 5v2M7.5 11h2m5 0h2`],
    ['skill-library', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z']
  ]);
  let projects = new Map();
  let layer = 'all';
  let hovered, focused, highlighted;

  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function link(text, href, className) {
    const el = element('a', text, className);
    el.href = href;
    return el;
  }

  function repositoryLink(project) {
    let url;
    try { url = new URL(project.repository); } catch { return null; }
    if (url.protocol !== 'https:' || url.host !== 'github.com' || url.username || url.password ||
        url.search || url.hash || !/^\/[\w.-]+\/[\w.-]+\/?$/.test(url.pathname)) return null;
    const repo = link('GitHub ↗', project.repository, 'action-button');
    repo.target = '_blank';
    repo.rel = 'noopener noreferrer';
    repo.setAttribute('aria-label', `${project.name} · GitHub 仓库`);
    return repo;
  }

  function inspectButton(project) {
    const button = element('button', '检视架构', 'action-button action-primary');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', drawer.id);
    button.setAttribute('aria-label', `检视架构 · ${project.name}`);
    return button;
  }

  function prependEmblem(title, id) {
    const d = emblems.get(id);
    if (!d) return;
    const ns = panel.querySelector('.topology-fallback').namespaceURI;
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'system-emblem');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'bevel');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    title.prepend(svg);
  }

  function renderCard(project) {
    const card = element('article', null, 'system-card sd-spotlight');
    card.dataset.spotlightCard = '';
    const meta = element('div', null, 'system-meta');
    meta.append(element('span', `${project.code} / ${project.layerLabel}`), element('span', project.status, 'system-status'));
    const title = element('h3', project.name);
    if (/^\.\/[\w./-]+\.(png|webp|svg)$/i.test(project.icon)) {
      const icon = element('img');
      icon.alt = '';
      icon.src = project.icon;
      title.prepend(icon);
    } else {
      prependEmblem(title, project.id);
    }
    const subtitle = element('small', project.subtitle, 'system-subtitle');
    const metrics = element('div', null, 'system-stack system-metrics');
    project.metrics.slice(0, 2).forEach(({ label, value }) => {
      const chip = element('span', `${label.split('（')[0]} · ${value}`);
      chip.title = `${label}：${value}`;
      metrics.append(chip);
    });
    const stack = element('div', null, 'system-stack');
    stack.append(...project.stack.map(tag => element('span', tag)));
    const actions = element('div', null, 'system-actions');
    actions.append(inspectButton(project), repositoryLink(project) || link('读取档案 →', '#intel', 'action-button'));
    card.append(meta, title, subtitle, element('p', project.summary), metrics, stack, actions);
    return wireProject(card, project);
  }

  function renderNode(node, project) {
    const button = element('button', null, 'topology-node');
    button.type = 'button';
    button.style.setProperty('--x', `${node.x}%`);
    button.style.setProperty('--y', `${node.y}%`);
    button.title = `${node.label} · ${project.subtitle}`;
    button.setAttribute('aria-label', `${project.code} · ${project.name} · ${project.layerLabel}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', drawer.id);
    // Keep the middle lanes free for wiring and telemetry labels.
    const label = element('span');
    label.style.left = '50%';
    label.style.right = 'auto';
    label.style.textAlign = 'center';
    if (node.y < 50) {
      label.style.top = 'auto';
      label.style.bottom = '92%';
    } else {
      label.style.top = '92%';
    }
    const caption = element('small', `${project.code} · ${project.layerLabel}`);
    caption.style.color = 'var(--muted)';
    const name = element('strong', project.name);
    name.style.display = 'block';
    label.append(name, caption);
    button.append(label);
    return wireProject(button, project);
  }

  function wireProject(el, project) {
    const id = project.id;
    el.dataset.system = id;
    el.dataset.layer = project.layer;
    const role = project.layer === 'desktop' ? '--sd-pin' : ['interface', 'cloud'].includes(project.layer) ? '--sd-edge' : '--sd-action';
    el.style.setProperty('--accent', `var(${role}, var(--blue-dark))`);
    if (el.classList.contains('system-card')) {
      el.style.cursor = 'pointer';
      el.tabIndex = -1;
    } else {
      el.style.transition = 'opacity .22s';
    }
    el.addEventListener('pointerenter', () => { hovered = id; highlight(id, true); });
    el.addEventListener('pointerleave', () => {
      hovered = null;
      if (!drawer.open) highlight(focused);
    });
    el.addEventListener('focusin', () => {
      const entering = focused !== id && !drawerOrigin;
      focused = id;
      highlight(id, entering);
    });
    el.addEventListener('focusout', event => {
      if (el.contains(event.relatedTarget)) return;
      focused = null;
      if (!drawer.open) highlight(hovered);
    });
    el.addEventListener('click', event => {
      if (!event.target.closest('a, [data-jump]')) openDrawer(id, event.target.closest('button') || el);
    });
    return el;
  }

  function highlight(id, trace = false) {
    if (id !== highlighted) traceStart = 0;
    highlighted = id;
    for (const el of panel.querySelectorAll('[data-system]')) {
      const active = el.dataset.system === id;
      const matches = layer === 'all' || el.dataset.layer === layer;
      el.classList.toggle('is-highlighted', active);
      if (el.classList.contains('system-card')) {
        el.hidden = !matches;
        el.style.borderColor = active ? 'var(--accent, var(--cyan))' : '';
      } else {
        el.classList.toggle('is-active', active);
        el.classList.toggle('is-dimmed', !matches);
        el.style.opacity = matches || active ? '1' : '.32';
      }
    }
    updateRoutes();
    if (trace && id && !motion.matches && !document.hidden) { traceStart = performance.now(); requestDraw(); }
  }

  let stopReveal;
  function cancelLayerReveal() {
    if (!stopReveal) return;
    stopReveal();
    stopReveal = null;
    // Cancelled stagger effects retain their pose for a reversal. Cards that
    // leave the grid or cross the desktop breakpoint have no successor.
    for (const card of grid.querySelectorAll('.system-card.sd-revealing')) {
      if (!card.hidden && classicDesktop() && !motion.matches) continue;
      card.classList.remove('sd-revealing');
      card.style.removeProperty('transform');
      card.style.removeProperty('opacity');
      card.style.removeProperty('--sd-arrival');
    }
  }

  function filterLayer(name) {
    if (!filters.some(button => button.dataset.layer === name)) return;
    const changed = layer !== name;
    layer = name;
    filters.forEach(button => {
      const active = button.dataset.layer === layer;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    highlight(hovered || focused);
    if (!changed || !classicDesktop()) return;
    cancelLayerReveal();
    if (!motion.matches && panel.classList.contains('is-active')) {
      stopReveal = window.SDMotion?.revealStagger?.(grid.querySelectorAll('.system-card:not([hidden])'), {
        distance: 10, duration: 220, stagger: 28
      });
    }
  }

  function syncFilters(records) {
    for (const { layer, layerLabel } of records) {
      if (filters.some(button => button.dataset.layer === layer)) continue;
      const button = element('button', layerLabel, 'filter-pill');
      button.type = 'button';
      button.dataset.layer = layer;
      filterRail.append(button);
      filters.push(button);
    }
    const counts = new Map([['all', records.length]]);
    for (const item of records) counts.set(item.layer, (counts.get(item.layer) || 0) + 1);
    for (const button of filters) {
      button.dataset.layerCount = pad(counts.get(button.dataset.layer) || 0);
    }
  }

  function navigate(view) {
    if (window.SodSite?.setView) return window.SodSite.setView(view);
    location.hash = view;
  }

  function focusProject(id) {
    const project = projects.get(id);
    if (!project) return;
    if (!panel.classList.contains('is-active')) {
      const transition = navigate('systems');
      if (classicDesktop() && transition?.then) {
        transition.then(() => { if (panel.classList.contains('is-active')) focusProject(id); });
        return;
      }
    }
    if (layer !== 'all' && layer !== project.layer) filterLayer('all');
    const node = [...nodeList.children].find(el => el.dataset.system === id);
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: 'nearest', behavior: motion.matches ? 'instant' : 'smooth' });
  }

  // Inspector: preserve native modal focus trapping, Escape and return focus.
  function populateDrawer(project) {
    const { name, code, layerLabel, status, version, summary, stack, metrics, problem, architecture, hotkeys } = project;
    drawer.dataset.system = project.id;
    byId('drawer-meta').textContent = [code, layerLabel, status, version === '—' ? '' : version].filter(Boolean).join(' · ');
    byId('drawer-title').textContent = name;
    const key = drawer.querySelector('.drawer-header .micro-label');
    key.replaceChildren();
    key.classList.add('drawer-key');
    prependEmblem(key, project.id);
    if (!key.firstChild && typeof project.icon === 'string' && project.icon.startsWith('./') && ['.png', '.webp', '.svg'].some(ext => project.icon.endsWith(ext))) {
      const icon = element('img'); icon.src = project.icon; icon.alt = ''; key.append(icon);
    }
    key.append(document.createTextNode(`${code} / SYSTEM INSPECTOR`));
    byId('drawer-summary').textContent = summary;
    byId('drawer-stack').replaceChildren(...stack.map(tag => element('span', tag)));
    byId('drawer-metrics').replaceChildren(...metrics.map(({ label, value }) => {
      const group = element('div');
      group.append(element('dt', label), element('dd', value));
      return group;
    }));
    const useCase = byId('drawer-problem');
    useCase.textContent = problem || '';
    useCase.hidden = useCase.previousElementSibling.hidden = !problem;
    const steps = byId('drawer-architecture');
    steps.replaceChildren(...architecture.map(step => element('li', step)));
    steps.hidden = steps.previousElementSibling.hidden = !architecture.length;
    const table = byId('drawer-hotkeys');
    table.hidden = !hotkeys.length;
    table.querySelector('tbody').replaceChildren(...hotkeys.map(({ keys, action }) => {
      const row = element('tr');
      const heading = element('th', keys);
      heading.scope = 'row';
      row.append(heading, element('td', action));
      return row;
    }));
    const actions = byId('drawer-actions');
    actions.replaceChildren(repositoryLink(project) || link('读取档案 →', '#intel', 'action-button'));
    if (typeof project.postId === 'string' && /^[a-z0-9_-]+$/i.test(project.postId)) {
      actions.append(link('阅读相关文章 →', `./post.html?id=${encodeURIComponent(project.postId)}&from=systems`, 'action-button'));
    }
    const lab = project.id === 'aplomb' ? 'aplomb' : project.id === 'tar-v' ? 'glass' : null;
    if (lab) {
      const run = element('button', '在实验终端体验 →', 'action-button action-primary');
      run.type = 'button';
      run.addEventListener('click', () => {
        closeDrawer(false);
        const transition = navigate('lab');
        window.SodLab?.selectTab(lab);
        const tab = byId(`tab-${lab}`);
        const focusTab = () => {
          if (tab.classList.contains('is-active')) tab.focus({ preventScroll: true });
        };
        if (classicDesktop() && transition?.then) transition.then(focusTab);
        else focusTab();
      });
      actions.append(run);
    }
  }

  let drawerOrigin, returned, returnTimer, restoreOnClose = true;
  function moveDrawer(closing, from) {
    const settle = () => {
      drawer.style.removeProperty('transform');
      drawer.style.removeProperty('opacity');
      // Reopening revokes the pending close before cancelling its animation.
      if (closing && drawer.classList.contains('is-closing')) {
        drawer.classList.remove('is-closing');
        if (drawer.open) drawer.close();
      }
    };
    if (!window.SDMotion?.play || motion.matches) return settle();
    window.SDMotion.play('drawer-reveal', drawer, anime => {
      const run = anime.animate(drawer, {
        translateX: [from.x, closing ? 24 : 0], opacity: [from.opacity, closing ? 0 : 1],
        duration: closing ? 155 : 240, ease: closing ? 'outCubic' : 'outQuint'
      });
      return { stop: () => run.cancel(), finished: run.then(() => undefined) };
    }, settle, settle);
  }

  function drawerPosition() {
    const style = getComputedStyle(drawer);
    const x = style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m41;
    return { x, opacity: Number(style.opacity) };
  }

  function openDrawer(id, trigger = document.activeElement) {
    const project = projects.get(id);
    if (!project) return;
    const desktopView = classicDesktop();
    const from = desktopView && drawer.open ? drawerPosition() : { x: 28, opacity: 0 };
    drawer.classList.remove('is-closing');
    if (desktopView) window.SDMotion?.cancel?.('drawer-reveal', drawer);
    returned?.classList.remove('is-returned');
    if (!desktopView || !drawer.contains(trigger)) drawerOrigin = trigger;
    restoreOnClose = true;
    highlight(id, focused !== id);
    populateDrawer(project);
    if (!drawer.open) drawer.showModal();
    drawer.scrollTop = 0;
    if (desktopView) {
      moveDrawer(false, from);
      return true;
    }
    const settle = () => { drawer.style.transform = 'none'; drawer.style.opacity = '1'; };
    if (window.SDMotion) window.SDMotion.play('drawer-reveal', drawer, anime => {
      const run = anime.animate(drawer, { translateX: [12, 0], opacity: [.6, 1], duration: 200, ease: 'outQuad' });
      return { stop: () => run.pause(), finished: run.then(() => undefined) };
    }, settle);
    else settle();
    return true;
  }

  function closeDrawer(animate = true) {
    if (!drawer.open) return;
    restoreOnClose = animate !== false;
    if (animate && classicDesktop() && !motion.matches) {
      if (drawer.classList.contains('is-closing')) return;
      const from = drawerPosition();
      drawer.classList.add('is-closing');
      moveDrawer(true, from);
      return;
    }
    drawer.classList.remove('is-closing');
    window.SDMotion?.cancelWithin(drawer);
    if (drawer.open) drawer.close();
  }

  desktop.addEventListener('change', () => {
    if (!desktop.matches) {
      cancelLayerReveal();
      window.SDMotion?.cancel?.('drawer-reveal', drawer);
    }
  });

  byId('drawer-close').addEventListener('click', () => closeDrawer());
  drawer.addEventListener('click', event => {
    if (event.target.closest('a[href="#intel"]')) closeDrawer(false);
    if (event.target !== drawer) return;
    const rect = drawer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDrawer();
  });
  drawer.addEventListener('cancel', event => {
    if (!classicDesktop()) return window.SDMotion?.cancelWithin(drawer);
    event.preventDefault();
    closeDrawer();
  });
  drawer.addEventListener('close', () => {
    if (drawer.open) return;
    window.SDMotion?.cancelWithin(drawer);
    if (restoreOnClose && drawerOrigin?.isConnected && drawerOrigin.getClientRects().length) {
      const source = drawerOrigin;
      source.focus({ preventScroll: true });
      returned = source;
      source.classList.add('is-returned');
      clearTimeout(returnTimer);
      returnTimer = setTimeout(() => source.classList.remove('is-returned'), 700);
    }
    drawerOrigin = null;
    highlight(focused || hovered);
  });

  // Route once per layout in CSS pixels. Each segment stores arc length so
  // pulses move at a constant velocity even through the chamfered corners.
  const ctx = canvas.getContext('2d');
  const map = canvas.closest('.topology-map');
  let topology, width, height, frame;
  let routes = [];
  let visible = true;
  let traceStart = 0;
  let palette;
  function readPalette() {
    const styles = getComputedStyle(panel);
    const token = (name, fallback) => styles.getPropertyValue(name).trim() || styles.getPropertyValue(fallback).trim();
    palette = {
      action: token('--sd-action', '--blue-dark'), edge: token('--sd-edge', '--blue'), pin: token('--sd-pin', '--cyan'),
      ink: token('--muted'), paper: token('--paper-2', '--paper'), border: token('--line-strong'), text: token('--ink')
    };
  }
  readPalette();

  function route(edge, points) {
    const [x, y] = points.get(edge.from);
    const [u, v] = points.get(edge.to);
    const dx = u - x;
    const dy = v - y;
    // The cubic drives both the wire and the light travelling along it.
    const bend = height * .11;
    const horizontal = dy === 0;
    const vertical = dx === 0;
    const biasX = vertical ? (x < width / 2 ? 1 : -1) * Math.min(bend, width * .05) : 0;
    const biasY = horizontal ? (y < height / 2 ? bend : -bend) : 0;
    const ax = x + dx * .48 + biasX, ay = y + dy * .12 + biasY;
    const bx = u - dx * .48 + biasX, by = v - dy * .12 + biasY;
    const path = new Path2D();
    path.moveTo(x, y);
    path.bezierCurveTo(ax, ay, bx, by, u, v);
    const point = t => {
      const s = 1 - t;
      return [s ** 3 * x + 3 * s * t * (s * ax + t * bx) + t ** 3 * u,
        s ** 3 * y + 3 * s * t * (s * ay + t * by) + t ** 3 * v];
    };
    const [midX, midY] = point(.5);
    // Stagger the three vertical labels away from the two diagonal ones on phones.
    const labelX = Math.round(midX);
    const labelY = Math.round(midY + (vertical && width < 470 ? 28 : 0));
    const halfWidth = Math.ceil(ctx.measureText(edge.label).width / 2) + (width < 360 ? 3 : 7);
    const box = new Path2D();
    box.roundRect(labelX - halfWidth + .5, labelY - 9.5, halfWidth * 2 - 1, 19, classicDesktop() ? 3 : 9);
    return { ...edge, path, point, labelX, labelY, box };
  }

  function resizeTopology() {
    if (!topology || !ctx) return;
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.font = '600 12.5px "MiSans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const compact = width < 500;
    const positions = new Map();
    // Snap the static circuit to physical pixels, including at fractional zoom.
    const align = value => (Math.floor(value * dpr) + .5) / dpr;
    topology.nodes.forEach((node, i) => {
      const x = width * node.x / 100;
      positions.set(node.id, [align(x), align(height * node.y / 100)]);
      const label = nodeList.children[i].firstElementChild;
      const name = compact && node.shortName ? node.shortName : projects.get(node.id).name;
      if (label.firstElementChild.textContent !== name) label.firstElementChild.textContent = name;
      label.lastElementChild.hidden = compact;
      // Center on the node, but keep the whole caption inside the map gutter.
      label.style.transform = `translateX(clamp(${4 - x}px, -50%, calc(${width - x - 4}px - 100%)))`;
    });
    routes = topology.edges
      .filter(edge => positions.has(edge.from) && positions.has(edge.to))
      .map(edge => route(edge, positions));
    updateRoutes();
  }

  function updateRoutes() {
    for (const edge of routes) {
      edge.connected = edge.from === highlighted || edge.to === highlighted;
      const matches = layer === 'all' || [edge.from, edge.to].some(id => projects.get(id).layer === layer);
      edge.dim = highlighted ? !edge.connected : !matches;
    }
    requestDraw();
  }

  function requestDraw() {
    if (frame || !routes.length || !width || !height || document.hidden) return;
    frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (!width || !height || document.hidden) return;
    const { action, edge: wire, pin, ink, paper, border, text } = palette;
    const tracing = traceStart > 0 && now - traceStart < 320 && !motion.matches && visible;
    const pulse = tracing && routes.find(edge => edge.connected);
    ctx.clearRect(0, 0, width, height);
    routes.forEach(edge => {
      const { connected, dim } = edge;
      const archive = edge.kind === 'archive';
      ctx.globalAlpha = dim ? .21 : connected ? 1 : .64;
      ctx.lineWidth = connected ? 1.5 : 1;
      ctx.strokeStyle = connected ? action : archive ? ink : wire;
      ctx.setLineDash(archive ? [4, 4] : []);
      ctx.stroke(edge.path);
    });
    if (pulse) {
      const progress = Math.max(0, (now - traceStart) / 320);
      const [x, y] = pulse.point(pulse.to === highlighted ? 1 - progress : progress);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 10;
      ctx.fillStyle = ctx.shadowColor = pin;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    // Paint labels last so even crossing traces and pulses stay underneath.
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    for (const edge of routes) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = paper;
      ctx.fill(edge.box);
      ctx.strokeStyle = edge.connected ? wire : border;
      ctx.globalAlpha = edge.connected ? 1 : edge.dim ? .24 : .55;
      ctx.stroke(edge.box);
      ctx.globalAlpha = 1;
      ctx.fillStyle = edge.connected ? action : edge.dim ? ink : text;
      ctx.fillText(edge.label, edge.labelX, edge.labelY);
    }
    ctx.globalAlpha = 1;
    if (!map.classList.contains('is-ready')) map.classList.add('is-ready', 'is-canvas-ready');
    if (pulse) requestDraw();
    else traceStart = 0;
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      requestDraw();
    }).observe(canvas);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resizeTopology).observe(map);
  window.addEventListener('resize', resizeTopology);
  document.fonts?.addEventListener('loadingdone', resizeTopology);
  document.addEventListener('sod:viewchange', resizeTopology);
  document.addEventListener('sod:themechange', () => { readPalette(); requestDraw(); });
  document.addEventListener('visibilitychange', () => { traceStart = 0; requestDraw(); });
  motion.addEventListener('change', () => { traceStart = 0; requestDraw(); });
  document.addEventListener('sod:readerchange', () => { traceStart = 0; cancelAnimationFrame(frame); frame = 0; });
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; traceStart = 0; });

  // Make the server-rendered archive usable while loading and when offline.
  for (const card of grid.querySelectorAll('.system-card[data-system]')) {
    const [code, layerName] = card.querySelector('.system-meta span').textContent.split(' / ');
    const layer = layerName.toLowerCase();
    const project = {
      id: card.dataset.system, name: card.querySelector('h3').textContent, code, layer,
      layerLabel: filters.find(button => button.dataset.layer === layer)?.textContent,
      status: card.querySelector('.system-status').textContent, summary: card.querySelector('p').textContent,
      repository: card.querySelector('a')?.href, stack: [], metrics: [], architecture: [], hotkeys: []
    };
    projects.set(project.id, project);
    if (!card.querySelector('h3 img')) prependEmblem(card.querySelector('h3'), project.id);
    wireProject(card, project);
    const inspect = inspectButton(project);
    inspect.classList.remove('action-primary');
    inspect.style.marginRight = '14px';
    card.lastElementChild.before(inspect);
  }
  for (const node of nodeList.children) wireProject(node, projects.get(node.dataset.system));
  syncFilters([...projects.values()]);
  filterRail.addEventListener('click', event => {
    const button = event.target.closest('button[data-layer]');
    if (button) filterLayer(button.dataset.layer);
  });
  window.SodSystems = { openDrawer, closeDrawer, filterLayer, focusProject };

  // The archive renderer replaces both lists on publication and the ledger on
  // search/sort. Reuse its normalized index, including the offline directory.
  function bindArchive() {
    const tags = byId('archive-tags');
    const ledger = byId('forum-list');
    const toggle = byId('archive-tags-toggle');
    if (!tags || !ledger) return;
    const index = new Map();
    function indexArchive() {
      const posts = window.SodSite?.getPosts?.() || [];
      index.clear();
      if (!posts.length) return;
      const counts = new Map([['', posts.length]]);
      for (const post of posts) {
        index.set(post.id, post);
        for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
      }
      for (const button of tags.querySelectorAll('[data-tag]')) {
        button.dataset.dispatchCount = pad(counts.get(button.dataset.tag) || 0);
      }
    }
    function annotate() {
      for (const row of ledger.querySelectorAll('a.forum-row')) {
        const post = index.get(new URL(row.href).searchParams.get('id'));
        if (!post) continue;
        const time = row.querySelector('time');
        if (time && post.chars) time.dataset.minutes = post.readingMinutes || Math.ceil(post.chars / 300);
        const labels = row.querySelector('.forum-title small');
        // Leave search matches and their <mark> elements intact.
        if (labels && !labels.childElementCount && post.tags.length) {
          labels.replaceChildren(...post.tags.map(tag => element('span', tag, 'dispatch-tag')));
        }
      }
    }
    // The shared toggle counts overflow along the horizontal mobile strip.
    // The vertical desktop rail can scroll, so label the action without that count.
    let lastTag;
    function syncTagViewport() {
      if (!toggle?.firstChild || tags.classList.contains('is-expanded')) {
        lastTag = null;
        return;
      }
      toggle.firstChild.nodeValue = '展开全部标签';
      toggle.setAttribute('aria-label', '展开全部标签');
      const active = tags.querySelector('.is-active');
      if (!active || active === lastTag || !tags.clientHeight) return;
      lastTag = active;
      const top = active.offsetTop;
      const bottom = top + active.offsetHeight;
      if (top < tags.scrollTop) tags.scrollTop = top;
      else if (bottom > tags.scrollTop + tags.clientHeight) tags.scrollTop = bottom - tags.clientHeight;
    }
    const observer = new MutationObserver(changes => {
      if (changes.some(change => change.target === tags)) indexArchive();
      if (changes.some(change => change.target !== toggle)) annotate();
      if (changes.some(change => change.target === toggle)) syncTagViewport();
    });
    function syncArchive() {
      observer.disconnect();
      if (classicDesktop()) {
        observer.observe(tags, { childList: true });
        observer.observe(ledger, { childList: true });
        if (toggle) observer.observe(toggle, { childList: true });
        indexArchive();
        annotate();
        syncTagViewport();
      } else {
        index.clear();
        lastTag = null;
        for (const button of tags.querySelectorAll('[data-dispatch-count]')) delete button.dataset.dispatchCount;
        for (const time of ledger.querySelectorAll('[data-minutes]')) delete time.dataset.minutes;
        for (const labels of ledger.querySelectorAll('small:has(> .dispatch-tag)')) {
          labels.textContent = [...labels.children].map(tag => tag.textContent).join(' / ');
        }
      }
    }
    desktop.addEventListener('change', syncArchive);
    if (classicDesktop()) syncArchive();
  }
  bindArchive();

  async function loadProjects() {
    const response = await fetch('./data/projects.json');
    if (!response.ok) return;
    const data = await response.json();
    if (!data.projects?.length || !data.topology?.nodes?.length) return;
    const index = new Map(data.projects.map(project => [project.id, project]));
    const cards = data.projects.map(renderCard);
    const { nodes, edges } = data.topology;
    const buttons = nodes.map(node => renderNode(node, index.get(node.id)));
    const current = document.activeElement?.closest('[data-system]')?.dataset.system;
    projects = index;
    syncFilters(data.projects);
    grid.replaceChildren(...cards);
    nodeList.replaceChildren(...buttons);
    window.SDMotion?.bindSpotlights?.(grid);
    if (count) count.textContent = `${pad(nodes.length)} NODES / ${pad(edges.length)} LINKS`;
    topology = data.topology;
    hovered = focused = null;
    filterLayer(layer);
    if (current && !drawer.open) focusProject(current);
    if (drawer.open && projects.has(drawer.dataset.system)) {
      if (drawerOrigin && !drawerOrigin.isConnected) {
        const source = drawerOrigin.matches('.topology-node') ? buttons : cards;
        const next = source.find(el => el.dataset.system === drawer.dataset.system);
        drawerOrigin = drawerOrigin.matches('button') ? next?.querySelector('button') || next : next;
      }
      populateDrawer(projects.get(drawer.dataset.system));
    }
    resizeTopology();
  }
  loadProjects().catch(() => { /* The original cards and SVG remain interactive. */ });
})();
