(() => {
  'use strict';

  const themeKey = 'sod-theme-v1';
  const variantKey = 'sod-dark-variant-v1';
  const darkColors = { obsidian: '#090a0d', titanium: '#0c0c0e' };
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

  function syncButtons() {
    const dark = get() === 'dark';
    const action = dark ? '切换到蓝图浅色 · Blueprint Light' : '切换到战术深色 · Tactical Dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', action);
      button.title = action;
      const name = button.querySelector('[data-theme-label]');
      if (name) name.textContent = dark ? 'Tactical Dark' : 'Blueprint Light';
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
  }

  function apply(theme, variant, notify = true) {
    const changed = theme !== get() || variant !== getVariant();
    root.dataset.theme = theme;
    root.dataset.darkVariant = variant;
    if (color) color.content = theme === 'dark' ? darkColors[variant] : '#eaf1f7';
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
  // The static markup contains a pressed placeholder. Sync as soon as the
  // sampler is parsed, even if a subsequent blocking script is slow to load.
  if (document.readyState === 'loading') {
    const parser = new MutationObserver(() => {
      if (document.querySelector('.dark-sampler button[data-dark-variant="titanium"]')) ready();
    });
    function ready() {
      parser.disconnect();
      document.removeEventListener('DOMContentLoaded', ready);
      syncButtons();
    }
    parser.observe(root, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', ready, { once: true });
  } else syncButtons();
  document.addEventListener('click', event => {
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
