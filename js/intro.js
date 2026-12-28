(() => {
  'use strict';

  const boot = document.getElementById('boot-sequence');
  if (!boot) return;
  const key = 'sod-intro-seen-v1';
  // The intro may precede the bottom-script bundle. Keep this fallback local.
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => window.SDMotion?.reduced() ?? (preference.matches || document.hidden);
  const steps = [...boot.querySelectorAll('[data-boot-step]')];
  const groups = [...boot.querySelectorAll('[data-build]')];
  const counter = document.getElementById('boot-percent');
  const phaseName = document.getElementById('boot-phase');
  const skipButton = document.getElementById('boot-skip');
  const shutterTime = 160;
  const isRunning = () => !boot.hidden;
  let frame = 0;
  let timer = 0;
  let paintObserver;
  let generation = 0;
  let returnFocus;

  function skip() {
    generation++;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    paintObserver?.disconnect();
    paintObserver = null;
    frame = timer = 0;
    window.SDMotion?.cancelWithin(boot);
    const restore = document.activeElement === skipButton && returnFocus?.isConnected;
    boot.hidden = true;
    boot.classList.remove('is-revealing', 'has-motion-stroke');
    if (restore) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function stroke(duration) {
    const path = boot.querySelector('[data-build="1"] path');
    const motion = window.SDMotion;
    if (!path || !motion || !window.anime?.svg?.createDrawable) return;
    const attributes = ['pathLength', 'draw', 'stroke-dasharray', 'stroke-dashoffset'];
    const original = attributes.map(name => path.getAttribute(name));
    motion.play('boot-stroke', path, anime => {
      boot.classList.add('has-motion-stroke');
      const drawable = anime.svg.createDrawable(path);
      const instance = anime.animate(drawable, { draw: ['0 0', '0 1'], duration, ease: 'outQuad' });
      return { stop: () => instance.cancel(), finished: instance.then(() => undefined) };
    }, () => {
      // createDrawable writes SVG attributes on the source path. Restore them
      // before replay, including when the stroke was interrupted mid-draw.
      attributes.forEach((name, i) => {
        if (original[i] === null) path.removeAttribute(name);
        else path.setAttribute(name, original[i]);
      });
    });
  }

  function run(explicit) {
    skip();
    if (reduced()) return;
    try { sessionStorage.setItem(key, '1'); } catch { /* The overlay never depends on storage. */ }
    returnFocus = document.activeElement;
    const token = generation;
    const buildTime = explicit ? 1040 : 820;
    const scale = buildTime / 820;
    const boundaries = [0, 160, 340, 560].map(time => time * scale);
    let start;
    boot.hidden = false;
    delete boot.dataset.phase;
    groups.forEach(part => part.classList.remove('is-built'));
    steps.forEach(step => step.classList.remove('is-active', 'is-done'));

    function draw(now) {
      if (token !== generation || boot.hidden) return;
      if (reduced()) return skip();
      const elapsed = Math.max(0, now - start);
      const progress = Math.min(1, elapsed / buildTime);
      const phase = boundaries.filter(time => elapsed >= time).length;
      if (Number(boot.dataset.phase) !== phase) {
        boot.dataset.phase = String(phase);
        if (phaseName) phaseName.textContent = steps[phase - 1]?.textContent.trim() || '';
        steps.forEach((item, i) => {
          item.classList.toggle('is-active', i + 1 === phase);
          item.classList.toggle('is-done', i + 1 < phase);
        });
        groups.forEach(part => part.classList.toggle('is-built', Number(part.dataset.build) <= phase));
      }
      boot.style.setProperty('--boot-progress', String(progress));
      if (counter) counter.textContent = `${String(Math.floor(progress * 100)).padStart(3, '0')}%`;
      if (progress < 1) frame = requestAnimationFrame(draw);
      else {
        frame = 0;
        steps.forEach(step => step.classList.add('is-done'));
        boot.classList.add('is-revealing');
        timer = setTimeout(() => { if (token === generation) skip(); }, shutterTime);
      }
    }
    function begin() {
      if (token !== generation || boot.hidden || start !== undefined) return;
      clearTimeout(timer);
      paintObserver?.disconnect();
      paintObserver = null;
      if (reduced()) return skip();
      start = performance.now();
      draw(start);
      stroke(boundaries[1]);
    }
    // A cold compositor can spend several phases on the very first paint.
    // The plate and skip controls are available immediately. Bound the wait
    // for browsers which advertise paint timing but never deliver an entry.
    if (!explicit && window.PerformanceObserver?.supportedEntryTypes?.includes('paint') &&
        !performance.getEntriesByType('paint').length) {
      paintObserver = new PerformanceObserver(begin);
      paintObserver.observe({ type: 'paint', buffered: true });
      timer = setTimeout(begin, 1000);
    } else begin();
  }

  const replay = () => run(true);
  window.SodIntro = { replay, skip, isRunning };
  skipButton?.addEventListener('click', skip);
  document.addEventListener('click', event => {
    if (event.target.closest('#replay-intro')) replay();
  });
  document.addEventListener('keydown', event => {
    if (!isRunning()) return;
    if (['Enter', 'Escape', ' ', 'Space', 'Spacebar'].includes(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      skip();
    } else if (event.key === 'Tab' || event.ctrlKey || event.metaKey) {
      skip(); // Never trap keyboard focus or obscure the command palette.
    }
  }, true);
  window.addEventListener('hashchange', skip);
  window.addEventListener('pagehide', skip);
  document.addEventListener('visibilitychange', () => { if (document.hidden) skip(); });
  document.addEventListener('sod:motionchange', event => { if (event.detail.reduced) skip(); });
  if (!window.SDMotion) preference.addEventListener('change', () => { if (preference.matches) skip(); });

  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch { /* First visit. */ }
  const traversal = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (traversal) return;
  if (new URLSearchParams(location.search).get('replay') === '1') replay();
  else if (!seen && !location.hash && !location.search) run(false);
})();
