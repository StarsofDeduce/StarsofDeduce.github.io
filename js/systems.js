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
  const ring = 'a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0';
  const emblems = new Map([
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
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(project.repository)) return null;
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
    const ns = 'http://www.w3.org/2000/svg';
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
    svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    title.prepend(svg);
  }

  function renderCard(project) {
    const card = element('article', null, 'system-card');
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
    subtitle.style.marginBottom = '8px';
    const metrics = element('div', null, 'system-stack system-metrics');
    project.metrics.slice(0, 2).forEach(({ label, value }) => {
      const chip = element('span', `${label.split('（')[0]} · ${value}`);
      chip.title = `${label}：${value}`;
      chip.style.color = 'var(--ink)';
      metrics.append(chip);
    });
    const stack = element('div', null, 'system-stack');
    stack.style.marginBlock = '8px 18px';
    stack.append(...project.stack.map(tag => element('span', tag)));
    const actions = element('div', null, 'drawer-actions system-actions');
    actions.style.marginTop = 'auto';
    actions.append(inspectButton(project), repositoryLink(project) || link('读取档案 →', '#intel', 'action-button'));
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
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
    if (/^#[0-9a-f]{6}$/i.test(project.accent)) el.style.setProperty('--accent', project.accent);
    if (el.classList.contains('system-card')) {
      el.style.cursor = 'pointer';
      el.tabIndex = -1;
    } else {
      el.style.transition = 'opacity .22s';
    }
    el.addEventListener('pointerenter', () => { hovered = id; highlight(id); });
    el.addEventListener('pointerleave', () => { hovered = null; highlight(focused); });
    el.addEventListener('focusin', () => { focused = id; highlight(id); });
    el.addEventListener('focusout', event => {
      if (!el.contains(event.relatedTarget)) { focused = null; highlight(hovered); }
    });
    el.addEventListener('click', event => {
      if (!event.target.closest('a, [data-jump]')) openDrawer(id);
    });
    return el;
  }

  function highlight(id) {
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
  }

  function filterLayer(name) {
    if (!filters.some(button => button.dataset.layer === name)) return;
    layer = name;
    filters.forEach(button => {
      const active = button.dataset.layer === layer;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    highlight(hovered || focused);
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
  }

  function navigate(view) {
    if (window.SodSite?.setView) window.SodSite.setView(view);
    else location.hash = view;
  }

  function focusProject(id) {
    const project = projects.get(id);
    if (!project) return;
    if (!panel.classList.contains('is-active')) navigate('systems');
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
        closeDrawer();
        navigate('lab');
        window.SodLab?.selectTab(lab);
        byId(`tab-${lab}`).focus({ preventScroll: true });
      });
      actions.append(run);
    }
  }

  function openDrawer(id) {
    const project = projects.get(id);
    if (!project) return;
    populateDrawer(project);
    if (!drawer.open) drawer.showModal();
    drawer.scrollTop = 0;
  }

  function closeDrawer() {
    if (drawer.open) drawer.close();
  }

  byId('drawer-close').addEventListener('click', closeDrawer);
  drawer.addEventListener('click', event => {
    if (event.target.closest('a[href="#intel"]')) closeDrawer();
    if (event.target !== drawer) return;
    const rect = drawer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDrawer();
  });
  drawer.addEventListener('close', requestDraw);

  // Route once per layout in CSS pixels. Each segment stores arc length so
  // pulses move at a constant velocity even through the chamfered corners.
  const ctx = canvas.getContext('2d');
  const map = canvas.closest('.topology-map');
  map.style.minHeight = '248px';
  let topology, width, height, frame;
  let routes = [];
  let visible = true;

  function route(edge, points) {
    const [x, y] = points.get(edge.from);
    const [u, v] = points.get(edge.to);
    const dx = u - x;
    const dy = v - y;
    const lane = (y + v) / 2;
    // The diagonal archive links meet the same hub from opposite sides.
    // Use 45° bends on wide maps and a direct line on narrow ones.
    const bend = Math.sign(dx) * Math.abs(dy) / 2;
    const joints = dy && Math.abs(dx) > Math.abs(dy) ? [[x + bend, lane], [u - bend, lane]] : [];
    const path = new Path2D();
    path.moveTo(x, y);
    const segments = [];
    let length = 0;
    let [a, b] = [x, y];
    for (const [c, d] of [...joints, [u, v]]) {
      path.lineTo(c, d);
      const size = Math.hypot(c - a, d - b);
      if (size) segments.push({ a, b, dx: c - a, dy: d - b, start: length, size });
      length += size;
      [a, b] = [c, d];
    }
    // Stagger the three vertical labels away from the two diagonal ones on phones.
    const labelX = Math.round((x + u) / 2);
    const labelY = Math.round(lane + (!dx && width < 360 ? 26 : 0));
    const halfWidth = Math.ceil(ctx.measureText(edge.label).width / 2) + (width < 360 ? 3 : 7);
    const box = new Path2D();
    box.roundRect(labelX - halfWidth + .5, labelY - 9.5, halfWidth * 2 - 1, 19, 5);
    return { ...edge, path, segments, length, labelX, labelY, box };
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
    topology.nodes.forEach((node, i) => {
      const x = width * node.x / 100;
      positions.set(node.id, [x, height * node.y / 100]);
      const label = nodeList.children[i].firstElementChild;
      const name = compact && node.shortName ? node.shortName : projects.get(node.id).name;
      if (label.firstElementChild.textContent !== name) label.firstElementChild.textContent = name;
      label.lastElementChild.hidden = compact;
      // Center on the node, but keep the whole caption inside the map gutter.
      label.style.transform = `translateX(clamp(${4 - x}px, -50%, calc(${width - x - 4}px - 100%)))`;
    });
    routes = topology.edges
      .filter(edge => positions.has(edge.from) && positions.has(edge.to))
      .map(edge => route(edge, positions))
      .filter(edge => edge.length > 0);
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
    const styles = getComputedStyle(document.documentElement);
    const token = name => styles.getPropertyValue(name).trim();
    const blue = token('--blue-dark');
    const ink = token('--muted');
    const paper = token('--paper-2');
    const border = token('--line-strong');
    const text = token('--ink');
    ctx.clearRect(0, 0, width, height);
    routes.forEach((edge, index) => {
      const { connected, dim } = edge;
      const archive = edge.kind === 'archive';
      ctx.globalAlpha = dim ? .2 : connected ? 1 : .65;
      ctx.lineWidth = connected ? 2 : 1.2;
      ctx.strokeStyle = connected || !archive ? blue : ink;
      ctx.setLineDash(archive ? [5, 4] : []);
      ctx.stroke(edge.path);
      if (!dim && !motion.matches) {
        const travel = (now * .075 + index * 71) % (edge.length * (edge.bidirectional ? 2 : 1));
        const distance = travel > edge.length ? 2 * edge.length - travel : travel;
        const part = edge.segments.find(s => distance <= s.start + s.size);
        const t = (distance - part.start) / part.size;
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 8;
        ctx.fillStyle = ctx.shadowColor = blue;
        ctx.beginPath();
        ctx.arc(part.a + t * part.dx, part.b + t * part.dy, connected ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });
    // Paint labels last so even crossing traces and pulses stay underneath.
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    for (const edge of routes) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = paper;
      ctx.fill(edge.box);
      ctx.globalAlpha = edge.dim ? .5 : 1;
      ctx.stroke(edge.box);
      ctx.globalAlpha = 1;
      ctx.fillStyle = edge.connected ? blue : edge.dim ? ink : text;
      ctx.fillText(edge.label, edge.labelX, edge.labelY);
    }
    ctx.globalAlpha = 1;
    if (!map.classList.contains('is-ready')) map.classList.add('is-ready', 'is-canvas-ready');
    if (visible && !motion.matches && !drawer.open) requestDraw();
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
  document.addEventListener('sod:themechange', requestDraw);
  document.addEventListener('visibilitychange', requestDraw);
  motion.addEventListener('change', requestDraw);

  // Make the server-rendered archive usable while loading and when offline.
  document.querySelectorAll('a[data-github]').forEach(anchor => {
    anchor.href = 'https://github.com/' + anchor.dataset.github;
  });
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
    prependEmblem(card.querySelector('h3'), project.id);
    wireProject(card, project);
    const inspect = inspectButton(project);
    inspect.classList.remove('action-primary');
    inspect.style.marginRight = '14px';
    card.lastElementChild.before(inspect);
  }
  for (const node of nodeList.children) wireProject(node, projects.get(node.dataset.system));
  filterRail.addEventListener('click', event => {
    const button = event.target.closest('button[data-layer]');
    if (button) filterLayer(button.dataset.layer);
  });
  window.SodSystems = { openDrawer, closeDrawer, filterLayer, focusProject };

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
    if (count) count.textContent = `${pad(nodes.length)} NODES / ${pad(edges.length)} LINKS`;
    topology = data.topology;
    hovered = focused = null;
    filterLayer(layer);
    if (current && !drawer.open) focusProject(current);
    if (drawer.open && projects.has(drawer.dataset.system)) populateDrawer(projects.get(drawer.dataset.system));
    resizeTopology();
  }
  loadProjects().catch(() => { /* The original cards and SVG remain interactive. */ });
})();
