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

  function play(key, element, start, settle, onCancel) {
    let done = false;
    let adapter;
    const run = { cancel: () => finish(true), complete: () => finish(false, true) };

    function stopAdapter() {
      try { adapter?.stop(); } catch { /* A failed adapter must not block cleanup. */ }
    }

    function finish(cancelled = false, stop = cancelled) {
      if (done) return;
      done = true;
      if (keyed.get(key) === run) {
        keyed.delete(key);
        if (!keyed.size) runs.delete(element);
      }
      if (stop) stopAdapter();
      adapter = null;
      // A replacement must inherit the last painted frame, including during a delay.
      try { (cancelled ? onCancel : settle)?.(); } catch { /* Isolate caller cleanup. */ }
    }

    // Reserve the slot first. Stopping or cancelling the previous run can itself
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
        Promise.resolve(finished).then(() => finish(false), () => finish(true));
      }
      if (done) {
        stopAdapter();
        adapter = null;
      } else if (typeof adapter?.stop !== 'function' || typeof finished?.then !== 'function' ||
                 !element.isConnected) finish(true);
      else if (reduced()) run.complete();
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
      // A suspended page cannot paint another frame. Complete only the current
      // requests, just like calls made with reduced motion already enabled.
      for (const keyed of [...runs.values()]) {
        for (const run of [...keyed.values()]) run.complete();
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
    if (previous?.target && !pillEl.hidden && !reduced() &&
        Object.keys(target).every(k => previous.target[k] === target[k])) return;
    // The animated object is also the source of truth for the next retarget.
    const position = previous?.position ?? { ...target };
    const paint = () => {
      pillEl.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      pillEl.style.width = `${position.width}px`;
      pillEl.style.height = `${position.height}px`;
    };
    const settle = () => {
      Object.assign(position, target);
      pills.set(pillEl, { position, target });
      paint();
    };
    pillEl.hidden = false;
    if (!previous) return settle();
    return play('glide', pillEl, anime => {
      pills.set(pillEl, { position, target });
      return adapter(anime.animate(position, {
        ...target, duration: 360, ease: anime.spring({ duration: 360, bounce: .14 }).ease, onUpdate: paint
      }));
    }, settle, () => pills.set(pillEl, { position }));
  }

  function finishReveal(el, transform = '', opacity = '') {
    el.style.transform = transform;
    el.style.opacity = opacity;
    el.classList.remove('sd-revealing');
    el.style.removeProperty('--sd-arrival');
  }

  // Anime interpolates matching numeric components. Keep the browser's whole
  // matrix on handoff, including any rotation or non-uniform scale.
  function pose(x, y, scale, source = '') {
    if (source.startsWith('matrix3d(')) {
      return `matrix3d(${scale},0,0,0,0,${scale},0,0,0,0,1,0,${x},${y},0,1)`;
    }
    if (source.startsWith('matrix(')) return `matrix(${scale},0,0,${scale},${x},${y})`;
    return `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }

  // Entrances, exits and staggered items share a slot. The marker survives a
  // cancellation so even a separate cancelWithin() followed by a reversal can
  // start at the rendered pose. Only a fresh entrance needs priming.
  function fade(el, { x = 0, y = 0, scale = 1, duration, delay = 0, bounce, ease, out = false }) {
    let stop;
    const finished = new Promise(resolve => {
      stop = play('reveal', el, anime => {
        const live = out || el.classList.contains('sd-revealing');
        const style = live && getComputedStyle(el);
        const state = {
          pose: live ? (style.transform === 'none' ? pose(0, 0, 1) : style.transform) : pose(x, y, scale),
          alpha: live ? Number(style.opacity) : 0
        };
        const paint = () => {
          el.style.transform = state.pose;
          el.style.opacity = String(Math.max(0, Math.min(1, state.alpha)));
        };
        el.style.setProperty('--sd-arrival', '0px');
        el.classList.add('sd-revealing');
        paint();
        return adapter(anime.animate(state, {
          pose: out ? pose(x, y, scale, state.pose) : pose(0, 0, 1, state.pose),
          alpha: out ? 0 : 1, duration, delay,
          ease: ease ?? anime.spring?.({ duration, bounce }).ease ?? 'outExpo', onUpdate: paint
        }));
      }, () => {
        if (out) finishReveal(el, pose(x, y, scale), '0');
        else finishReveal(el);
        resolve(true);
      }, () => resolve(false));
    });
    return { stop, finished };
  }

  function animateIn(el, { x = 0, y = 14, scale = .985, duration = 280, delay = 0, bounce = .12 } = {}) {
    if (!el?.style) return Promise.resolve(false);
    return fade(el, { x, y, scale, duration, delay, bounce }).finished;
  }

  function animateOut(el, { x = 0, y = -8, scale = .985, duration = 150 } = {}) {
    if (!el?.style) return Promise.resolve(false);
    return fade(el, { x, y, scale, duration, ease: 'outCubic', out: true }).finished;
  }

  function revealStagger(elements, {
    distance = 12, x = 0, y = distance, duration = 280, stagger = 36, delay = 0, scale = 1
  } = {}) {
    const items = Array.from(elements).filter(el => el?.style);
    const effects = items.map((el, i) => fade(el, {
      x, y, scale, duration, delay: delay + stagger * i, ease: 'outExpo'
    }));
    return () => effects.forEach(effect => effect.stop());
  }

  function countTo(el, targetValue, { duration = 420, pad = 0 } = {}) {
    if (!el || !Number.isFinite(Number(targetValue))) return;
    const target = Math.round(Number(targetValue));
    const state = { value: parseInt(el.textContent.replace(/,/g, ''), 10) || 0 };
    const write = value => {
      const n = Math.round(value);
      const text = (n < 0 ? '-' : '') + String(Math.abs(n)).padStart(pad, '0');
      if (el.textContent !== text) el.textContent = text;
    };
    if (state.value === target) {
      cancel('count', el);
      return write(target);
    }
    return play('count', el, anime => {
      write(state.value);
      return adapter(anime.animate(state, {
        value: target, duration, ease: 'outExpo', onUpdate: () => write(state.value)
      }));
    }, () => write(target));
  }

  function sweep(el) {
    const clear = () => {
      el.style.transform = '';
      el.style.opacity = '';
    };
    return play('scan', el, anime => {
      const state = { progress: 0 };
      const paint = () => {
        el.style.transform = `scaleX(${state.progress})`;
        el.style.opacity = String(.65 * Math.sin(Math.PI * state.progress));
      };
      paint();
      return adapter(anime.animate(state, {
        progress: 1, duration: 350, ease: 'outQuad', onUpdate: paint
      }));
    }, clear, clear);
  }

  const panelItems = '[data-spotlight-card], .dossier-band > *, .system-card, .intel-item, .identity-card';
  let panelToken = 0;
  let panelRun;

  function clearPanel(panel) {
    if (!runs.get(panel)?.has('reveal')) finishReveal(panel);
    // The midpoint may have cancelled a child stagger via cancelWithin().
    // Discard held frames only once the host has hidden the outgoing panel.
    if (panel.hidden || panel.getAttribute('aria-hidden') === 'true') {
      for (const el of panel.querySelectorAll('.sd-revealing')) {
        if (!runs.get(el)?.has('reveal')) finishReveal(el);
      }
    }
  }

  function releasePanels(job, keep) {
    job.effect?.stop();
    job.stopScan?.();
    for (const panel of [job.from, job.to]) {
      if (panel !== keep) clearPanel(panel);
    }
  }

  async function transitionPanels(fromEl, toEl, {
    direction = 1, scanEl = null, onMidpoint = null, staggerSelector = panelItems
  } = {}) {
    const token = ++panelToken;
    const instant = reduced() || !window.anime || !fromEl || !toEl || fromEl === toEl;
    if (panelRun) {
      // Navigation may already point at the destination while the old panel
      // is still leaving. Continue from whichever one actually owns the screen.
      if (fromEl === panelRun.from || fromEl === panelRun.to) fromEl = panelRun.visible;
      releasePanels(panelRun, instant ? null : fromEl);
      panelRun = null;
    }
    if (instant) {
      onMidpoint?.();
      return true;
    }
    const job = panelRun = { from: fromEl, to: toEl, visible: fromEl };
    try {
      if (scanEl) job.stopScan = sweep(scanEl);
      if (fromEl !== toEl) {
        job.effect = fade(fromEl, { out: true, x: -14 * direction, duration: 130, ease: 'outCubic' });
        if (!await job.effect.finished || token !== panelToken) return false;
      }
      job.visible = toEl;
      onMidpoint?.();
      if (token !== panelToken) return false;
      if (fromEl !== toEl) clearPanel(fromEl);
      if (reduced()) return true;

      const children = [];
      if (staggerSelector && fromEl !== toEl) {
        for (const el of toEl.querySelectorAll(staggerSelector)) {
          if (!el.getClientRects().length || el.closest('[aria-hidden="true"]') ||
              getComputedStyle(el).visibility !== 'visible') continue;
          children.push(el);
          if (children.length === 8) break;
        }
      }
      job.effect = fade(toEl, { x: 16 * direction, duration: 240, ease: 'outQuint' });
      revealStagger(children, { distance: 10, duration: 260, stagger: 28, delay: 30 });
      return await job.effect.finished && token === panelToken;
    } finally {
      // A later navigation owns its own cleanup, even on a reentrant midpoint.
      if (token === panelToken) {
        releasePanels(job);
        panelRun = null;
      }
    }
  }

  let finishView;
  function withViewTransition(mutateFn, { x = null, y = null, className = '' } = {}) {
    finishView?.();
    if (reduced() || typeof document.startViewTransition !== 'function') return mutateFn();
    const root = document.documentElement;
    const previous = new Map();
    const classes = className.split(/\s+/).filter(name => name && !root.classList.contains(name));
    const cleanup = () => {
      if (finishView !== cleanup) return;
      finishView = null;
      if (classes.length) root.classList.remove(...classes);
      for (const [name, value] of previous) root.style.setProperty(name, value);
    };
    finishView = cleanup;
    let applied = false;
    const mutate = () => {
      if (applied) return;
      applied = true;
      return mutateFn();
    };
    try {
      for (const [name, value] of [['--vt-x', x], ['--vt-y', y]]) {
        if (value == null) continue;
        previous.set(name, root.style.getPropertyValue(name));
        root.style.setProperty(name, `${value}px`);
      }
      if (classes.length) root.classList.add(...classes);
      const transition = document.startViewTransition(mutate);
      // Skipping a snapshot rejects ready, including when a second click wins.
      transition.ready?.catch(() => {});
      transition.updateCallbackDone?.catch(() => {});
      return transition.finished.finally(cleanup).catch(mutate);
    } catch {
      cleanup();
      return mutate();
    }
  }

  // View changes already cancel the outgoing panel. Limit the entrance to
  // the leading rows and leave restored reader scroll positions untouched.
  document.addEventListener('sod:viewchange', () => {
    const panel = document.querySelector('.view-panel.is-active');
    if (!panel || panel === panelRun?.to || panel.closest('.is-returning') || reduced()) return;
    revealStagger([...panel.querySelectorAll('[data-spotlight-card]')].slice(0, 8));
  });

  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const canTrack = () => fine.matches && !reduced();
  const wide = matchMedia('(min-width: 901px)');
  const parallaxStages = new WeakMap();
  const displaced = new Set();

  function bindParallax(stageEl, layers = []) {
    if (!stageEl?.addEventListener) return () => {};
    parallaxStages.get(stageEl)?.();
    const items = layers.filter(layer => layer?.el?.style).map(({ el, depthX = 12, depthY = 8 }) => ({
      el, depthX, depthY, x: 0, y: 0
    }));
    if (!items.length) return () => {};
    let frame = 0, targetX = 0, targetY = 0, pointer;
    // A stage may be removed while the pointer is resting off-center.
    const handle = typeof WeakRef === 'function' ? new WeakRef(reset) : { deref: () => reset };
    const enabled = () => wide.matches && canTrack() && stageEl.isConnected;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    function reset(root) {
      if (root && !within(root, stageEl)) return;
      if (frame) cancelAnimationFrame(frame);
      frame = targetX = targetY = 0;
      pointer = null;
      if (!displaced.delete(handle)) return;
      for (const item of items) {
        item.x = item.y = 0;
        if (item.inline !== undefined) item.el.style.transform = item.inline;
        item.inline = undefined;
      }
    }
    function draw() {
      frame = 0;
      if (!enabled()) return reset();
      if (pointer) {
        const rect = stageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return reset();
        const axis = fraction => Math.max(-1, Math.min(1, 2 * fraction - 1));
        targetX = axis((pointer.clientX - rect.left) / rect.width);
        targetY = axis((pointer.clientY - rect.top) / rect.height);
        pointer = null;
        // Preserve stylesheet transforms (e.g. skewed hero art). Batch these
        // reads before the first write and reuse them until the pointer leaves.
        for (const item of items) {
          if (item.inline !== undefined) continue;
          item.inline = item.el.style.transform;
          const transform = item.inline || getComputedStyle(item.el).transform;
          item.base = transform === 'none' ? '' : transform;
        }
      }
      let moving = false;
      for (const item of items) {
        const dx = targetX * item.depthX - item.x;
        const dy = targetY * item.depthY - item.y;
        const settled = Math.abs(dx) < .05 && Math.abs(dy) < .05;
        item.x += dx * (settled ? 1 : .11);
        item.y += dy * (settled ? 1 : .11);
        moving ||= !settled;
        item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) ${item.base}`;
      }
      if (moving) schedule();
      else if (!targetX && !targetY) reset();
    }
    function move(event) {
      if (!enabled() || event.pointerType === 'touch') return;
      displaced.add(handle);
      pointer = event;
      schedule();
    }
    function leave() {
      if (!displaced.has(handle)) return;
      pointer = null;
      targetX = targetY = 0;
      schedule();
    }
    function cleanup() {
      reset();
      stageEl.removeEventListener('pointermove', move);
      stageEl.removeEventListener('pointerleave', leave);
      stageEl.removeEventListener('pointercancel', leave);
      if (parallaxStages.get(stageEl) === cleanup) parallaxStages.delete(stageEl);
    }
    parallaxStages.set(stageEl, cleanup);
    stageEl.addEventListener('pointermove', move, { passive: true });
    stageEl.addEventListener('pointerleave', leave, { passive: true });
    stageEl.addEventListener('pointercancel', leave, { passive: true });
    return cleanup;
  }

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
    })), clear, () => { if (!canTrack() || closing.size) clear(); });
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
    for (const handle of displaced) {
      const reset = handle.deref();
      if (reset) reset(root);
      else displaced.delete(handle);
    }
  }
  wide.addEventListener('change', () => resetPointers());
  fine.addEventListener('change', () => resetPointers());
  window.addEventListener('blur', () => resetPointers());

  window.SDMotion = {
    reduced, play, cancel, cancelWithin, glidePill, revealStagger, animateIn, animateOut,
    transitionPanels, bindParallax, countTo, withViewTransition,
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
