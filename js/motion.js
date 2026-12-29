(() => {
  'use strict';

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const runs = new Map();
  const closing = new Set();
  let suspended = false;
  const reduced = () => suspended || preference.matches || document.hidden;
  const within = (root, element) => root === element || root.contains(element);

  function cancel(key, element) {
    runs.get(element)?.get(key)?.cancel();
  }

  function play(key, element, start, settle) {
    let done = false;
    let adapter;
    const run = { cancel: () => finish(true) };

    function stopAdapter() {
      try { adapter?.stop(); } catch { /* A failed adapter must not block cleanup. */ }
    }

    function finish(stop = false) {
      if (done) return;
      done = true;
      if (keyed.get(key) === run) {
        keyed.delete(key);
        if (!keyed.size) runs.delete(element);
      }
      if (stop) stopAdapter();
      adapter = null;
      try { settle(); } catch { /* Keep unrelated effects and navigation operational. */ }
    }

    // Reserve the slot first. Stopping or settling the previous run can itself
    // call play(), and that newer request must win before this one starts.
    let keyed = runs.get(element);
    if (!keyed) runs.set(element, keyed = new Map());
    const previous = keyed.get(key);
    keyed.set(key, run);
    previous?.cancel();
    if (done) return run.cancel;
    if (!element?.isConnected || reduced() || !window.anime ||
        [...closing].some(root => within(root, element))) {
      finish();
      return run.cancel;
    }
    try {
      adapter = start(window.anime);
      const finished = adapter?.finished;
      // Observe rejection even if start() synchronously cancelled this run.
      if (typeof finished?.then === 'function') {
        Promise.resolve(finished).then(() => finish(), () => finish(true));
      }
      if (done) {
        stopAdapter();
        adapter = null;
      } else if (typeof adapter?.stop !== 'function' || typeof finished?.then !== 'function' ||
                 !element.isConnected || reduced()) finish(true);
    } catch {
      finish(true);
    }
    return run.cancel;
  }

  function cancelWithin(root) {
    if (!root?.contains || closing.has(root)) return;
    closing.add(root);
    resetPointers(root);
    try {
      // Collect before callbacks can detach a sibling or tear down the root.
      const pending = [];
      for (const [element, keyed] of runs) {
        if (within(root, element)) pending.push(...keyed.values());
      }
      for (const run of pending) run.cancel();
    } finally {
      closing.delete(root);
    }
  }

  function change(reason) {
    if (reduced()) {
      resetPointers();
      for (const keyed of [...runs.values()]) {
        for (const run of [...keyed.values()]) run.cancel();
      }
    }
    document.dispatchEvent(new CustomEvent('sod:motionchange', {
      bubbles: true, detail: { reduced: reduced(), reason }
    }));
  }

  const adapter = animation => ({ stop: () => animation.cancel(), finished: animation.then(() => undefined) });
  const pills = new WeakMap();

  function glidePill(container, activeEl, pillEl = container?.querySelector(':scope > .sd-glide-pill')) {
    if (!container) return;
    if (!pillEl) {
      pillEl = document.createElement('span');
      pillEl.className = 'sd-glide-pill';
      pillEl.setAttribute('aria-hidden', 'true');
      container.append(pillEl);
    }
    const rect = activeEl?.getBoundingClientRect();
    if (!rect?.width || !rect.height || !container.contains(activeEl)) {
      cancel('glide', pillEl);
      pills.delete(pillEl);
      pillEl.hidden = true;
      return;
    }
    const box = container.getBoundingClientRect();
    // Work in the scroll container's padding box, including fractional tab widths.
    const target = {
      x: rect.left - box.left + container.scrollLeft - container.clientLeft,
      y: rect.top - box.top + container.scrollTop - container.clientTop,
      width: rect.width, height: rect.height
    };
    const previous = pills.get(pillEl);
    if (previous && Object.keys(target).every(k => previous.target[k] === target[k]) && !pillEl.hidden) return;
    // Snapshot the in-flight position before play() settles the old request.
    const position = { ...previous?.position };
    const paint = state => {
      pillEl.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`;
      pillEl.style.width = `${state.width}px`;
      pillEl.style.height = `${state.height}px`;
    };
    const settle = () => {
      Object.assign(position, target);
      pills.set(pillEl, { position, target });
      paint(position);
    };
    pillEl.hidden = false;
    if (!previous) return settle();
    return play('glide', pillEl, anime => {
      pills.set(pillEl, { position, target });
      paint(position);
      return adapter(anime.animate(position, {
        ...target, duration: 380, ease: anime.spring({ duration: 380, bounce: .18 }).ease, onUpdate: () => paint(position)
      }));
    }, settle);
  }

  function revealStagger(elements, { distance = 12, duration = 280, stagger = 36, delay = 0 } = {}) {
    const list = Array.from(elements).filter(el => el?.style);
    let spacing;
    const stops = list.map((el, i) => play('reveal', el, anime => {
      spacing ??= anime.stagger(stagger);
      const state = { fraction: 0 };
      const paint = () => {
        el.style.setProperty('--sd-arrival', `${(1 - state.fraction) * distance}px`);
        el.style.setProperty('--sd-opacity', String(state.fraction));
      };
      paint();
      el.classList.add('sd-revealing');
      return adapter(anime.animate(state, {
        fraction: 1, duration, delay: delay + spacing(el, i, list), ease: 'outCubic', onUpdate: paint
      }));
    }, () => {
      el.classList.remove('sd-revealing');
      el.style.removeProperty('--sd-arrival');
      el.style.removeProperty('--sd-opacity');
    }));
    return () => stops.forEach(stop => stop());
  }

  // View changes already cancel the outgoing panel. Limit the entrance to
  // the leading rows and leave restored reader scroll positions untouched.
  document.addEventListener('sod:viewchange', () => {
    const panel = document.querySelector('.view-panel.is-active');
    if (!panel || panel.closest('.is-returning') || reduced()) return;
    revealStagger([...panel.querySelectorAll('[data-spotlight-card]')].slice(0, 8));
  });

  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const canTrack = () => fine.matches && !reduced();
  const pulls = new WeakMap();
  function pull(el, x, y) {
    pulls.set(el, { x, y });
    el.style.setProperty('--sd-pull-x', `${x}px`);
    el.style.setProperty('--sd-pull-y', `${y}px`);
  }
  function release(el, instant) {
    const offset = pulls.get(el);
    if (!offset) return;
    const clear = () => {
      pulls.delete(el);
      el.style.removeProperty('--sd-pull-x');
      el.style.removeProperty('--sd-pull-y');
    };
    if (instant || !canTrack()) return clear();
    play('magnet', el, anime => adapter(anime.animate(offset, {
      x: 0, y: 0, duration: 420, ease: anime.spring({ duration: 420, bounce: .26 }).ease,
      onUpdate: () => pull(el, offset.x, offset.y)
    })), clear);
  }

  // Delegation covers new cards after swaps and filter changes. Keep at most
  // one layout read per frame per effect, even when callers bind a subtree again.
  function pointerEffect(selector, move, leave) {
    const roots = new WeakSet();
    let current, x, y, frame;
    function stop(root, instant = true) {
      if (!current || (root && !within(root, current))) return;
      cancelAnimationFrame(frame);
      frame = 0;
      leave(current, instant);
      current = null;
    }
    function paint() {
      frame = 0;
      if (!current?.isConnected || !canTrack()) return stop();
      const rect = current.getBoundingClientRect();
      if (!rect.width || !rect.height) return stop();
      move(current, x - rect.left, y - rect.top, rect);
    }
    function track(event) {
      if (event.pointerType === 'touch' || !canTrack()) return stop();
      const el = event.target.closest?.(selector);
      if (current !== el) stop(null, false);
      if (!el) return;
      current = el;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function out(event) {
      if (current && !current.contains(event.relatedTarget)) stop(null, false);
    }
    function bind(root = document) {
      if (!root?.addEventListener || roots.has(root) || roots.has(root.getRootNode?.())) return;
      roots.add(root);
      root.addEventListener('pointermove', track, { passive: true });
      root.addEventListener('pointerout', out, { passive: true });
      root.addEventListener('pointerleave', event => {
        if (event.target === current) stop(null, false);
      }, { capture: true, passive: true });
      root.addEventListener('pointercancel', () => stop(), { passive: true });
    }
    bind();
    return { bind, stop };
  }
  const spots = pointerEffect('.sd-spotlight, [data-spotlight-card]', (el, x, y) => {
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    if (!el.classList.contains('sd-lit')) el.classList.add('sd-lit');
  }, el => el.classList.remove('sd-lit'));
  const magnets = pointerEffect('[data-magnetic]', (el, x, y, rect) => {
    cancel('magnet', el);
    const axis = (offset, length) => Math.max(-3, Math.min(3, (offset / length - .5) * 6));
    pull(el, axis(x, rect.width), axis(y, rect.height));
  }, release);
  function resetPointers(root) {
    spots.stop(root);
    magnets.stop(root);
  }
  fine.addEventListener('change', () => resetPointers());
  window.addEventListener('blur', () => resetPointers());

  window.SDMotion = {
    reduced, play, cancel, cancelWithin, glidePill, revealStagger,
    bindSpotlights: spots.bind, bindMagnet: magnets.bind
  };

  preference.addEventListener('change', () => change('preference'));
  document.addEventListener('visibilitychange', () => change('visibility'));
  window.addEventListener('pagehide', () => { suspended = true; change('pagehide'); });
  window.addEventListener('pageshow', () => {
    if (!suspended) return;
    suspended = false;
    change('pageshow');
  });
})();
