(() => {
  'use strict';

  const key = 'sod-theme-v1';
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');
  const get = () => root.dataset.theme;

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
  }

  function apply(theme) {
    root.dataset.theme = theme;
    if (color) color.content = theme === 'dark' ? '#091119' : '#e9f1f8';
    syncButtons();
  }

  function set(theme) {
    if ((theme !== 'light' && theme !== 'dark') || theme === get()) return get();
    apply(theme);
    try { localStorage.setItem(key, theme); } catch { /* Keep the in-memory selection. */ }
    document.dispatchEvent(new CustomEvent('sod:themechange', { bubbles: true, detail: { theme } }));
    return theme;
  }

  function subscribe(fn) {
    const notify = event => fn(event.detail.theme);
    document.addEventListener('sod:themechange', notify);
    return () => document.removeEventListener('sod:themechange', notify);
  }

  // This script runs in <head>, before either theme's stylesheets are parsed.
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  apply(saved === 'dark' ? 'dark' : 'light');
  const toggle = () => set(get() === 'dark' ? 'light' : 'dark');
  window.SodTheme = { get, set, toggle, subscribe };
  document.addEventListener('DOMContentLoaded', syncButtons, { once: true });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-theme-toggle]')) toggle();
  });
})();
