(() => {
  'use strict';

  // Intersection alone can't see a modal or a Desk window covering a canvas.
  // Only sample the Desk stack when windows have settled, never during a drag.
  const observers = new Map();
  const desk = document.getElementById('desk-windows');
  const blocked = () => document.querySelector('dialog[open], #boot-sequence:not([hidden])');
  function exposed(canvas) {
    const rect = canvas.getBoundingClientRect();
    for (const x of [.5, .16, .84]) {
      for (const y of [.5, .16, .84]) {
        const hit = document.elementFromPoint(rect.left + rect.width * x, rect.top + rect.height * y);
        if (hit === canvas) return true;
      }
    }
    return false;
  }
  function refreshVisibility() {
    const covered = blocked();
    for (const [canvas, item] of observers) {
      const visible = !covered && item.intersects && (!desk || exposed(canvas));
      if (item.visible === visible) continue;
      item.visible = visible;
      item.change(visible);
    }
  }
  const overlays = new MutationObserver(refreshVisibility);
  for (const el of document.querySelectorAll('dialog, #boot-sequence')) {
    overlays.observe(el, { attributeFilter: ['open', 'hidden'] });
  }
  if (desk) {
    let settleTimer;
    const settle = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(refreshVisibility, 270);
    };
    for (const type of ['sod:deskchange', 'pointerup', 'pointercancel', 'resize', 'pageshow']) {
      window.addEventListener(type, settle, { passive: true });
    }
  }
  const intersection = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const entry of entries) {
      observers.get(entry.target).intersects = entry.isIntersecting && entry.intersectionRatio > 0;
    }
    refreshVisibility();
  }, { threshold: [0, .001] });
  function observeCanvas(canvas, change) {
    observers.set(canvas, { change, intersects: !intersection });
    if (intersection) intersection.observe(canvas);
    else refreshVisibility();
  }
  window.SodSignal = { observeCanvas };

  const lab = document.getElementById('lab-signal-canvas');
  const rotor = lab || document.getElementById('desk-polyhedron');
  const canvases = [...document.querySelectorAll('.signal-polyhedron')];
  if (lab) canvases.push(lab);
  const views = canvases.map(canvas => ({
    canvas, ctx: canvas.getContext('2d'), size: window.ResizeObserver ? canvas.width : canvas.clientWidth || canvas.width,
    visible: false, tone: null, halo: null
  })).filter(view => view.ctx);
  if (!views.length) return;

  const vertices = [
    [-.76, -.42, -.34], [.18, -.78, -.46], [.74, -.25, -.27],
    [.55, .64, -.18], [-.34, .78, -.08], [-.71, .18, .24],
    [-.16, -.28, .76], [.53, .09, .62]
  ];
  // Stable density order: touch all eight vertices first, then complete the
  // perimeter and triangulation. Depth sorting must not swap edges in and out.
  const edges = [
    [0,1],[2,7],[3,4],[5,6],[1,2],[4,5],[6,7],
    [2,3],[5,0],[0,6],[1,6],[3,7],[4,6],[4,7],
    [0,4],[1,7],[0,3],[1,3]
  ];
  // Outward winding of the convex hull. All 18 edges touch two triangles.
  const facets = [
    [0,3,1],[0,1,6],[0,4,3],[0,5,4],[0,6,5],[1,3,2],
    [1,2,7],[1,7,6],[2,3,7],[3,4,7],[4,5,6],[4,6,7]
  ];
  // Scratch buffers are consumed by one canvas at a time. Keep vertex indices
  // stable while sorting separate draw orders in place back to front.
  const points = vertices.map(() => ({ x: 0, y: 0, z: 0, px: 0, py: 0 }));
  const dots = points.slice();
  const faces = facets.map(([a, b, c]) => ({ a, b, c, z: 0, front: false, diffuse: 0, specular: 0 }));
  const lines = edges.map(([a, b], rank) => ({ a, b, rank, z: 0 }));
  function sortDepth(items) {
    for (let i = 1; i < items.length; i++) {
      const current = items[i];
      let j = i;
      while (j && items[j - 1].z > current.z) {
        items[j] = items[j - 1];
        j--;
      }
      items[j] = current;
    }
  }
  const presets = {
    default: { speed: 1, stretch: .18, density: 1 },
    calm: { speed: .45, stretch: .08, density: .65 },
    pulse: { speed: 2.05, stretch: .42, density: 1 }
  };
  const defaults = { ...presets.default, audioGain: .65, pointerGain: .45 };
  const limits = { speed: [0, 3], stretch: [0, .6], density: [.2, 1], audioGain: [0, 1], pointerGain: [0, 1] };
  const headerConfig = { ...defaults };
  const labConfig = { ...headerConfig };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const orbit = { x: 0, y: 0, vx: 0, vy: 0 };
  let drag = null;
  let headerTime = .8;
  let labTime = .8;
  let previous = 0;
  let frameId = 0;
  let wakeTimer = 0;
  let activeUntil = 0;
  let playing = false;
  const energySample = {};
  let suspended = false;
  let colors;

  function cacheColors() {
    for (const view of views) view.tone = view.halo = null;
    const root = document.documentElement;
    if (root.dataset.theme === 'dark') {
      colors = root.dataset.darkVariant === 'mono'
        ? { dark: true, ink: '#F5F6F7', accent: '#38BDF8', mid: '#94A3B8', near: '#FFFFFF', glass: '#94A3B8', highlight: '#FFFFFF' }
        : { dark: true, ink: '#F4F6F4', accent: '#38BDF8', mid: '#B8FF3B', near: '#B8FF3B', glass: '#D6FF8A', highlight: '#F4F6F4' };
      return;
    }
    const style = getComputedStyle(root);
    colors = {
      pin: style.getPropertyValue('--sd-pin').trim() || '#1E40AF',
      ink: style.getPropertyValue('--sd-ink').trim() || '#0B0F19',
      accent: style.getPropertyValue('--sd-edge').trim() || '#2563EB',
      glass: '#2147D9',
      highlight: '#1D4ED8',
      dark: false
    };
  }
  cacheColors();
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function tune() {
    activeUntil = performance.now() + 260;
    scheduleFrame();
  }
  // Desk routes pointer deltas through this bridge, including during reduced motion.
  function setParams(partial) {
    if (motion.matches || suspended || document.hidden) return;
    updateConfig(headerConfig, partial);
    tune();
  }
  function updateConfig(config, partial) {
    for (const [key, range] of Object.entries(limits)) {
      if (Number.isFinite(partial?.[key])) config[key] = clamp(partial[key], ...range);
    }
  }
  function setLabConfig(partial) {
    updateConfig(labConfig, partial);
    cacheHud();
    tune();
    return { ...labConfig };
  }
  function applyLabPreset(name) {
    return setLabConfig(Object.hasOwn(presets, name) ? presets[name] : null);
  }
  function syncLabToHeader() {
    Object.assign(headerConfig, labConfig);
    headerTime = labTime;
    scheduleFrame();
    return { ...headerConfig };
  }
  function reset() {
    stopOrbit();
    orbit.x = orbit.y = 0;
    headerTime = labTime = .8;
    Object.assign(headerConfig, defaults);
    return setLabConfig(defaults);
  }
  window.SodSignal = {
    observeCanvas, getHeaderConfig: () => ({ ...headerConfig }), getLabConfig: () => ({ ...labConfig }),
    setParams, setLabConfig, applyLabPreset, syncLabToHeader, reset
  };

  function project(config, t, bass, interactive, size, isLab) {
    const pulse = bass * config.audioGain;
    const stretch = config.stretch + pulse * .085;
    const sx = 1 + Math.sin(t * .72) * stretch;
    const sy = 1 + Math.sin(t * .72 + 2.1) * stretch * .72 + pulse * .05;
    const sz = 1 + Math.sin(t * .72 + 4.2) * stretch * 1.1;
    const ax = .58 + Math.sin(t * .48) * .35;
    const ay = -.32 + Math.sin(t * .39) * .62;
    const tilt = motion.matches ? 0 : config.pointerGain * .48;
    const pitch = (interactive ? orbit.x : 0) - pointer.y * tilt;
    const yaw = (interactive ? orbit.y : 0) + pointer.x * tilt;
    const scale = (interactive && lab ? .5 : .56) * (1 + pulse * .085);
    const cx = Math.cos(ax), sxr = Math.sin(ax), cy = Math.cos(ay), syr = Math.sin(ay);
    const cz = Math.cos(t * .24), szr = Math.sin(t * .24);
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cw = Math.cos(yaw), sw = Math.sin(yaw);
    let extent = 0;
    for (let i = 0; i < vertices.length; i++) {
      const vertex = vertices[i], point = points[i];
      const x = vertex[0] * sx, y = vertex[1] * sy, z = vertex[2] * sz;
      const y1 = y * cx - z * sxr, z1 = y * sxr + z * cx;
      const x2 = x * cy + z1 * syr, z2 = -x * syr + z1 * cy;
      const x3 = x2 * cz - y1 * szr, y3 = x2 * szr + y1 * cz;
      const z4 = y3 * sp + z2 * cp;
      point.x = x3 * cw + z4 * sw;
      point.y = y3 * cp - z2 * sp;
      point.z = -x3 * sw + z4 * cw;
      const perspective = 1.9 / (2.7 - point.z);
      point.px = point.x * scale * perspective;
      point.py = point.y * scale * perspective;
      extent = Math.max(extent, Math.abs(point.px), Math.abs(point.py));
    }
    const fit = size * Math.min(1, (isLab ? .4 : .455) / extent);
    for (const point of points) {
      point.px = size / 2 + point.px * fit;
      point.py = size / 2 + point.py * fit;
    }
  }

  const mono = '"Cascadia Mono", Consolas, monospace';

  function drawReticle(ctx, size, ink, accent) {
    const center = size / 2;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = .23;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(size * .04, center);
    ctx.lineTo(size * .96, center);
    ctx.moveTo(center, size * .04);
    ctx.lineTo(center, size * .96);
    for (let i = -9; i <= 9; i++) {
      const pos = center + i * size / 20;
      const tick = i % 3 ? 4 : 10;
      ctx.moveTo(pos, center - tick);
      ctx.lineTo(pos, center + tick);
      ctx.moveTo(center - tick, pos);
      ctx.lineTo(center + tick, pos);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(center, center, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = `700 30px ${mono}`;
    ctx.globalAlpha = .55;
    ctx.fillText('X', Math.round(size * .96) - 18, center - 12);
    ctx.fillText('Y', center + 12, Math.round(size * .04) + 22);
  }

  let hudShape, hudMotion;
  function cacheHud() {
    const edgeCount = Math.ceil(labConfig.density * edges.length);
    hudShape = `POLYHEDRON // ${vertices.length}V · ${edgeCount}E`;
    hudMotion = `ROT ${labConfig.speed.toFixed(2)}× · STRETCH ${Math.round(labConfig.stretch * 100)}%`;
  }
  cacheHud();
  function drawHud(ctx, size, ink) {
    const pad = Math.round(size * .04);
    ctx.save();
    ctx.fillStyle = ink;
    ctx.globalAlpha = .62;
    ctx.font = `600 25px ${mono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(hudShape, pad, pad);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(hudMotion, size - pad, size - pad);
    ctx.restore();
  }

  function draw(view, energy) {
    const { canvas, ctx, size } = view;
    const isLab = canvas === lab;
    const config = isLab ? labConfig : headerConfig;
    project(config, isLab ? labTime : headerTime, energy?.bass || 0, canvas === rotor, size, isLab);
    const light = (energy?.mid || 0) * config.audioGain;
    const { ink, accent, pin, glass, highlight, dark } = colors;
    const ratio = canvas.width / size;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Canvas gradients follow the transform at fill time. Rotate a unit ramp
    // onto each facet and scale a unit halo onto each vertex without resampling.
    if (!dark && !view.tone) {
      const tone = view.tone = ctx.createLinearGradient(0, 0, 1, 0);
      tone.addColorStop(0, highlight);
      tone.addColorStop(.36, glass);
      tone.addColorStop(1, ink);
      const halo = view.halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      halo.addColorStop(0, glass);
      halo.addColorStop(1, 'transparent');
    }
    ctx.clearRect(0, 0, size, size);
    if (isLab) {
      ctx.save();
      ctx.scale(size / 800, size / 800);
      drawReticle(ctx, 800, ink, accent);
      ctx.restore();
    }

    const count = config.density * edges.length;

    // Only Ceramic uses reflections. Matte facets use diffuse light alone.
    const fill = clamp((config.density - .55) / .45, 0, 1);
    if (fill) {
      for (const face of faces) {
        const { z, x, y } = points[face.a];
        const { z: w, x: u, y: v } = points[face.b];
        const { z: r, x: p, y: q } = points[face.c];
        const nx = (v - y) * (r - z) - (w - z) * (q - y);
        const ny = (w - z) * (p - x) - (u - x) * (r - z);
        const nz = (u - x) * (q - y) - (v - y) * (p - x);
        const length = Math.hypot(nx, ny, nz);
        face.front = nz * (2.7 - z) > nx * x + ny * y;
        face.diffuse = clamp((-.54 * nx - .72 * ny + .43 * nz) / length, 0, 1);
        face.specular = dark ? 0 : Math.pow(clamp((-.31 * nx - .42 * ny + .85 * nz) / length, 0, 1), 16);
        face.z = (z + w + r) / 3;
      }
      sortDepth(faces);
      for (const { a, b, c, front, diffuse, specular, z: depth } of faces) {
        const { px: x, py: y } = points[a];
        const { px: u, py: v } = points[b];
        const { px: p, py: q } = points[c];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(u, v);
        ctx.lineTo(p, q);
        ctx.closePath();
        if (dark) {
          ctx.fillStyle = glass;
          ctx.globalAlpha = fill * (front ? .035 + diffuse * .1 + light * .04 : .012);
        } else if (front) {
          const dx = (u + p) / 2 - x, dy = (v + q) / 2 - y;
          ctx.transform(dx, dy, -dy, dx, x, y);
          ctx.fillStyle = view.tone;
          ctx.globalAlpha = fill * (.085 + diffuse * .26 + depth * .06 + light * .05);
        } else {
          ctx.fillStyle = accent;
          ctx.globalAlpha = fill * .04;
        }
        ctx.fill();
        if (front && !dark) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        if (front && specular > .01) {
          ctx.globalAlpha = fill * specular * .46;
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }
      }
    }

    ctx.lineCap = 'round';
    for (const line of lines) line.z = (points[line.a].z + points[line.b].z) / 2;
    sortDepth(lines);
    for (const { a, b, rank, z: depth } of lines) {
      if (rank >= count) continue;
      const near = clamp(.5 + depth * .7, 0, 1);
      ctx.strokeStyle = depth < -.2 ? accent : depth < .15 ? (colors.mid ?? glass) : (colors.near ?? ink);
      ctx.globalAlpha = Math.min(1, count - rank) * Math.min(1, .15 + near * .85 + light * .12);
      ctx.lineWidth = (isLab ? .72 : .55) + near * .75 + light * .16;
      ctx.beginPath();
      ctx.moveTo(points[a].px, points[a].py);
      ctx.lineTo(points[b].px, points[b].py);
      ctx.stroke();
    }
    sortDepth(dots);
    for (const { px: x, py: y, z } of dots) {
      const near = clamp(.5 + z * .65, 0, 1);

      const radius = (isLab ? 1.45 : .78) + near * (isLab ? 1.65 : .95);
      if (!dark) {
        const r = radius * 4.5;
        ctx.transform(r, 0, 0, r, x, y);
        ctx.fillStyle = view.halo;
        ctx.globalAlpha = (.09 + near * .32 + light * .12) * .58;
        ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      ctx.globalAlpha = .5 + .5 * near;
      ctx.fillStyle = dark ? highlight : pin;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      if (dark) continue;
      ctx.globalAlpha = .44 + near * .56;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, radius * .52, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isLab) {
      ctx.save();
      ctx.scale(size / 800, size / 800);
      drawHud(ctx, 800, ink);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  const visible = view => view.visible;
  const tilting = () => Math.abs(pointer.x - pointer.targetX) + Math.abs(pointer.y - pointer.targetY) > .001;
  function scheduleFrame() {
    clearTimeout(wakeTimer);
    wakeTimer = 0;
    if (document.hidden || suspended || !views.some(visible)) {
      cancelAnimationFrame(frameId);
      frameId = previous = 0;
      return;
    }
    if (!frameId) frameId = requestAnimationFrame(frame);
  }
  function frame(now) {
    frameId = 0;
    if (document.hidden || suspended || !views.some(visible)) {
      previous = 0;
      return;
    }
    // Cap the visible renderer on high-refresh displays. The lab still follows
    // pointer deltas directly, even when automatic rotation is stopped.
    const active = drag || orbit.vx || orbit.vy || playing || tilting() || now < activeUntil;
    const interval = 1000 / (active ? 60 : 30);
    if (!motion.matches && previous && now - previous < interval - 1) {
      scheduleFrame();
      return;
    }
    const dt = previous ? clamp((now - previous) / 1000, 0, .05) : 0;
    previous = now;
    let energy;
    if (!motion.matches) {
      if (!drag || lab) headerTime += dt * headerConfig.speed;
      if (!drag) {
        labTime += dt * labConfig.speed;
        // Exact exponential decay keeps the release distance consistent at 60/120 Hz.
        const decay = Math.exp(-6.5 * dt);
        orbit.x += orbit.vx * (1 - decay) / 6.5;
        orbit.y += orbit.vy * (1 - decay) / 6.5;
        orbit.vx *= decay;
        orbit.vy *= decay;
        if (Math.hypot(orbit.vx, orbit.vy) < .005) orbit.vx = orbit.vy = 0;
      }
      const ease = 1 - Math.exp(-6 * dt);
      pointer.x += (pointer.targetX - pointer.x) * ease;
      pointer.y += (pointer.targetY - pointer.y) * ease;
      const sample = playing && window.SodAudio?.getEnergy(energySample);
      if (sample?.playing) energy = sample;
    }
    let moving = false;
    const tilt = tilting();
    for (const view of views) {
      if (!view.visible) continue;
      draw(view, energy);
      const config = view.canvas === lab ? labConfig : headerConfig;
      moving ||= (view.canvas === rotor && (drag || orbit.vx || orbit.vy)) ||
        config.speed || (tilt && config.pointerGain) || (energy && config.audioGain);
    }
    if (motion.matches || !moving) previous = 0;
    else if (active) scheduleFrame();
    // Idle canvases can sleep between paints even on 120–240 Hz panels. Any
    // input above cancels the timer and requests the next frame immediately.
    else wakeTimer = setTimeout(scheduleFrame, Math.max(0, now + interval - performance.now() - 7));
  }

  window.addEventListener('pointermove', event => {
    if (motion.matches || document.hidden || suspended || event.pointerType === 'touch' || drag) return;
    pointer.targetX = clamp(2 * event.clientX / window.innerWidth - 1, -1, 1);
    pointer.targetY = clamp(2 * event.clientY / window.innerHeight - 1, -1, 1);
    scheduleFrame();
  }, { passive: true });
  document.addEventListener('pointerleave', () => {
    pointer.targetX = pointer.targetY = 0;
    if (!motion.matches) scheduleFrame();
  });
  function stopOrbit() {
    orbit.vx = orbit.vy = 0;
    const id = drag?.id;
    drag = null;
    if (id !== undefined && rotor === lab && lab.hasPointerCapture(id)) lab.releasePointerCapture(id);
  }
  if (rotor) {
    rotor.addEventListener('pointerdown', event => {
      if (motion.matches || document.hidden || suspended || !event.isPrimary || event.button !== 0 || drag) return;
      // Desk's existing drag controller owns capture and the speed/stretch controls.
      if (rotor === lab) {
        try { rotor.setPointerCapture(event.pointerId); } catch { return; }
      }
      orbit.vx = orbit.vy = 0;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp,
        scale: Math.PI / Math.max(1, rotor.clientWidth) };
      scheduleFrame();
    });
    rotor.addEventListener('pointermove', event => {
      if (motion.matches || document.hidden || event.pointerId !== drag?.id) return;
      const dt = Math.max(8, event.timeStamp - drag.time) / 1000;
      const pitch = (drag.y - event.clientY) * drag.scale;
      const yaw = (event.clientX - drag.x) * drag.scale;
      const blend = 1 - Math.exp(-dt * 24);
      orbit.vx += (clamp(pitch / dt, -5, 5) - orbit.vx) * blend;
      orbit.vy += (clamp(yaw / dt, -5, 5) - orbit.vy) * blend;
      orbit.x += pitch;
      orbit.y += yaw;
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.time = event.timeStamp;
      scheduleFrame();
    });
    const release = event => {
      if (event.pointerId !== drag?.id) return;
      if (event.type !== 'pointerup' || event.timeStamp - drag.time > 90) stopOrbit();
      else drag = null;
      scheduleFrame();
    };
    rotor.addEventListener('pointerup', release);
    rotor.addEventListener('pointercancel', release);
    rotor.addEventListener('lostpointercapture', release);
    window.addEventListener('blur', stopOrbit);
  }

  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(entries => {
      for (const { target, contentRect } of entries) {
        if (!contentRect.width) continue;
        const view = views.find(item => item.canvas === target);
        view.size = contentRect.width;
        const ratio = clamp(window.devicePixelRatio || 1, 1, 2);
        const pixels = Math.min(1440, Math.round(view.size * ratio));
        if (target.width !== pixels) target.width = target.height = pixels;
      }
      scheduleFrame();
    });
    views.forEach(view => resize.observe(view.canvas));
  }
  for (const view of views) {
    observeCanvas(view.canvas, visible => {
      view.visible = visible;
      if (!visible && view.canvas === rotor) stopOrbit();
      scheduleFrame();
    });
  }
  function resetMotion() {
    cancelAnimationFrame(frameId);
    frameId = previous = 0;
    pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0;
    stopOrbit();
    scheduleFrame();
  }
  motion.addEventListener('change', resetMotion);
  document.addEventListener('sod:audiochange', event => {
    playing = event.detail.playing;
    if (!motion.matches) scheduleFrame();
  });
  document.addEventListener('sod:themechange', () => { cacheColors(); scheduleFrame(); });
  document.addEventListener('visibilitychange', resetMotion);
  window.addEventListener('pagehide', () => { suspended = true; resetMotion(); });
  window.addEventListener('pageshow', () => { suspended = false; scheduleFrame(); });
  scheduleFrame();
})();
