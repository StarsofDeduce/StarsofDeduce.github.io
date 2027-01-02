(() => {
  'use strict';

  const boot = document.getElementById('boot-sequence');
  if (!boot) return;
  const key = 'sod-intro-seen-v1';
  // The intro may precede the bottom-script bundle. Keep this fallback local.
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.hidden || window.SDMotion?.reduced?.();
  const steps = [...boot.querySelectorAll('[data-boot-step]')];
  const groups = [...boot.querySelectorAll('[data-build]')];
  const track = boot.querySelector('.boot-track');
  const scan = boot.querySelector('.boot-scan');
  const counter = document.getElementById('boot-percent');
  const phaseName = document.getElementById('boot-phase');
  const skipButton = document.getElementById('boot-skip');
  const buildTime = 1650;
  const boundaries = [0, 340, 740, 1240];
  const lockTime = 90;
  const shutterTime = 360;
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
    window.SDMotion?.cancelWithin?.(boot);
    const restore = document.activeElement === skipButton && returnFocus?.isConnected;
    boot.hidden = true;
    boot.classList.remove('is-locked', 'is-revealing');
    delete boot.dataset.phase;
    groups.forEach(group => {
      group.classList.remove('is-built');
      if (!group.classList.length) group.removeAttribute('class');
    });
    steps.forEach(step => step.classList.remove('is-active', 'is-done'));
    track?.style.removeProperty('--boot-progress');
    scan?.style.removeProperty('--boot-progress');
    if (restore) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  // The group fade handles dashed datums and solid registration dots.
  function stroke(group, duration) {
    const paths = [...group.querySelectorAll(':is(path, circle, rect, polygon, line):not([stroke-dasharray]):not(.wire-nodraw)')];
    const motion = window.SDMotion;
    if (!paths.length || !motion?.play || !window.anime?.svg?.createDrawable) return;
    const attributes = ['pathLength', 'draw', 'stroke-dasharray', 'stroke-dashoffset'];
    const original = paths.map(path => attributes.map(name => path.getAttribute(name)));
    function restorePaths() {
      paths.forEach((path, index) => attributes.forEach((name, i) => {
        const value = original[index][i];
        if (value === null) path.removeAttribute(name);
        else path.setAttribute(name, value);
      }));
    }
    motion.play('boot-stroke', group, anime => {
      const drawable = anime.svg.createDrawable(paths);
      // Dense groups still get most of the phase to draw their longest paths.
      const stagger = Math.min(12, duration * .28 / Math.max(1, paths.length - 1));
      const instance = anime.animate(drawable, {
        draw: ['0 0', '0 1'], ease: 'outCubic', duration: duration - (paths.length - 1) * stagger,
        delay: anime.stagger(stagger)
      });
      return { stop: () => instance.cancel(), finished: instance.then(() => undefined) };
    }, restorePaths, restorePaths);
  }

  function lock(token) {
    // Settle any delayed strokes before holding the complete drawing at 100%.
    window.SDMotion?.cancelWithin?.(boot);
    steps.forEach(step => {
      step.classList.remove('is-active');
      step.classList.add('is-done');
    });
    boot.classList.add('is-locked');
    timer = setTimeout(() => {
      if (token !== generation) return;
      boot.classList.add('is-revealing');
      timer = setTimeout(() => { if (token === generation) skip(); }, shutterTime);
    }, lockTime);
  }

  function run(explicit) {
    skip();
    if (reduced()) return;
    try { sessionStorage.setItem(key, '1'); } catch { /* The overlay never depends on storage. */ }
    returnFocus = document.activeElement;
    const token = generation;
    let startedAt;
    let elapsed = 0;
    boot.hidden = false;
    if (counter) counter.textContent = '000%';

    function draw(now) {
      if (token !== generation || boot.hidden) return;
      if (reduced()) return skip();
      // Catch up to the build clock after stalls, but never jump over a phase.
      elapsed = Math.max(elapsed, Math.min(now - startedAt, elapsed + 50));
      const fraction = Math.min(1, elapsed / buildTime);
      // Blend smoothstep with a steady sweep so both ends keep moving.
      const progress = fraction * (.55 + .45 * fraction * (3 - 2 * fraction));
      let phase = 1;
      while (phase < boundaries.length && elapsed >= boundaries[phase]) phase++;
      if (Number(boot.dataset.phase) !== phase) {
        boot.dataset.phase = String(phase);
        if (phaseName) phaseName.textContent = steps[phase - 1]?.textContent.trim() || '';
        steps.forEach((item, i) => {
          item.classList.toggle('is-active', i + 1 === phase);
          item.classList.toggle('is-done', i + 1 < phase);
        });
        groups.forEach(part => {
          const step = Number(part.dataset.build);
          if (step > phase || part.classList.contains('is-built')) return;
          part.classList.add('is-built');
          if (step === phase && progress < 1) stroke(part, (boundaries[step] ?? buildTime) - elapsed);
        });
      }
      const value = String(progress);
      track?.style.setProperty('--boot-progress', value);
      scan?.style.setProperty('--boot-progress', value);
      const percent = `${String(Math.floor(progress * 100)).padStart(3, '0')}%`;
      if (counter && counter.textContent !== percent) counter.textContent = percent;
      if (fraction < 1) frame = requestAnimationFrame(draw);
      else {
        frame = 0;
        lock(token);
      }
    }
    function begin() {
      if (token !== generation || boot.hidden || startedAt !== undefined) return;
      clearTimeout(timer);
      paintObserver?.disconnect();
      paintObserver = null;
      if (reduced()) return skip();
      startedAt = performance.now();
      draw(startedAt);
    }
    // The plate is visible immediately. Defer its first stroke until paint and
    // the deferred motion bundle are both ready, with one bounded fallback.
    function painted() {
      if (token !== generation || boot.hidden) return;
      paintObserver?.disconnect();
      paintObserver = null;
      if (window.SDMotion || document.readyState === 'complete') begin();
      else document.addEventListener('DOMContentLoaded', begin, { once: true });
    }
    timer = setTimeout(begin, 1000);
    // A cold compositor can spend several phases on the very first paint.
    // The plate and skip controls are available immediately. Bound the wait
    // for browsers which advertise paint timing but never deliver an entry.
    if (!explicit && window.PerformanceObserver?.supportedEntryTypes?.includes('paint') &&
        !performance.getEntriesByType('paint').length) {
      paintObserver = new PerformanceObserver(painted);
      paintObserver.observe({ type: 'paint', buffered: true });
    } else painted();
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
  preference.addEventListener('change', () => { if (preference.matches && isRunning()) skip(); });

  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch { /* First visit. */ }
  const traversal = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (traversal) return;
  if (new URLSearchParams(location.search).get('replay') === '1') replay();
  else if (!seen && !location.hash && !location.search) run(false);
})();
