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
      for (const keyed of [...runs.values()]) {
        for (const run of [...keyed.values()]) run.cancel();
      }
    }
    document.dispatchEvent(new CustomEvent('sod:motionchange', {
      bubbles: true, detail: { reduced: reduced(), reason }
    }));
  }

  window.SDMotion = { reduced, play, cancel, cancelWithin };
  preference.addEventListener('change', () => change('preference'));
  document.addEventListener('visibilitychange', () => change('visibility'));
  window.addEventListener('pagehide', () => { suspended = true; change('pagehide'); });
  window.addEventListener('pageshow', () => {
    if (!suspended) return;
    suspended = false;
    change('pageshow');
  });
})();
