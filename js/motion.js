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
      finishView?.();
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

  const playback = animation => ({ stop: () => animation.cancel(), finished: animation.finished });
  const pills = new WeakMap();
  const glideDuration = 220, steps = 48;
  const curves = new Map();
  // Anime's ease spans the entire decay tail. Sample its visible portion once
  // and hand the curve to the compositor with an explicit wall-clock duration.
  function spring(duration, bounce) {
    const key = duration + ':' + bounce;
    if (!curves.has(key)) {
      const { ease } = window.anime.spring({ duration, bounce });
      const samples = Array.from({ length: steps + 1 }, (_, i) =>
        i === steps ? 1 : +ease(.65 * i / steps).toFixed(6));
      curves.set(key, { samples, easing: `linear(${samples})` });
    }
    return curves.get(key);
  }

  // Read the compositor clock only on retarget. Interpolate the exact segment
  // on screen to recover position and velocity in px/ms for all four axes.
  function glideFrames({ target: start, path, animation }, target) {
    let from = start;
    const speed = [0, 0, 0, 0];
    if (animation) {
      const t = Math.min(steps, (animation.currentTime || 0) * steps / glideDuration);
      const i = Math.min(steps - 1, Math.floor(t));
      from = path[i].map((v, axis) => {
        const delta = path[i + 1][axis] - v;
        speed[axis] = delta * steps / glideDuration;
        return v + (t - i) * delta;
      });
    }
    return spring(glideDuration, .12).samples.map((progress, i) => {
      const t = i / steps;
      // Preserve the exact first segment slope after sampling. The incoming
      // speed then decays quickly enough to handle a full reversal.
      const carry = glideDuration * t * (1 - t) ** 8;
      return from.map((v, axis) => {
        const value = i === 1 && animation ? v + speed[axis] * glideDuration / steps :
          v + (target[axis] - v) * progress + speed[axis] * carry;
        return axis < 2 ? value : Math.max(1, value);
      });
    });
  }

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
    const target = [
      rect.left - box.left + container.scrollLeft - container.clientLeft,
      rect.top - box.top + container.scrollTop - container.clientTop,
      rect.width, rect.height
    ];
    const previous = pills.get(pillEl);
    if (previous && !pillEl.hidden && !reduced() &&
        target.every((value, i) => previous.target[i] === value)) return;
    const path = previous && !reduced() && window.anime?.spring && pillEl.animate &&
      glideFrames(previous, target);
    cancel('glide', pillEl);
    pillEl.hidden = false;
    // Commit the destination box once. The inverse transform restores the
    // current pose, so every subsequent frame, including landing, is layout-free.
    const [x, y, width, height] = target;
    if (previous?.target[2] !== width) pillEl.style.width = width + 'px';
    if (previous?.target[3] !== height) pillEl.style.height = height + 'px';
    pillEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const settle = () => pills.set(pillEl, { target });
    if (!path) return settle();
    return play('glide', pillEl, () => {
      const animation = pillEl.animate(path.map(([left, top, w, h]) => ({
        transform: `translate3d(${left}px, ${top}px, 0) scale(${w / width}, ${h / height})`
      })), { duration: glideDuration, easing: 'linear' });
      pills.set(pillEl, { target, path, animation });
      return playback(animation);
    }, settle, settle);
  }

  function finishReveal(el, transform = '', opacity = '') {
    el.style.transform = transform;
    el.style.opacity = opacity;
    el.classList.remove('sd-revealing');
    el.style.removeProperty('--sd-arrival');
  }

  const pose = (x, y, scale) => `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

  // Keep the current frame only on a reversal. A new entrance, an interrupted
  // exit and a delayed card all use the same cancellable slot.
  function fade(el, { x = 0, y = 0, scale = 1, duration, delay = 0, bounce = .1, out = false }) {
    let stop;
    const finished = new Promise(resolve => {
      stop = play('reveal', el, () => {
        const live = out || el.classList.contains('sd-revealing');
        const style = live && getComputedStyle(el);
        const start = live ? { transform: style.transform, opacity: style.opacity } :
          { transform: pose(x, y, scale), opacity: 0 };
        const end = { transform: out ? pose(x, y, scale) : pose(0, 0, 1), opacity: out ? 0 : 1 };
        el.style.setProperty('--sd-arrival', '0px');
        el.classList.add('sd-revealing');
        const animation = el.animate([start, end], {
          duration, delay, fill: 'backwards',
          easing: out ? 'cubic-bezier(.32,0,.67,0)' : spring(duration, bounce).easing
        });
        return {
          finished: animation.finished,
          stop() {
            try { if (el.isConnected && !reduced()) animation.commitStyles(); }
            finally { animation.cancel(); }
          }
        };
      }, () => {
        if (out) finishReveal(el, pose(x, y, scale), '0');
        else finishReveal(el);
        resolve(true);
      }, () => resolve(false));
    });
    return { stop, finished };
  }

  function animateIn(el, { x = 0, y = 8, scale = .98, duration = 190, delay = 0, bounce = .1 } = {}) {
    if (!el?.style) return Promise.resolve(false);
    return fade(el, { x, y, scale, duration, delay, bounce }).finished;
  }

  function animateOut(el, { x = 0, y = -6, scale = .98, duration = 120 } = {}) {
    if (!el?.style) return Promise.resolve(false);
    return fade(el, { x, y, scale, duration, out: true }).finished;
  }

  function revealStagger(elements, {
    distance = 8, x = 0, y = distance, duration = 180, stagger = 16, delay = 0, scale = 1
  } = {}) {
    const items = Array.from(elements).filter(el => el?.style);
    const effects = items.map((el, i) => fade(el, {
      x, y, scale, duration, delay: delay + Math.min(80, stagger * i)
    }));
    return () => effects.forEach(effect => effect.stop());
  }

  function countTo(el, targetValue, { duration = 160, pad = 0 } = {}) {
    if (!el || !Number.isFinite(Number(targetValue))) return;
    const target = Math.round(Number(targetValue));
    const text = (target < 0 ? '-' : '') + String(Math.abs(target)).padStart(pad, '0');
    if (el.textContent === text) return;
    // Switch the channel number once. Rolling the label avoids reshaping the
    // text and laying out the entire top bar on every intermediate integer.
    const y = target < parseInt(el.textContent, 10) ? -5 : 5;
    el.textContent = text;
    return play('count', el, () => {
      const animation = el.animate([
        { transform: pose(0, y, 1), opacity: .35 }, { transform: pose(0, 0, 1), opacity: 1 }
      ], { duration: Math.min(duration, 160), easing: 'cubic-bezier(.2,.8,.2,1)' });
      return playback(animation);
    });
  }

  function sweep(el) {
    return play('scan', el, () => {
      const animation = el.animate([
        { transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(.55)', opacity: .65 },
        { transform: 'scaleX(1)', opacity: 0 }
      ], { duration: 260, easing: 'ease-out' });
      return playback(animation);
    });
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
        job.effect = fade(fromEl, { out: true, x: -8 * direction, duration: 80 });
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
      job.effect = fade(toEl, { x: 10 * direction, duration: 180 });
      revealStagger(children);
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
    let transition;
    const cleanup = () => {
      if (finishView !== cleanup) return;
      finishView = null;
      transition?.skipTransition();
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
      transition = document.startViewTransition(mutate);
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

  // A single delegated scroll listener also covers nested scrollers. Each
  // effect observes only its hovered element and frees it on leave or teardown.
  let viewportRevision = 0;
  const invalidate = () => { viewportRevision++; };
  document.addEventListener('scroll', invalidate, { capture: true, passive: true });
  window.addEventListener('resize', invalidate, { passive: true });
  function pointerBounds() {
    let target, rect, revision;
    const resize = window.ResizeObserver && new ResizeObserver(() => { rect = null; });
    return el => {
      if (el !== target) {
        resize?.disconnect();
        target = el;
        rect = null;
        if (el) resize?.observe(el);
      }
      if (el && (!rect || revision !== viewportRevision)) {
        rect = el.getBoundingClientRect();
        revision = viewportRevision;
      }
      return rect;
    };
  }

  function bindParallax(stageEl, layers = []) {
    if (!stageEl?.addEventListener) return () => {};
    parallaxStages.get(stageEl)?.();
    const items = layers.filter(layer => layer?.el?.style).map(({ el, depthX = 12, depthY = 8 }) => ({
      el, depthX, depthY, x: 0, y: 0
    }));
    if (!items.length) return () => {};
    const bounds = pointerBounds();
    let frame = 0, targetX = 0, targetY = 0, pointer, lastTime;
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
      bounds();
      lastTime = null;
      pointer = null;
      if (!displaced.delete(handle)) return;
      for (const item of items) {
        item.x = item.y = 0;
        if (item.inline !== undefined) item.el.style.transform = item.inline;
        item.inline = undefined;
      }
    }
    function draw(now) {
      frame = 0;
      if (!enabled()) return reset();
      if (pointer) {
        const rect = bounds(stageEl);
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
      const damping = 1 - Math.exp(-(lastTime ? Math.min(now - lastTime, 50) : 16) / 68);
      let moving = false;
      for (const item of items) {
        const dx = targetX * item.depthX - item.x;
        const dy = targetY * item.depthY - item.y;
        const settled = Math.abs(dx) < .05 && Math.abs(dy) < .05;
        item.x += dx * (settled ? 1 : damping);
        item.y += dy * (settled ? 1 : damping);
        moving ||= !settled;
        item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) ${item.base}`;
      }
      lastTime = moving ? now : null;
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
      bounds();
      if (!displaced.has(handle)) return;
      pointer = null;
      targetX = targetY = 0;
      schedule();
    }
    function cleanup() {
      reset();
      stageEl.removeEventListener('pointerenter', move);
      stageEl.removeEventListener('pointermove', move);
      stageEl.removeEventListener('pointerleave', leave);
      stageEl.removeEventListener('pointercancel', leave);
      if (parallaxStages.get(stageEl) === cleanup) parallaxStages.delete(stageEl);
    }
    parallaxStages.set(stageEl, cleanup);
    stageEl.addEventListener('pointerenter', move, { passive: true });
    stageEl.addEventListener('pointermove', move, { passive: true });
    stageEl.addEventListener('pointerleave', leave, { passive: true });
    stageEl.addEventListener('pointercancel', leave, { passive: true });
    return cleanup;
  }

  const pulls = new WeakMap();
  function pull(el, x, y) {
    let offset = pulls.get(el);
    if (!offset) pulls.set(el, offset = {});
    offset.x = x;
    offset.y = y;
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
    play('magnet', el, () => {
      const animation = el.animate([
        { translate: offset.x + 'px ' + offset.y + 'px' }, { translate: '0px 0px' }
      ], { duration: 210, easing: spring(210, .12).easing });
      return playback(animation);
    }, clear, () => { if (!canTrack() || closing.size) clear(); });
  }

  // Track one delegated target per effect. The hot path only writes the newest
  // pointer coordinates, even on high polling-rate devices.
  function pointerEffect(selector, move, leave) {
    const roots = new WeakSet();
    const bounds = pointerBounds();
    let current, x, y, frame;
    function stop(root, instant = true) {
      if (!current || (root && !within(root, current))) return;
      cancelAnimationFrame(frame);
      frame = 0;
      bounds();
      leave(current, instant);
      current = null;
    }
    function paint() {
      frame = 0;
      if (!current?.isConnected || !canTrack()) return stop();
      const rect = bounds(current);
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
      root.addEventListener('pointerover', track, { passive: true });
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
  const spots = pointerEffect(':root:not([data-theme="dark"]) :is(.sd-spotlight, [data-spotlight-card])', (el, x, y) => {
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

  // Intersection changes and document visibility are independent. Observe
  // each decoration only while mounted, including newly rendered audio rows.
  const decorations = '.sd-beam-pill, .feature-card.flagship, .status-pulse, .audio-track';
  const root = document.documentElement;
  function pauseDecorations() {
    root.classList.toggle('sd-paused', document.hidden || suspended);
  }
  pauseDecorations();
  document.addEventListener('sod:motionchange', pauseDecorations);
  document.addEventListener('sod:themechange', () => spots.stop());
  if (window.IntersectionObserver) {
    const visibility = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle('sd-offscreen', !isIntersecting);
      }
    });
    const update = el => el.isConnected ? visibility.observe(el) : visibility.unobserve(el);
    const observe = node => {
      if (node.nodeType !== 1) return;
      if (node.matches(decorations)) update(node);
      if (node.firstElementChild) node.querySelectorAll(decorations).forEach(update);
    };
    observe(root);
    new MutationObserver(records => {
      for (const { addedNodes, removedNodes } of records) {
        for (const node of removedNodes) observe(node);
        for (const node of addedNodes) observe(node);
      }
    }).observe(root, { childList: true, subtree: true });
  }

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
