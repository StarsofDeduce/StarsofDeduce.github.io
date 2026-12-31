(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const lab = document.querySelector('[data-panel="lab"]');
  if (!lab) return;
  const tabs = [...lab.querySelectorAll('[data-lab-tab]')];
  const panels = [...lab.querySelectorAll('[data-lab-panel]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px)');
  const classicDesktop = () => desktop.matches && document.body.classList.contains('classic-page');
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  let suspendAplomb = () => {}, flattenGlass = () => {};

  function reveal(target, direction = 0) {
    if (!classicDesktop() || motion.matches || !lab.classList.contains('is-active')) return;
    window.SDMotion?.play('lab-reveal', target, () => {
      const run = target.animate([
        { translate: (direction * 7) + 'px 0', opacity: direction ? 0 : .72 },
        { translate: '0 0', opacity: 1 }
      ], { duration: direction ? 180 : 140, easing: 'cubic-bezier(.2,.8,.2,1)' });
      return { stop: () => run.cancel(), finished: run.finished };
    });
  }

  function alignPreset(group) {
    if (classicDesktop()) window.SDMotion?.glidePill?.(group, group.querySelector('button.is-active'));
  }

  function selectTab(name) {
    const selected = tabs.find(tab => tab.dataset.labTab === name);
    if (!selected) return;
    const previous = tabs.findIndex(tab => tab.classList.contains('is-active'));
    for (const tab of tabs) {
      const active = tab === selected;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    for (const panel of panels) {
      if (panel.dataset.labPanel !== name) window.SDMotion?.cancelWithin(panel);
      panel.hidden = panel.dataset.labPanel !== name;
      panel.classList.toggle('is-active', !panel.hidden);
    }
    window.SDMotion?.glidePill?.(selected.parentElement, selected);
    if (name !== 'aplomb') suspendAplomb();
    if (name !== 'glass') flattenGlass();
    if (name === 'aplomb') layoutMonitor();
    if (name === 'signal') readSignal();
    if (!classicDesktop()) return;
    const pane = byId(selected.getAttribute('aria-controls'));
    pane.querySelectorAll('.segmented').forEach(alignPreset);
    const direction = Math.sign(tabs.indexOf(selected) - previous);
    if (direction) reveal(pane, direction);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab.dataset.labTab));
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let next;
      switch (event.key) {
        case 'ArrowLeft': case 'ArrowUp': next = (index + tabs.length - 1) % tabs.length; break;
        case 'ArrowRight': case 'ArrowDown': next = (index + 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      selectTab(tabs[next].dataset.labTab);
      tabs[next].focus();
    });
  });

  function setPressed(buttons, selected) {
    for (const button of buttons) {
      button.classList.toggle('is-active', button === selected);
      button.setAttribute('aria-pressed', String(button === selected));
    }
    const group = buttons[0]?.parentElement;
    if (group?.matches('.segmented')) alignPreset(group);
  }

  function feedback(button) {
    const original = button.textContent;
    let timer;
    button.setAttribute('aria-live', 'polite');
    return message => {
      clearTimeout(timer);
      button.textContent = message;
      button.classList.toggle('is-confirmed', message.includes('✓'));
      timer = setTimeout(() => { button.textContent = original; button.classList.remove('is-confirmed'); }, 1600);
    };
  }

  // Aplomb — positions are the visible frames, relative to the monitor's
  // inner edge. Read the asymmetric dashed WindowRect from the same CSS
  // that draws it, so both the outline and the simulated error agree.
  function initAplomb() {
    const monitor = byId('aplomb-monitor');
    const crosshair = monitor.querySelector('.centerlines');
    const telemetry = byId('aplomb-telemetry');
    const buttons = [...monitor.querySelectorAll('[data-window]')];
    const options = [...lab.querySelectorAll('[data-bounds]')];
    const centerOne = byId('aplomb-center');
    const centerAll = byId('aplomb-center-all');
    // x/y are fractions of each window's travel, including its asymmetric shadow.
    const initial = [
      { x: .10, y: .15, width: .36, height: .29 },
      { x: .90, y: .29, width: .36, height: .36 },
      { x: .20, y: .95, width: .46, height: .22 }
    ];
    const windows = buttons.map((el, i) => ({
      el, initial: initial[i], name: el.querySelector('span').textContent.split(' / ').pop()
    }));
    // The small ring tracks the visible center against the fixed laser axes.
    const reticle = document.createElement('b');
    reticle.setAttribute('aria-hidden', 'true');
    reticle.className = 'alignment-reticle';
    const outline = getComputedStyle(buttons[0], '::after');
    const shadow = { left: 10, right: 18, top: 4, bottom: 22 };
    for (const side of Object.keys(shadow)) {
      const inset = parseFloat(outline[side]);
      if (inset < 0) shadow[side] = -inset;
    }
    const offsetX = (shadow.left - shadow.right) / 2;
    const offsetY = (shadow.top - shadow.bottom) / 2;
    let mode = 'dwm';
    let active = windows[0];
    let width = 0, height = 0;
    let drag, flashTimer, settleCenter;
    const moving = new Map();

    function place(win, left, top) {
      win.x = clamp(left, shadow.left, width - win.w - shadow.right);
      win.y = clamp(top, shadow.top, height - win.h - shadow.bottom);
      win.el.style.transform = 'translate3d(' + win.x + 'px,' + win.y + 'px,0)';
    }

    function target(win, algorithm) {
      const rect = algorithm === 'rect';
      return [(width - win.w) / 2 + (rect ? offsetX : 0), (height - win.h) / 2 + (rect ? offsetY : 0)];
    }

    function report() {
      if (!width) return;
      const [cx, cy] = target(active, 'dwm');
      const delta = value => (Math.round(value * 2) / 2).toFixed(1);
      const dx = delta(active.x - cx);
      const dy = delta(active.y - cy);
      const algorithm = mode === 'dwm' ? 'DWM' : 'GetWindowRect';
      const status = mode === 'dwm' ? '启用' : '关闭';
      const aligned = Number(dx) === 0 && Number(dy) === 0;
      monitor.classList.toggle('is-centered', aligned);
      const text = `${active.name} · ${algorithm}\nΔX ${dx} px  ΔY ${dy} px\n阴影补偿：${status}`;
      if (telemetry.value !== text) telemetry.value = text;
    }

    function activate(win) {
      active = win;
      if (reticle.parentElement !== win.el) win.el.append(reticle);
      setPressed(buttons, win.el);
      report();
    }

    function aligned(on) {
      clearTimeout(flashTimer);
      monitor.classList.toggle('is-aligned', on);
      if (on) flashTimer = setTimeout(() => aligned(false), 850);
    }

    function stop() {
      // A pointer can pick a demo window up mid-flight without a jump.
      for (const [win, run] of moving) {
        const position = new DOMMatrixReadOnly(getComputedStyle(win.el).transform);
        run.cancel();
        place(win, position.m41, position.m42);
      }
      moving.clear();
      settleCenter = null;
      aligned(false);
      if (drag && drag.win.el.hasPointerCapture(drag.id)) drag.win.el.releasePointerCapture(drag.id);
      drag = null;
      telemetry.removeAttribute('aria-busy');
    }

    function layout(reset = false) {
      if (!lab.classList.contains('is-active') || byId('lab-aplomb').hidden) return;
      const rect = monitor.getBoundingClientRect();
      const w = rect.width - 2 * monitor.clientLeft;
      const h = rect.height - 2 * monitor.clientTop;
      if (w <= 0 || h <= 0 || (!reset && Math.abs(width - w) < .01 && Math.abs(height - h) < .01)) return;
      stop();
      const oldW = width, oldH = height;
      width = w;
      height = h;
      const innerWidth = width - shadow.left - shadow.right;
      const innerHeight = height - shadow.top - shadow.bottom;
      for (const win of windows) {
        const start = win.initial;
        win.w = Math.min(innerWidth, Math.max(90, Math.round(width * start.width)));
        win.h = Math.max(62, Math.round(height * start.height));
        win.el.style.left = win.el.style.top = '0';
        win.el.style.width = `${win.w}px`;
        win.el.style.height = `${win.h}px`;
        if (reset || !oldW) {
          win.centered = null;
          place(win, shadow.left + (innerWidth - win.w) * start.x, shadow.top + (innerHeight - win.h) * start.y);
        } else if (win.centered) {
          place(win, ...target(win, win.centered));
        } else {
          place(win, win.x * width / oldW, win.y * height / oldH);
        }
      }
      activate(reset ? windows[0] : active);
    }

    function center(all) {
      layout();
      if (!width) return;
      stop();
      const moves = (all ? windows : [active]).map(win => {
        const [x, y] = target(win, mode);
        win.centered = null;
        return { win, x, y, fromX: win.x, fromY: win.y };
      });
      telemetry.setAttribute('aria-busy', 'true');
      const finish = settleCenter = () => {
        if (settleCenter !== finish) return;
        moving.forEach(run => run.cancel());
        moving.clear();
        moves.forEach(({ win, x, y }) => { place(win, x, y); win.centered = mode; });
        telemetry.removeAttribute('aria-busy');
        aligned(mode === 'dwm'); report(); settleCenter = null;
      };
      if (motion.matches || document.hidden || !monitor.animate) return finish();
      moves.forEach(({ win, x, y, fromX, fromY }, index) => {
        const run = win.el.animate([
          { transform: 'translate3d(' + fromX + 'px,' + fromY + 'px,0)' },
          { transform: 'translate3d(' + x + 'px,' + y + 'px,0)' }
        ], { duration: 210, delay: index * 16, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
        moving.set(win, run);
      });
      Promise.allSettled([...moving.values()].map(run => run.finished)).then(finish);
    }

    for (const win of windows) {
      const el = win.el;
      el.addEventListener('focus', () => activate(win));
      el.addEventListener('click', () => activate(win));
      el.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag) return;
        stop();
        activate(win);
        el.setPointerCapture(event.pointerId);
        drag = { id: event.pointerId, win, dx: event.clientX - win.x, dy: event.clientY - win.y };
        telemetry.setAttribute('aria-busy', 'true');
      });
      el.addEventListener('pointermove', event => {
        if (event.pointerId !== drag?.id) return;
        win.centered = null;
        place(win, event.clientX - drag.dx, event.clientY - drag.dy);
        report();
      });
      const release = event => {
        if (event.pointerId !== drag?.id) return;
        drag = null;
        telemetry.removeAttribute('aria-busy');
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
      el.addEventListener('keydown', event => {
        const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!dir || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        stop();
        win.centered = null;
        const amount = event.shiftKey ? 10 : 1;
        place(win, win.x + dir[0] * amount, win.y + dir[1] * amount);
        activate(win);
      });
    }
    for (const button of options) {
      button.addEventListener('click', () => {
        if (mode === button.dataset.bounds) return;
        stop();
        mode = button.dataset.bounds;
        setPressed(options, button);
        report();
      });
    }
    centerOne.setAttribute('aria-keyshortcuts', 'Control+Alt+c');
    centerAll.setAttribute('aria-keyshortcuts', 'Control+Alt+b');
    centerOne.addEventListener('click', () => center(false));
    centerAll.addEventListener('click', () => center(true));
    byId('aplomb-reset').addEventListener('click', () => layout(true));
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.repeat || event.isComposing || !event.ctrlKey || !event.altKey || event.metaKey || event.shiftKey) return;
      if (!lab.classList.contains('is-active') || byId('lab-aplomb').hidden || document.querySelector('dialog[open], #boot-sequence:not([hidden])')) return;
      const key = event.key.toLowerCase();
      if (key !== 'b' && key !== 'c') return;
      event.preventDefault();
      center(key === 'b');
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(monitor);
    window.addEventListener('resize', () => layout());
    document.addEventListener('sod:viewchange', () => layout());
    motion.addEventListener('change', () => { if (motion.matches) settleCenter?.(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { settleCenter?.(); stop(); } });
    document.addEventListener('sod:viewchange', event => { if (event.detail.view !== 'lab') { settleCenter?.(); stop(); } });
    window.addEventListener('pagehide', stop);
    suspendAplomb = () => { settleCenter?.(); stop(); };
    return layout;
  }

  // Slider outputs are siblings of their inputs in the server markup.
  function slider(id, format) {
    const input = byId(id);
    const output = lab.querySelector(`output[for="${id}"]`);
    input.addEventListener('input', update);
    function update() {
      const ratio = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min));
      input.style.setProperty('--fill', (100 * ratio) + '%');
      output.value = format(input.valueAsNumber);
      input.setAttribute('aria-valuetext', output.value);
    }
    update();
    return { input, output, update };
  }
  const percent = value => `${value}%`;
  const pixels = value => `${value} px`;

  // Tar V — the sample, the live preview and the clipboard share one value.
  function initGlass() {
    const scene = byId('glass-scene');
    const preview = byId('glass-preview');
    const code = byId('glass-css');
    const copy = byId('glass-copy');
    const notify = feedback(copy);
    const backgrounds = lab.querySelectorAll('[data-glass-bg]');
    const sliders = {
      blur: slider('glass-blur', pixels), opacity: slider('glass-opacity', percent),
      saturation: slider('glass-saturation', percent), radius: slider('glass-radius', pixels)
    };
    function render() {
      const material = getComputedStyle(scene);
      const { blur, opacity, saturation, radius } = sliders;
      const values = {
        blur: `${blur.input.value}px`, opacity: `${opacity.input.value}%`,
        saturation: `${saturation.input.value}%`, radius: `${radius.input.value}px`
      };
      const filters = [`blur(${values.blur})`, `saturate(${values.saturation})`];
      const filter = filters.join(' ');
      const fill = material.getPropertyValue('--glass-rgb').trim();
      const channels = `${fill} / ${values.opacity}`;
      preview.style.backdropFilter = filter;
      preview.style.webkitBackdropFilter = filter;
      preview.style.backgroundColor = `rgb(${channels})`;
      const ink = material.getPropertyValue('--glass-ink').trim();
      preview.style.color = ink;
      preview.style.borderRadius = values.radius;
      code.textContent = [
        `backdrop-filter:\n  ${filter};`,
        `background: rgb(${channels});`,
        `border-radius: ${values.radius};`,
        `color: ${ink};`
      ].join('\n');
    }
    Object.values(sliders).forEach(({ input }) => input.addEventListener('input', render));
    document.addEventListener('sod:themechange', render);
    render();
    backgrounds.forEach(button => button.addEventListener('click', () => {
      const changed = scene.dataset.backdrop !== button.dataset.glassBg;
      scene.dataset.backdrop = button.dataset.glassBg;
      render();
      setPressed(backgrounds, button);
      if (changed) reveal(scene);
    }));

    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    let tiltFrame = 0, pointerX = 0, pointerY = 0, bounds;
    const invalidate = () => { bounds = null; };
    if (window.ResizeObserver) new ResizeObserver(invalidate).observe(scene);
    document.addEventListener('scroll', invalidate, { passive: true, capture: true });
    window.addEventListener('resize', invalidate, { passive: true });
    scene.addEventListener('pointermove', event => {
      if (motion.matches || !fine.matches || event.pointerType === 'touch') return flatten();
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!tiltFrame) tiltFrame = requestAnimationFrame(() => {
        tiltFrame = 0;
        const rect = bounds ??= scene.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const tiltX = clamp(2 - 4 * (pointerY - rect.top) / rect.height, -2, 2);
        const tiltY = clamp(4 * (pointerX - rect.left) / rect.width - 2, -2, 2);
        preview.style.transform = `perspective(760px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
      });
    });
    const flatten = () => { invalidate(); cancelAnimationFrame(tiltFrame); tiltFrame = 0; preview.style.transform = ''; };
    flattenGlass = flatten;
    scene.addEventListener('pointerleave', flatten);
    scene.addEventListener('pointercancel', flatten);
    window.addEventListener('blur', flatten);
    motion.addEventListener('change', flatten);
    fine.addEventListener('change', flatten);
    document.addEventListener('sod:viewchange', flatten);
    document.addEventListener('sod:readerchange', flatten);
    document.addEventListener('visibilitychange', flatten);
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
      } catch {
        // In insecure contexts leave the sample selected for manual copy if
        // the browser also declines the legacy selection-based command.
        const selection = window.getSelection();
        selection.selectAllChildren(code);
        let copied = false;
        try { copied = document.execCommand('copy'); } catch { /* manual copy */ }
        if (!copied) return notify('已选中，请手动复制');
        selection.removeAllRanges();
      }
      notify('已复制 CSS ✓');
    });
  }

  // Signal owns #lab-signal-canvas, including pointer capture and orbital
  // rotation. Keep this controller bound only to its public configuration.
  function initSignal() {
    const speed = slider('signal-speed', value => `${value.toFixed(2)}×`);
    const stretch = slider('signal-stretch', percent);
    const density = slider('signal-density', percent);
    const controls = [speed, stretch, density];
    const presets = lab.querySelectorAll('[data-signal-preset]');
    const telemetry = byId('signal-telemetry');
    const sync = byId('signal-sync');
    const notify = feedback(sync);

    function values() {
      return {
        speed: speed.input.valueAsNumber,
        stretch: stretch.input.valueAsNumber / 100,
        density: density.input.valueAsNumber / 100
      };
    }
    function report() {
      if (!telemetry) return;
      const header = window.SodSignal?.getHeaderConfig();
      const synced = header && Object.entries(values()).every(([key, value]) => header[key] === value);
      telemetry.value = `ROT ${speed.output.value}  STRETCH ${stretch.output.value}  DENSITY ${density.output.value}  ·  ${synced ? 'HERO SYNC' : 'LAB ONLY'}`;
    }
    function read(config = window.SodSignal?.getLabConfig()) {
      if (config) {
        speed.input.value = config.speed;
        stretch.input.value = Math.round(config.stretch * 100);
        density.input.value = Math.round(config.density * 100);
      }
      controls.forEach(control => control.update());
      report();
    }
    controls.forEach(({ input }) => input.addEventListener('input', () => {
      setPressed(presets, null);
      window.SodSignal?.setLabConfig(values());
      report();
    }));
    presets.forEach(button => button.addEventListener('click', () => {
      setPressed(presets, button);
      read(window.SodSignal?.applyLabPreset(button.dataset.signalPreset));
    }));
    sync.addEventListener('click', () => {
      if (!window.SodSignal) return notify('信号引擎不可用');
      window.SodSignal.syncLabToHeader();
      report();
      notify('已同步至总览索引 ✓');
    });
    byId('signal-reset')?.addEventListener('click', () => {
      const config = window.SodSignal?.reset();
      if (!config) controls.forEach(({ input }) => { input.value = input.defaultValue; });
      setPressed(presets, lab.querySelector('[data-signal-preset="default"]'));
      read(config);
    });
    read();
    return read;
  }

  const switcher = lab.querySelector('[role="tablist"]');
  const groups = lab.querySelectorAll('.segmented');
  const resizePresets = window.ResizeObserver && new ResizeObserver(entries => {
    for (const { target } of entries) alignPreset(target);
  });
  function syncBench() {
    resizePresets?.disconnect();
    for (const group of groups) {
      if (classicDesktop()) {
        resizePresets?.observe(group);
        alignPreset(group);
      } else {
        const pill = group.querySelector(':scope > .sd-glide-pill');
        if (pill) {
          window.SDMotion?.cancelWithin(pill);
          pill.remove();
        }
      }
    }
    if (!desktop.matches) {
      for (const target of [...panels, byId('glass-scene')]) window.SDMotion?.cancel?.('lab-reveal', target);
    }
  }
  desktop.addEventListener('change', syncBench);
  if (classicDesktop()) syncBench();
  if (window.ResizeObserver) new ResizeObserver(() => {
    window.SDMotion?.glidePill?.(switcher, switcher.querySelector('.is-active'));
  }).observe(switcher);
  const layoutMonitor = initAplomb();
  initGlass();
  const readSignal = initSignal();
  window.SodLab = { selectTab };
  selectTab('aplomb');
})();
