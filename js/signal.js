(() => {
  'use strict';

  const lab = document.getElementById('lab-signal-canvas');
  const rotor = lab || document.getElementById('desk-polyhedron');
  const canvases = [...document.querySelectorAll('.signal-polyhedron')];
  if (lab) canvases.push(lab);
  const views = canvases.map(canvas => ({
    canvas, ctx: canvas.getContext('2d'), size: canvas.clientWidth || canvas.width,
    visible: !('IntersectionObserver' in window)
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
  let suspended = false;
  let colors;

  function cacheColors() {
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

  // Desk routes pointer deltas through this bridge, including during reduced motion.
  function setParams(partial) {
    if (motion.matches || suspended || document.hidden) return;
    updateConfig(headerConfig, partial);
    scheduleFrame();
  }
  function updateConfig(config, partial) {
    for (const [key, range] of Object.entries(limits)) {
      if (Number.isFinite(partial?.[key])) config[key] = clamp(partial[key], ...range);
    }
  }
  function setLabConfig(partial) {
    updateConfig(labConfig, partial);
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
    stopOrbit();
    orbit.x = orbit.y = 0;
    headerTime = labTime = .8;
    Object.assign(headerConfig, defaults);
    return setLabConfig(defaults);
  }
  window.SodSignal = {
    getHeaderConfig: () => ({ ...headerConfig }), getLabConfig: () => ({ ...labConfig }),
    setParams, setLabConfig, applyLabPreset, syncLabToHeader, reset
  };

  function rotate([x, y, z], ax, ay, az) {
    let cos = Math.cos(ax), sin = Math.sin(ax);
    [y, z] = [y * cos - z * sin, y * sin + z * cos];
    cos = Math.cos(ay); sin = Math.sin(ay);
    [x, z] = [x * cos + z * sin, -x * sin + z * cos];
    cos = Math.cos(az); sin = Math.sin(az);
    return [x * cos - y * sin, x * sin + y * cos, z];
  }

  function project(config, t, bass, interactive) {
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
    return vertices.map(([x, y, z]) => {
      const point = rotate([x * sx, y * sy, z * sz], ax, ay, t * .24);
      [x, y, z] = rotate(point, pitch, yaw, 0);
      const perspective = 1.9 / (2.7 - z);
      return [x * scale * perspective, y * scale * perspective, z, x, y];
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

  function draw({ canvas, ctx, size }, energy) {
    const isLab = canvas === lab;
    const config = isLab ? labConfig : headerConfig;
    const points = project(config, isLab ? labTime : headerTime, energy?.bass || 0, canvas === rotor);
    const light = (energy?.mid || 0) * config.audioGain;
    const { ink, accent, pin, glass, highlight, dark } = colors;
    const extent = Math.max(...points.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))));
    const scale = size * Math.min(1, (isLab ? .4 : .455) / extent);
    const projected = points.map(([x, y, z]) => [size / 2 + x * scale, size / 2 + y * scale, z]);
    ctx.setTransform(canvas.width / size, 0, 0, canvas.height / size, 0, 0);
    ctx.clearRect(0, 0, size, size);
    if (isLab) {
      ctx.save();
      ctx.scale(size / 800, size / 800);
      drawReticle(ctx, 800, ink, accent);
      ctx.restore();
    }

    const count = config.density * edges.length;
    const edgeCount = Math.ceil(count);

    // Only Ceramic uses reflections. Matte facets use diffuse light alone.
    const fill = clamp((config.density - .55) / .45, 0, 1);
    if (fill) {
      const faces = facets.map(([a, b, c]) => {
        const [, , z, x, y] = points[a];
        const [, , w, u, v] = points[b];
        const [, , r, p, q] = points[c];
        const nx = (v - y) * (r - z) - (w - z) * (q - y);
        const ny = (w - z) * (p - x) - (u - x) * (r - z);
        const nz = (u - x) * (q - y) - (v - y) * (p - x);
        const length = Math.hypot(nx, ny, nz);
        const front = nz * (2.7 - z) > nx * x + ny * y;
        const diffuse = clamp((-.54 * nx - .72 * ny + .43 * nz) / length, 0, 1);
        const specular = dark ? 0 : Math.pow(clamp((-.31 * nx - .42 * ny + .85 * nz) / length, 0, 1), 16);
        return { a, b, c, front, diffuse, specular, depth: (z + w + r) / 3 };
      });
      faces.sort((a, b) => a.depth - b.depth);
      for (const { a, b, c, front, diffuse, specular, depth } of faces) {
        const [x, y] = projected[a], [u, v] = projected[b], [p, q] = projected[c];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(u, v);
        ctx.lineTo(p, q);
        ctx.closePath();
        if (dark) {
          ctx.fillStyle = glass;
          ctx.globalAlpha = fill * (front ? .035 + diffuse * .1 + light * .04 : .012);
        } else if (front) {
          const tone = ctx.createLinearGradient(x, y, (u + p) / 2, (v + q) / 2);
          tone.addColorStop(0, highlight);
          tone.addColorStop(.36, glass);
          tone.addColorStop(1, ink);
          ctx.fillStyle = tone;
          ctx.globalAlpha = fill * (.085 + diffuse * .26 + depth * .06 + light * .05);
        } else {
          ctx.fillStyle = accent;
          ctx.globalAlpha = fill * .04;
        }
        ctx.fill();
        if (front && specular > .01) {
          ctx.globalAlpha = fill * specular * .46;
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }
      }
    }

    ctx.lineCap = 'round';
    const lines = edges.slice(0, edgeCount).map(([a, b], rank) => ({
      a, b, rank, depth: (projected[a][2] + projected[b][2]) / 2
    }));
    lines.sort((a, b) => a.depth - b.depth);
    for (const { a, b, rank, depth } of lines) {
      const near = clamp(.5 + depth * .7, 0, 1);
      ctx.strokeStyle = depth < -.2 ? accent : depth < .15 ? (colors.mid ?? glass) : (colors.near ?? ink);
      ctx.globalAlpha = Math.min(1, count - rank) * Math.min(1, .15 + near * .85 + light * .12);
      ctx.lineWidth = (isLab ? .72 : .55) + near * .75 + light * .16;
      ctx.beginPath();
      ctx.moveTo(projected[a][0], projected[a][1]);
      ctx.lineTo(projected[b][0], projected[b][1]);
      ctx.stroke();
    }
    projected.sort((a, b) => a[2] - b[2]);
    for (const [x, y, z] of projected) {
      const near = clamp(.5 + z * .65, 0, 1);

      const radius = (isLab ? 1.45 : .78) + near * (isLab ? 1.65 : .95);
      if (!dark) {
        const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 4.5);
        halo.addColorStop(0, glass);
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.globalAlpha = (.09 + near * .32 + light * .12) * .58;
        ctx.fillRect(x - radius * 5, y - radius * 5, radius * 10, radius * 10);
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
      drawHud(ctx, 800, ink, edgeCount);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function scheduleFrame() {
    if (document.hidden || suspended || !views.some(view => view.visible)) {
      cancelAnimationFrame(frameId);
      frameId = previous = 0;
      return;
    }
    if (!frameId) frameId = requestAnimationFrame(frame);
  }
  function frame(now) {
    frameId = 0;
    if (document.hidden || suspended || !views.some(view => view.visible)) {
      previous = 0;
      return;
    }
    // Cap the visible renderer on high-refresh displays. The lab still follows
    // pointer deltas directly, even when automatic rotation is stopped.
    if (!motion.matches && !drag && previous && now - previous < 1000 / 60 - 1) {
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
      const sample = window.SodAudio?.getEnergy();
      if (sample?.playing) energy = sample;
    }
    for (const view of views) {
      if (view.visible) draw(view, energy);
    }
    const tilting = Math.abs(pointer.x - pointer.targetX) + Math.abs(pointer.y - pointer.targetY) > .001;
    const moving = views.some(({ canvas, visible }) => {
      if (!visible) return false;
      const config = canvas === lab ? labConfig : headerConfig;
      if (canvas === rotor && (drag || orbit.vx || orbit.vy)) return !drag;
      return config.speed || (tilting && config.pointerGain) || (energy && config.audioGain);
    });
    if (!motion.matches && moving) scheduleFrame();
    else previous = 0;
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
        const ratio = clamp(window.devicePixelRatio, 2, 3);
        const pixels = Math.min(1440, Math.round(view.size * ratio));
        if (target.width !== pixels) target.width = target.height = pixels;
      }
      scheduleFrame();
    });
    views.forEach(view => resize.observe(view.canvas));
  }
  // Don't rasterize the large lab canvas behind other panels or below the fold.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const view = views.find(item => item.canvas === entry.target);
        view.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        if (!view.visible && entry.target === rotor) stopOrbit();
      }
      scheduleFrame();
    }, { threshold: [0, .001] });
    views.forEach(view => observer.observe(view.canvas));
  }
  function resetMotion() {
    cancelAnimationFrame(frameId);
    frameId = previous = 0;
    pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0;
    stopOrbit();
    scheduleFrame();
  }
  motion.addEventListener('change', resetMotion);
  document.addEventListener('sod:audiochange', () => { if (!motion.matches) scheduleFrame(); });
  document.addEventListener('sod:themechange', () => { cacheColors(); scheduleFrame(); });
  document.addEventListener('visibilitychange', resetMotion);
  window.addEventListener('pagehide', () => { suspended = true; resetMotion(); });
  window.addEventListener('pageshow', () => { suspended = false; scheduleFrame(); });
  scheduleFrame();
})();
