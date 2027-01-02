(() => {
  'use strict';

  const boot = document.getElementById('boot-sequence');
  if (!boot) return;
  const key = 'sod-intro-seen-v1';
  // The intro may precede the bottom-script bundle. Keep this fallback local.
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.hidden || window.SDMotion?.reduced?.();
  const steps = [...boot.querySelectorAll('[data-boot-step]')];
  const parts = [...boot.querySelectorAll('[data-cue]')];
  const track = boot.querySelector('.boot-track');
  const scan = boot.querySelector('.boot-scan');
  const counter = document.getElementById('boot-percent');
  const phaseName = document.getElementById('boot-phase');
  const skipButton = document.getElementById('boot-skip');
  const buildTime = 1800;
  const boundaries = [0, 360, 760, 1240];
  const lockTime = 110;
  const shutterTime = 360;
  // at is a fallback deadline; minAt gates a beam that has already passed.
  // drawMs is per stroke. Rails, copy and radial ticks keep their own cadence.
  // The final audio bar finishes before 1800ms, including a frame of slack.
  const cues = [
    { id: 'heading-brand', at: 0 },
    { id: 'heading-label', at: 65 },
    { id: 'reticle-tl', at: 0 },
    { id: 'reticle-tr', at: 35 },
    { id: 'reticle-br', at: 70 },
    { id: 'reticle-bl', at: 105 },
    { id: 'outer-frame', at: 0, drawMs: 250, staggerMs: 18 },
    { id: 'section-rails', at: 80, drawMs: 260, staggerMs: 55 },
    { id: 'datum-guides', at: 140, drawMs: 240, staggerMs: 22 },
    { id: 'ruler-left-1', at: 170, drawMs: 130, staggerMs: 20 },
    { id: 'ruler-left-2', at: 430, drawMs: 130, staggerMs: 20 },
    { id: 'ruler-top-1', at: 290, minAt: 100, scanX: .14, drawMs: 130, staggerMs: 12 },
    { id: 'ruler-top-2', at: 690, minAt: 360, scanX: .36, drawMs: 130, staggerMs: 12 },
    { id: 'ruler-top-3', at: 1150, minAt: 760, scanX: .62, drawMs: 130, staggerMs: 12 },
    { id: 'ruler-top-4', at: 1540, minAt: 1240, scanX: .84, drawMs: 120, staggerMs: 12 },
    { id: 'topbar-brand', at: 240, minAt: 150, scanX: .10, drawMs: 180, staggerMs: 18 },
    { id: 'topbar-nav-1', at: 580, minAt: 360, scanX: .30, drawMs: 220, staggerMs: 25 },
    { id: 'topbar-nav-2', at: 740, minAt: 450, scanX: .39, drawMs: 220 },
    { id: 'topbar-nav-3', at: 900, minAt: 550, scanX: .48, drawMs: 220 },
    { id: 'topbar-nav-4', at: 1060, minAt: 650, scanX: .57, drawMs: 220 },
    { id: 'topbar-nav-5', at: 1220, minAt: 750, scanX: .66, drawMs: 220 },
    { id: 'topbar-cmd', at: 1370, minAt: 1080, scanX: .74, drawMs: 170, staggerMs: 10 },
    { id: 'topbar-theme', at: 1530, minAt: 1240, scanX: .83, drawMs: 160, staggerMs: 14 },
    { id: 'topbar-audio', at: 1650, minAt: 1440, scanX: .91, drawMs: 90, staggerMs: 15 },
    { id: 'footer-left', at: 480, minAt: 400, scanX: .18, drawMs: 150, staggerMs: 18 },
    { id: 'footer-mid', at: 1020, minAt: 800, scanX: .52, drawMs: 150, staggerMs: 14 },
    { id: 'footer-right', at: 1600, minAt: 1440, scanX: .88, drawMs: 110, staggerMs: 12 },
    { id: 'hero-eyebrow', at: 430, minAt: 400, scanX: .10, drawMs: 180, staggerMs: 25 },
    { id: 'hero-title-1', at: 540, minAt: 500, scanX: .16, drawMs: 240, staggerMs: 16, fillDelay: 160 },
    { id: 'hero-title-2', at: 640, minAt: 600, scanX: .20, drawMs: 240, staggerMs: 16, fillDelay: 160 },
    { id: 'hero-copy', at: 750, minAt: 700, scanX: .22, drawMs: 200, staggerMs: 35 },
    { id: 'hero-cta-1', at: 835, minAt: 790, scanX: .14, drawMs: 220, staggerMs: 20, fillDelay: 160 },
    { id: 'hero-cta-2', at: 920, minAt: 875, scanX: .25, drawMs: 200, staggerMs: 20 },
    { id: 'stage-frame', at: 950, minAt: 760, scanX: .46, drawMs: 260, staggerMs: 20, fillDelay: 180 },
    { id: 'compass-ring', at: 1060, minAt: 880, scanX: .55, drawMs: 260, staggerMs: 18 },
    { id: 'compass-ticks', at: 1090, minAt: 1010, scanX: .60, drawMs: 100, staggerMs: 20 },
    { id: 'core-icosahedron', at: 1200, minAt: 1120, scanX: .67, drawMs: 230, staggerMs: 22, fillDelay: 220 },
    { id: 'core-callout', at: 1410, minAt: 1320, scanX: .82, drawMs: 190, staggerMs: 18 },
    { id: 'card-main-1', at: 1180, minAt: 1120, scanX: .22, drawMs: 200, staggerMs: 18, fillDelay: 180 },
    { id: 'card-main-2', at: 1280, minAt: 1240, scanX: .44, drawMs: 200, staggerMs: 18, fillDelay: 180 },
    { id: 'card-sub-1', at: 1360, minAt: 1320, scanX: .58, drawMs: 130, staggerMs: 14 },
    { id: 'card-sub-2', at: 1460, minAt: 1420, scanX: .72, drawMs: 130, staggerMs: 14 },
    { id: 'card-sub-3', at: 1560, minAt: 1480, scanX: .86, drawMs: 130, staggerMs: 14 }
  ].map(cue => ({ ...cue, element: parts.find(part => part.dataset.cue === cue.id) }));
  const cueTimers = new Set();
  const isRunning = () => !boot.hidden;
  let frame = 0;
  let timer = 0;
  let paintObserver;
  let generation = 0;
  let returnFocus;

  function clearCueTimers() {
    cueTimers.forEach(clearTimeout);
    cueTimers.clear();
  }

  function skip() {
    generation++;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clearCueTimers();
    paintObserver?.disconnect();
    paintObserver = null;
    frame = timer = 0;
    window.SDMotion?.cancelWithin?.(boot);
    const restore = document.activeElement === skipButton;
    boot.hidden = true;
    boot.classList.remove('is-armed', 'is-locked', 'is-revealing');
    delete boot.dataset.phase;
    parts.forEach(part => part.classList.remove('is-built', 'is-filled'));
    steps.forEach(step => step.classList.remove('is-active', 'is-done'));
    track?.style.removeProperty('--boot-progress');
    scan?.style.removeProperty('--boot-progress');
    if (counter) counter.textContent = '000%';
    if (phaseName) phaseName.textContent = '';
    if (restore) {
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      // A body or a responsive-hidden replay control cannot receive focus.
      if (document.activeElement === skipButton) skipButton.blur();
    }
    returnFocus = null;
  }

  function stroke(cue) {
    const paths = [...cue.element.querySelectorAll(':is(path, circle, rect, polygon, line):not([stroke-dasharray]):not(.wire-nodraw)')];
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
    motion.play('boot-stroke', cue.element, anime => {
      const drawable = anime.svg.createDrawable(paths);
      const instance = anime.animate(drawable, {
        draw: ['0 0', '0 1'], ease: 'outCubic', duration: cue.drawMs,
        // Land the metric card before hydrating its heavier bottom meter.
        delay: (_target, i) => paths[i].classList.contains('boot-subbar') ? 100 : i * (cue.staggerMs ?? 0)
      });
      return { stop: () => instance.cancel(), finished: instance.then(() => undefined) };
    }, restorePaths, restorePaths);
  }

  function activate(cue, token) {
    const part = cue.element;
    if (!part || part.classList.contains('is-built')) return;
    part.classList.add('is-built');
    stroke(cue);
    if (!part.querySelector('.wire-fill')) return;
    const pending = setTimeout(() => {
      cueTimers.delete(pending);
      if (token === generation && !boot.hidden) part.classList.add('is-filled');
    }, cue.fillDelay ?? 180);
    cueTimers.add(pending);
  }

  function lock(token) {
    clearCueTimers();
    window.SDMotion?.cancelWithin?.(boot);
    // A suspended compositor still converges to a complete, replayable plate.
    parts.forEach(part => part.classList.add('is-built', 'is-filled'));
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
    boot.hidden = false;
    if (counter) counter.textContent = '000%';

    function draw(now) {
      if (token !== generation || boot.hidden) return;
      if (reduced()) return skip();
      const elapsed = Math.max(0, now - startedAt);
      // The beam's right border and cue thresholds share one linear clock.
      const progress = Math.min(1, elapsed / buildTime);
      let phase = 1;
      while (phase < boundaries.length && elapsed >= boundaries[phase]) phase++;
      if (Number(boot.dataset.phase) !== phase) {
        boot.dataset.phase = String(phase);
        if (phaseName) phaseName.textContent = steps[phase - 1]?.textContent.trim() || '';
        steps.forEach((item, i) => {
          item.classList.toggle('is-active', i + 1 === phase);
          item.classList.toggle('is-done', i + 1 < phase);
        });
      }
      const value = String(progress);
      track?.style.setProperty('--boot-progress', value);
      scan?.style.setProperty('--boot-progress', value);
      cues.forEach(cue => {
        if (elapsed >= cue.at || (cue.scanX != null && elapsed >= (cue.minAt ?? 0) && progress >= cue.scanX)) {
          activate(cue, token);
        }
      });
      const percent = `${String(Math.floor(progress * 100)).padStart(3, '0')}%`;
      if (counter && counter.textContent !== percent) counter.textContent = percent;
      if (progress < 1) frame = requestAnimationFrame(draw);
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
      // Commit the unbuilt state before arming an immediate replay's transitions.
      boot.getBoundingClientRect();
      boot.classList.add('is-armed');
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
