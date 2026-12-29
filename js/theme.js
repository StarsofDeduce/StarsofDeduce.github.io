(() => {
  'use strict';

  const themeKey = 'sod-theme-v1';
  const variantKey = 'sod-dark-variant-v1';
  const darkColors = { obsidian: '#05070C', titanium: '#0A0B0E' };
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
    if (!window.SDMotion?.glidePill) return;
    window.SDMotion.glidePill(group, group.querySelector(`${preset}.is-active`));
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
      if (name) name.textContent = dark ? (getVariant() === 'titanium' ? 'Titanium' : 'Obsidian') : 'Ceramic Light';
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

  function apply(theme, variant, notify = true) {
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

  function setVariant(variant, activateDark = true) {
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
    let theme, variant;
    try {
      theme = unsaved.get(themeKey) ?? localStorage.getItem(themeKey);
      variant = unsaved.get(variantKey) ?? localStorage.getItem(variantKey);
    } catch {
      if (notify) return; // Don't reset a session-only choice on history navigation.
    }
    if (!variants.includes(variant)) {
      if (variant) persist(variantKey, 'obsidian');
      variant = 'obsidian';
    }
    apply(theme === 'dark' ? 'dark' : 'light', variant, notify);
  }

  // This script runs synchronously in <head>, before any stylesheet is parsed.
  restore(false);
  const toggle = () => set(get() === 'dark' ? 'light' : 'dark');
  window.SodTheme = { get, set, toggle, getVariant, setVariant, cycleVariant, subscribe };

  // Keep initial markup and later-mounted controls in sync, even on pages
  // where the motion bundle loads at the end of the body.
  const controls = `${preset}, [data-theme-toggle], .dark-sampler button[data-dark-variant]`;
  const watchControls = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.matches(controls) || node.querySelector(controls))) return syncButtons();
      }
    }
  });
  watchControls.observe(root, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncButtons, { once: true });
  else syncButtons();
  document.addEventListener('click', event => {
    const choice = event.target.closest(preset);
    if (choice) {
      const value = choice.dataset.themePreset;
      return value === 'light' ? set('light') : setVariant(value, true);
    }
    if (event.target.closest('[data-theme-toggle]')) return toggle();
    const button = event.target.closest('button[data-dark-variant]');
    if (button) setVariant(button.dataset.darkVariant, true);
  });
  window.addEventListener('storage', event => {
    if (event.key !== themeKey && event.key !== variantKey && event.key !== null) return;
    if (event.key === null) unsaved.clear();
    else unsaved.delete(event.key);
    restore(true);
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(true); });
})();
