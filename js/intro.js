(() => {
  'use strict';

  const boot = document.getElementById('boot-sequence');
  if (!boot) return;
  const key = 'sod-intro-seen-v1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [...boot.querySelectorAll('[data-boot-step]')];
  const groups = [...boot.querySelectorAll('[data-build]')];
  const counter = document.getElementById('boot-percent');
  const phaseName = document.getElementById('boot-phase');
  const skipButton = document.getElementById('boot-skip');
  const buildTime = 2120;
  const shutterTime = 380;
  const isRunning = () => !boot.hidden;
  let frame, finishTimer, start, returnFocus;

  function skip() {
    cancelAnimationFrame(frame);
    clearTimeout(finishTimer);
    const restore = document.activeElement === skipButton;
    boot.hidden = true;
    boot.classList.remove('is-revealing');
    if (restore) returnFocus?.focus({ preventScroll: true });
  }

  function draw(now) {
    const progress = Math.max(0, Math.min(1, (now - start) / buildTime));
    const phase = Math.min(4, 1 + Math.floor(progress * 4));
    if (Number(boot.dataset.phase) !== phase) {
      boot.dataset.phase = String(phase);
      phaseName.textContent = steps[phase - 1].textContent.trim();
      steps.forEach((item, i) => {
        item.classList.toggle('is-active', i + 1 === phase);
        item.classList.toggle('is-done', i + 1 < phase);
      });
      groups.forEach(part => part.classList.toggle('is-built', Number(part.dataset.build) <= phase));
    }
    boot.style.setProperty('--boot-progress', progress);
    counter.textContent = `${String(Math.floor(progress * 100)).padStart(3, '0')}%`;
    if (progress < 1) {
      frame = requestAnimationFrame(draw);
    } else {
      steps.at(-1).classList.add('is-done');
      boot.classList.add('is-revealing');
      finishTimer = setTimeout(skip, shutterTime);
    }
  }

  function replay() {
    skip();
    if (reduced.matches) return;
    try { sessionStorage.setItem(key, '1'); } catch { /* The overlay never depends on storage. */ }
    returnFocus = document.activeElement;
    boot.hidden = false;
    delete boot.dataset.phase;
    start = performance.now();
    draw(start);
  }

  window.SodIntro = { replay, skip, isRunning };
  skipButton.addEventListener('click', skip);
  document.addEventListener('click', event => {
    if (event.target.closest('#replay-intro')) replay();
  });
  document.addEventListener('keydown', event => {
    if (!isRunning()) return;
    if (['Enter', 'Escape', ' ', 'Space', 'Spacebar'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      skip();
    } else if (event.key === 'Tab' || event.ctrlKey || event.metaKey) {
      skip(); // Never trap keyboard focus or obscure the command palette.
    }
  }, true);
  window.addEventListener('hashchange', skip);
  window.addEventListener('pagehide', skip);
  reduced.addEventListener('change', () => { if (reduced.matches) skip(); });

  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch { /* First visit. */ }
  if (!seen && (!location.hash || location.hash === '#overview')) replay();
})();
