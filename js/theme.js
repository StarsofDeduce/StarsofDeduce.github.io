(() => {
  'use strict';

  const themeScriptUrl = document.currentScript?.src;
  const themeKey = 'sod-theme-v1';
  const variantKey = 'sod-dark-variant-v1';
  const darkColors = { volt: '#070809', mono: '#0A0B0D' };
  const aliases = new Map([['obsidian', 'volt'], ['titanium', 'mono']]);
  const normalizeVariant = value => aliases.get(value) ?? value;
  const variants = Object.keys(darkColors);
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');
  const get = () => root.dataset.theme;
  const getVariant = () => root.dataset.darkVariant;

  if (/\/(?:index\.html)?$/.test(location.pathname)) {
    const views = ['overview', 'intel', 'systems', 'lab', 'identity'];
    const requested = location.hash.slice(1);
    root.dataset.initialView = views.includes(requested) ? requested : 'overview';
  }

  const unsaved = new Map();
  function persist(key, value) {
    try {
      localStorage.setItem(key, value);
      unsaved.delete(key);
    } catch {
      // Storage can be readable but full. Keep the current choice on Back.
      unsaved.set(key, value);
    }
  }

  const segments = '.theme-segmented';
  const preset = 'button[data-theme-preset]';
  function alignThumb(group) {
    window.SDMotion?.glidePill?.(group, group.querySelector(`${preset}.is-active`));
  }
  const resize = window.ResizeObserver && new ResizeObserver(entries => {
    const groups = new Set(entries.map(({ target }) => target.closest(segments)));
    for (const group of groups) if (group?.isConnected) alignThumb(group);
  });

  function syncPresets() {
    const selected = get() === 'dark' ? getVariant() : 'light';
    document.querySelectorAll(preset).forEach(button => {
      const active = button.dataset.themePreset === selected;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      if (button.closest(segments)) resize?.observe(button);
    });
    document.querySelectorAll(segments).forEach(alignThumb);
  }

  function syncButtons() {
    const dark = get() === 'dark';
    const action = dark ? '切换到浅色 · Ceramic Light' : '切换到深色 · Dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', action);
      button.title = action;
      const name = button.querySelector('[data-theme-label]');
      if (name) name.textContent = dark ? (getVariant() === 'mono' ? 'Mono' : 'Volt') : 'Ceramic Light';
    });
    document.querySelectorAll('.dark-sampler').forEach(group => {
      group.classList.toggle('is-dark-active', dark);
      group.dataset.savedVariant = getVariant();
    });
    // A saved sample remains distinct from an active dark theme.
    document.querySelectorAll('.dark-sampler button[data-dark-variant]').forEach(button => {
      const saved = button.dataset.darkVariant === getVariant();
      const active = dark && saved;
      button.classList.toggle('is-saved', saved);
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    syncPresets();
  }

  let revision = 0;
  function apply(theme, variant, notify = true) {
    revision++;
    const changed = theme !== get() || variant !== getVariant();
    root.dataset.theme = theme;
    root.dataset.darkVariant = variant;
    if (color) color.content = theme === 'dark' ? darkColors[variant] : '#F6F7FA';
    if (notify) syncButtons();
    if (changed && notify) {
      document.dispatchEvent(new CustomEvent('sod:themechange', { bubbles: true, detail: { theme, variant } }));
    }
  }

  function set(theme) {
    if (theme !== 'light' && theme !== 'dark') return get();
    persist(themeKey, theme);
    apply(theme, getVariant());
    return theme;
  }

  function setVariant(value, activateDark = true) {
    const variant = normalizeVariant(value);
    if (!variants.includes(variant)) return getVariant();
    persist(variantKey, variant);
    if (activateDark && get() !== 'dark') persist(themeKey, 'dark');
    apply(activateDark ? 'dark' : get(), variant);
    return variant;
  }

  function cycleVariant() {
    const next = (variants.indexOf(getVariant()) + 1) % variants.length;
    return setVariant(variants[next], true);
  }

  function subscribe(fn) {
    const notify = event => fn(event.detail.theme, event.detail);
    document.addEventListener('sod:themechange', notify);
    return () => document.removeEventListener('sod:themechange', notify);
  }

  // Read both keys together so a remote sample activation paints as one change.
  function restore(notify) {
    let theme, storedVariant;
    try {
      theme = unsaved.get(themeKey) ?? localStorage.getItem(themeKey);
      storedVariant = unsaved.get(variantKey) ?? localStorage.getItem(variantKey);
    } catch {
      if (notify) return; // Don't reset a session-only choice on history navigation.
    }
    const normalized = normalizeVariant(storedVariant);
    const variant = variants.includes(normalized) ? normalized : 'volt';
    if (storedVariant != null && storedVariant !== variant) persist(variantKey, variant);
    apply(theme === 'dark' ? 'dark' : 'light', variant, notify);
  }

  // This script runs synchronously in <head>, before any stylesheet is parsed.
  restore(false);
  const toggle = () => set(get() === 'dark' ? 'light' : 'dark');
  window.SodTheme = { get, set, toggle, getVariant, setVariant, cycleVariant, subscribe };

  // Keep the four first-paint subsets in site.css last in the font cascade.
  // The broad fallback faces must not override those narrower unicode ranges.
  function loadExtendedFonts() {
    const siteStylesheet = [...document.querySelectorAll('link[rel~="stylesheet"][href]')]
      .find(link => new URL(link.href).pathname.endsWith('/styles/site.css'));
    if (!siteStylesheet) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../assets/fonts/misans.css', themeScriptUrl || siteStylesheet.href).href;
    siteStylesheet.before(link);
  }
  if (window.PerformanceObserver?.supportedEntryTypes?.includes('paint')) {
    const paint = new PerformanceObserver(() => {
      paint.disconnect();
      loadExtendedFonts();
    });
    paint.observe({ type: 'paint', buffered: true });
  } else {
    requestAnimationFrame(() => requestAnimationFrame(loadExtendedFonts));
  }

  // Sync once after parsing, then watch just the controls mounted at runtime.
  // Measuring a partial button group while the parser runs forces early layout.
  document.addEventListener('DOMContentLoaded', () => {
    syncButtons();
    const controls = preset + ', [data-theme-toggle], .dark-sampler button[data-dark-variant]';
    new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 && (node.matches(controls) || node.querySelector(controls))) return syncButtons();
        }
      }
    }).observe(root, { childList: true, subtree: true });
  }, { once: true });

  function switchFrom(button, change) {
    if (!window.SDMotion?.withViewTransition || window.SDMotion?.reduced?.() ||
        !document.body?.matches('.classic-page:not(.desk-page)') || !matchMedia('(min-width: 901px)').matches) {
      return change();
    }
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const token = ++revision;
    // A delayed snapshot must never overwrite a newer click or synchronous set().
    const commit = () => { if (revision === token) change(); };
    try {
      window.SDMotion?.withViewTransition?.(commit, { x, y, className: 'is-theme-switching' })?.catch?.(commit);
    } catch { commit(); }
  }

  // The compact topbar forwards its click to a hidden preset. Use the visible
  // button as the origin and consume that pair of events as one selection.
  let cycleOrigin;
  document.addEventListener('click', event => {
    const cycle = event.target.closest('[data-theme-cycle]');
    if (cycle) cycleOrigin = cycle;
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest(`${preset}, [data-theme-toggle], [data-theme-cycle], button[data-dark-variant]`);
    if (!button) return;
    if (button.hasAttribute('data-theme-toggle')) return switchFrom(button, toggle);
    const origin = cycleOrigin;
    cycleOrigin = null;
    let value = button.dataset.themePreset ?? button.dataset.darkVariant;
    if (button.hasAttribute('data-theme-cycle')) {
      if (origin !== button) return;
      const order = ['light', ...variants];
      const current = get() === 'dark' ? getVariant() : 'light';
      value = order[(order.indexOf(current) + 1) % order.length];
    }
    if (value !== 'light' && !variants.includes(value)) return;
    switchFrom(origin || button, () => value === 'light' ? set('light') : setVariant(value, true));
  });
  window.addEventListener('storage', event => {
    if (event.key !== themeKey && event.key !== variantKey && event.key !== null) return;
    if (event.key === null) unsaved.clear();
    else unsaved.delete(event.key);
    restore(true);
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(true); });
})();
