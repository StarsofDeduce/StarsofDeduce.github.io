(() => {
  'use strict';

  const lab = document.getElementById('lab-signal-canvas');
  const canvases = [...document.querySelectorAll('.signal-polyhedron')];
  if (lab) canvases.push(lab);
  const views = canvases.map(canvas => ({ canvas, ctx: canvas.getContext('2d'), visible: true }))
    .filter(view => view.ctx);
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
    [2,3],[5,0],[0,6],[1,6],[3,7],[4,6],[4,7],[5,7],
    [0,4],[1,7],[2,5],[3,6]
  ];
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
  const orbit = { x: 0, y: 0 };
  let drag = null;
  let headerTime = .8;
  let labTime = .8;
  let previous = 0;
  let frameId = 0;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function setLabConfig(partial) {
    for (const [key, range] of Object.entries(limits)) {
      if (Number.isFinite(partial?.[key])) labConfig[key] = clamp(partial[key], ...range);
    }
    scheduleFrame();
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
    orbit.x = orbit.y = 0;
    headerTime = labTime = .8;
    Object.assign(headerConfig, defaults);
    return setLabConfig(defaults);
  }
  window.SodSignal = {
    getHeaderConfig: () => ({ ...headerConfig }), getLabConfig: () => ({ ...labConfig }),
    setLabConfig, applyLabPreset, syncLabToHeader, reset
  };

  function rotate([x, y, z], ax, ay, az) {
    let cos = Math.cos(ax), sin = Math.sin(ax);
    [y, z] = [y * cos - z * sin, y * sin + z * cos];
    cos = Math.cos(ay); sin = Math.sin(ay);
    [x, z] = [x * cos + z * sin, -x * sin + z * cos];
    cos = Math.cos(az); sin = Math.sin(az);
    return [x * cos - y * sin, x * sin + y * cos, z];
  }

  function project(config, t, bass, isLab) {
    const pulse = bass * config.audioGain;
    const stretch = config.stretch + pulse * .085;
    const sx = 1 + Math.sin(t * .72) * stretch;
    const sy = 1 + Math.sin(t * .72 + 2.1) * stretch * .72 + pulse * .05;
    const sz = 1 + Math.sin(t * .72 + 4.2) * stretch * 1.1;
    const ax = .58 + Math.sin(t * .48) * .35;
    const ay = -.32 + Math.sin(t * .39) * .62;
    const tilt = motion.matches ? 0 : config.pointerGain * .48;
    const pitch = (isLab ? orbit.x : 0) - pointer.y * tilt;
    const yaw = (isLab ? orbit.y : 0) + pointer.x * tilt;
    const scale = (isLab ? .5 : .56) * (1 + pulse * .085);
    return vertices.map(([x, y, z]) => {
      const point = rotate([x * sx, y * sy, z * sz], ax, ay, t * .24);
      [x, y, z] = rotate(point, pitch, yaw, 0);
      const perspective = 1.9 / (2.7 - z);
      return [x * scale * perspective, y * scale * perspective, z];
    });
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

  function drawHud(ctx, size, ink, edgeCount) {
    const pad = Math.round(size * .04);
    ctx.save();
    ctx.fillStyle = ink;
    ctx.globalAlpha = .62;
    ctx.font = `600 25px ${mono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`POLYHEDRON // ${vertices.length}V · ${edgeCount}E`, pad, pad);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`ROT ${labConfig.speed.toFixed(2)}× · STRETCH ${Math.round(labConfig.stretch * 100)}%`, size - pad, size - pad);
    ctx.restore();
  }

  function draw({ canvas, ctx }, energy, ink, accent) {
    const isLab = canvas === lab;
    const config = isLab ? labConfig : headerConfig;
    const points = project(config, isLab ? labTime : headerTime, energy?.bass || 0, isLab);
    const light = (energy?.mid || 0) * config.audioGain;
    const size = canvas.width;
    // Leave the lab's HUD clear even at extreme stretches and orbit angles.
    const extent = Math.max(...points.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))));
    const scale = size * Math.min(1, (isLab ? .41 : .45) / extent);
    const projected = points.map(([x, y, z]) => [size / 2 + x * scale, size / 2 + y * scale, z]);
    ctx.clearRect(0, 0, size, size);
    if (isLab) drawReticle(ctx, size, ink, accent);

    const count = config.density * edges.length;
    const edgeCount = Math.ceil(count);
    edges.slice(0, edgeCount).map(([a, b], rank) => ({
      a, b, rank, depth: (projected[a][2] + projected[b][2]) / 2
    })).sort((a, b) => a.depth - b.depth).forEach(({ a, b, rank, depth }) => {
      const highlight = rank % 5 === 1;
      const glow = highlight ? light : 0;
      ctx.strokeStyle = highlight ? accent : ink;
      ctx.globalAlpha = Math.min(1, count - rank) * clamp(.64 + depth * .25 + glow * .6, .24, 1);
      ctx.lineWidth = (depth > .1 ? 3.4 : 2.2) + glow * 2;
      ctx.shadowColor = accent;
      ctx.shadowBlur = glow * (isLab ? 24 : 7);
      ctx.beginPath();
      ctx.moveTo(projected[a][0], projected[a][1]);
      ctx.lineTo(projected[b][0], projected[b][1]);
      ctx.stroke();
    });
    ctx.shadowBlur = 0;
    projected.forEach(([x, y, z], i) => {
      ctx.globalAlpha = clamp(.82 + z * .3, .5, 1);
      ctx.fillStyle = i === 2 || i === 7 ? accent : ink;
      ctx.beginPath();
      ctx.arc(x, y, (z > .2 ? 4 : 3) * (isLab ? 2 : 1), 0, Math.PI * 2);
      ctx.fill();
    });
    if (isLab) drawHud(ctx, size, ink, edgeCount);
    ctx.globalAlpha = 1;
  }

  function scheduleFrame() {
    if (!frameId && !document.hidden && views.some(view => view.visible)) frameId = requestAnimationFrame(frame);
  }
  function frame(now) {
    frameId = 0;
    const dt = previous ? Math.min((now - previous) / 1000, .05) : 0;
    previous = now;
    let energy;
    if (!motion.matches) {
      headerTime += dt * headerConfig.speed;
      if (!drag) labTime += dt * labConfig.speed;
      const ease = 1 - Math.exp(-6 * dt);
      pointer.x += (pointer.targetX - pointer.x) * ease;
      pointer.y += (pointer.targetY - pointer.y) * ease;
      const sample = window.SodAudio?.getEnergy();
      if (sample?.playing) energy = sample;
    }
    const dark = window.SodTheme?.get() === 'dark';
    const titanium = dark && document.documentElement.dataset.darkVariant === 'titanium';
    const ink = titanium ? '#f1f0ec' : (dark ? '#d9eefc' : '#121922');
    const accent = titanium ? '#d9b47a' : (dark ? '#4fb9ee' : '#1267b5');
    for (const view of views) {
      if (view.visible) draw(view, energy, ink, accent);
    }
    if (!motion.matches) scheduleFrame();
  }

  window.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType === 'touch' || drag) return;
    pointer.targetX = clamp(2 * event.clientX / window.innerWidth - 1, -1, 1);
    pointer.targetY = clamp(2 * event.clientY / window.innerHeight - 1, -1, 1);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.targetX = pointer.targetY = 0; });
  if (lab) {
    lab.addEventListener('pointerdown', event => {
      if (event.button !== 0 || drag) return;
      lab.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, scale: Math.PI / lab.clientWidth };
    });
    lab.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.id) return;
      orbit.x -= (event.clientY - drag.y) * drag.scale;
      orbit.y += (event.clientX - drag.x) * drag.scale;
      drag.x = event.clientX;
      drag.y = event.clientY;
      scheduleFrame();
    });
    const release = event => { if (event.pointerId === drag?.id) drag = null; };
    lab.addEventListener('pointerup', release);
    lab.addEventListener('pointercancel', release);
    lab.addEventListener('lostpointercapture', release);
  }

  // Don't rasterize the large lab canvas behind other panels or below the fold.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) views.find(view => view.canvas === entry.target).visible = entry.isIntersecting;
      scheduleFrame();
    });
    views.forEach(view => observer.observe(view.canvas));
  }
  motion.addEventListener('change', scheduleFrame);
  document.addEventListener('sod:themechange', scheduleFrame);
  document.addEventListener('visibilitychange', scheduleFrame);
  scheduleFrame();
})();
