(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const pad = value => String(value).padStart(2, '0');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px)');
  const views = ['overview', 'intel', 'systems', 'lab', 'identity'];
  const channels = {
    overview: 'ARCHIVE ONLINE', intel: 'INDEX CHANNEL READY', systems: 'SYSTEMS OPERATIONAL',
    lab: 'LAB SANDBOX ACTIVE', identity: 'IDENTITY VERIFIED'
  };
  const panels = document.querySelectorAll('[data-panel]');
  const links = [...document.querySelectorAll('.primary-nav [data-view], .mobile-tabbar [data-view]')];
  const indexPath = location.pathname + location.search;
  const postPath = new URL('./post.html', location.href).pathname;
  const description = document.querySelector('meta[name="description"]');
  const indexDescription = description.content;
  const shell = document.querySelector('.page-shell');
  const stage = shell.querySelector('.stage');
  const reader = shell.querySelector('.article-stage');
  const systemIndex = byId('system-index');
  const meter = systemIndex.closest('.signal-meter');
  const nav = shell.querySelector('.primary-nav');
  const topTools = shell.querySelector('.topbar-tools');
  const plaque = shell.querySelector('.operator-plaque');
  const fullscreen = byId('fullscreen-toggle');
  function dispatchIndex(i) {
    return pad(i + 1) + (desktop.matches ? '' : i ? ' / DISPATCH' : ' / LATEST');
  }

  // Move the live controls, keeping their bindings and the compact layout intact.
  function fitShell() {
    shell.querySelectorAll('[data-desktop-only]').forEach(el => { el.hidden = !desktop.matches; });
    shell.querySelector('.knowledge-archive').toggleAttribute('data-spotlight-card', desktop.matches);
    shell.querySelector('.flagship .card-caption span').textContent = desktop.matches ? 'PRIMARY SYSTEM' : 'FLAGSHIP SYSTEM';
    shell.querySelectorAll('.dispatch-index').forEach((label, i) => { label.textContent = dispatchIndex(i); });
    if (desktop.matches) {
      topTools.insertBefore(fullscreen, topTools.querySelector('.desk-portal-btn'));
      topTools.append(meter);
    } else {
      shell.querySelector('.hud-tools').prepend(fullscreen);
      plaque.prepend(meter);
    }
  }
  fitShell();
  desktop.addEventListener('change', fitShell);
  systemIndex.setAttribute('aria-hidden', 'true');
  meter.setAttribute('role', 'group');
  meter.setAttribute('aria-label', '系统索引 2410 · 在线');
  function play(key, target, start, settle) {
    if (window.SDMotion?.play) window.SDMotion.play(key, target, start, settle, settle);
    else settle();
  }
  const adapter = instance => ({ stop: () => instance.pause(), finished: instance.then(() => undefined) });
  const classicElements = [stage, byId('clock'), byId('next-panel'), byId('replay-intro'),
    byId('mobile-audio-toggle')];
  const readerElements = [reader, shell.querySelector('.mobile-reader-bar'), shell.querySelector('.mobile-back-link'),
    byId('reading-progress'), byId('reading-state'), byId('back-top')];
  let currentView;
  let requestedPost = null, routeRevision = 0;
  let indexedPosts = [];
  let returnFocus, returnScroll = 0;
  let chainDrawn = false;
  const chainPath = document.querySelector('.chain-route path');
  history.scrollRestoration = 'manual';

  function drawPublishingChain() {
    if (chainDrawn) return;
    chainDrawn = true;
    const path = chainPath;
    if (!path) return;
    play('publishing-route', path, anime => {
      const drawable = anime.svg.createDrawable(path);
      return adapter(anime.animate(drawable, { draw: ['0 0', '0 1'], duration: 260, ease: 'outQuad' }));
    }, () => {
      for (const name of ['pathLength', 'draw', 'stroke-dasharray', 'stroke-dashoffset']) path.removeAttribute(name);
    });
  }

  // In a single column the publishing diagram may be several screens below the name.
  if (chainPath && window.IntersectionObserver) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || currentView !== 'identity' || !reader.hidden) return;
      observer.disconnect();
      drawPublishingChain();
    }, { rootMargin: '0px 0px -58px' });
    observer.observe(chainPath.parentElement);
  }

  // The player, spectrum and header stay attached throughout the reader's lifetime.
  function showPage(view, reading) {
    const previous = shell.querySelector('.view-panel.is-active, .article-stage:not([hidden])');
    if (previous) {
      window.SDMotion?.cancelWithin?.(previous);
      // Interrupted card entrances must not leave a restored panel half transparent.
      previous.querySelectorAll('.sd-revealing').forEach(el => {
        el.classList.remove('sd-revealing');
        el.style.removeProperty('--sd-arrival');
        el.style.removeProperty('opacity');
        el.style.removeProperty('transform');
      });
    }
    document.body.classList.toggle('article-page', reading);
    shell.classList.toggle('article-shell', reading);
    classicElements.forEach(node => { node.hidden = reading; });
    readerElements.forEach(node => { node.hidden = !reading; });
    panels.forEach(panel => {
      const active = !reading && panel.dataset.panel === view;
      panel.classList.toggle('is-active', active);
      panel.setAttribute('aria-hidden', String(!active));
    });
    links.forEach(link => {
      const active = link.dataset.view === (reading ? 'intel' : view);
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'page');
        if (link.matches('.nav-link')) document.title = `${link.textContent.trim()} · StarsofDeduce`;
      } else link.removeAttribute('aria-current');
    });
    byId('channel-status').textContent = reading ? 'DOCUMENT CHANNEL' : channels[view];
    if (desktop.matches) updateIndex(view, reading);
    window.SDMotion?.glidePill?.(nav, nav.querySelector('.is-active'));
    if (reading) return syncMotion();
    description.content = indexDescription;
    document.dispatchEvent(new CustomEvent('sod:viewchange', { bubbles: true, detail: { view } }));
  }

  // History follows the request immediately. Only the latest midpoint can change
  // visibility, start a reader request, restore focus or announce the new view.
  let pendingSwap;
  function transitionPage(incomingPanel, swap, restore = false) {
    const revision = ++routeRevision;
    const outgoingPanel = shell.querySelector('.view-panel.is-active, .article-stage:not([hidden])');
    const position = panel => panel === reader ? views.length : views.indexOf(panel?.id);
    const direction = position(incomingPanel) < position(outgoingPanel) ? -1 : 1;
    let result, committed = false;
    function onMidpoint() {
      if (revision !== routeRevision || committed) return result;
      committed = true;
      pendingSwap = null;
      result = swap();
      return result;
    }
    if (revision === 1 || !desktop.matches || !window.SDMotion?.transitionPanels) return onMidpoint();
    pendingSwap = onMidpoint;
    const motion = window.SDMotion?.transitionPanels?.(outgoingPanel, incomingPanel, {
      direction, scanEl: byId('tactical-scanline'), onMidpoint,
      staggerSelector: restore ? null : '[data-spotlight-card]'
    });
    // Preserve openPost's completion promise even if motion is interrupted or unavailable.
    return motion?.then?.(onMidpoint, onMidpoint);
  }
  desktop.addEventListener('change', () => {
    if (desktop.matches) return;
    window.SDMotion?.transitionPanels?.(null, null, { onMidpoint: pendingSwap });
  });

  function savePanel() {
    // A second click during exit must never save the old panel's offset under the new hash.
    if (reader.hidden && byId(currentView).classList.contains('is-active')) {
      history.replaceState({ view: currentView, scrollY: window.scrollY }, '');
    }
  }
  window.addEventListener('scrollend', () => {
    if (desktop.matches && !pendingSwap && !requestedPost && location.hash === '#' + currentView) savePanel();
  });

  function setView(name, traversal = false) {
    const view = views.includes(name) ? name : 'overview';
    const returning = Boolean(requestedPost) || !reader.hidden;
    const same = currentView === view;
    const url = `${indexPath}#${view}`;
    const top = (traversal ? history.state?.scrollY : returning && same ? returnScroll : 0) || 0;
    if (location.pathname + location.search + location.hash !== url) {
      if (traversal || !currentView || view !== name) history.replaceState({ view }, '', url);
      else {
        if (!returning) savePanel();
        history.pushState({ view, scrollY: top }, '', url);
      }
    }
    if (!returning && same) {
      if (!pendingSwap) window.scrollTo({ top, behavior: 'instant' });
      return;
    }
    window.SodPost.cancelPreparation();
    if (view !== 'systems') window.SodSystems?.closeDrawer(false);
    const initial = !currentView;
    currentView = view;
    requestedPost = null;
    const panel = byId(view);
    return transitionPage(panel, () => {
      if (!reader.hidden) window.SodPost.closeArticle();
      if (initial || !panel.classList.contains('is-active')) {
        stage.classList.toggle('is-returning', returning);
        showPage(view, false);
        const masthead = panel.querySelector('.editorial-head');
        if (masthead && !desktop.matches) play('masthead', masthead, anime => adapter(anime.animate(masthead, {
          opacity: [.6, 1], duration: 150, ease: 'outQuad'
        })), () => masthead.style.removeProperty('opacity'));
        if (view === 'identity' && !window.IntersectionObserver) drawPublishingChain();
      } else syncMotion();
      if (returning && same) returnFocus?.focus({ preventScroll: true });
      window.scrollTo({ top, behavior: 'instant' });
    }, returning || traversal);
  }

  function openPost(href, traversal = false) {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || url.pathname !== postPath) return;
    const id = url.searchParams.get('id');
    if (!id || !/^[a-z0-9_-]+$/i.test(id)) return;
    const from = url.searchParams.get('from');
    const origin = traversal && views.includes(from) ? from : currentView;
    const destination = `./post.html?id=${encodeURIComponent(id)}&from=${encodeURIComponent(origin)}`;
    const entering = !requestedPost;
    if (entering && reader.hidden) {
      returnScroll = window.scrollY;
      if (!traversal) savePanel();
    }
    window.SodSystems?.closeDrawer(false);
    if (entering && reader.hidden) returnFocus = document.activeElement;
    if (!traversal) {
      // Keep one reader entry so Back always reaches the originating panel, even after paging.
      if (entering) history.pushState({ pjaxPost: id, origin }, '', destination);
      else history.replaceState({ pjaxPost: id, origin }, '', destination);
    }
    try { sessionStorage.setItem('sod-last-view', origin); } catch { /* The URL also carries the origin. */ }
    currentView = origin;
    requestedPost = id;
    window.SodPost.prepareArticle(id);
    return transitionPage(reader, () => {
      showPage(origin, true);
      window.scrollTo({ top: 0, behavior: 'instant' });
      reader.focus({ preventScroll: true });
      return window.SodPost.loadArticle(id, origin);
    });
  }

  window.SodSite = { setView, openPost, getView: () => currentView, getPosts: () => indexedPosts.slice() };
  window.addEventListener('popstate', () => {
    window.SodPalette?.close();
    if (location.pathname === postPath) {
      if (requestedPost !== new URLSearchParams(location.search).get('id')) openPost(location.href, true);
    } else setView(location.hash.slice(1), true);
  });
  window.addEventListener('hashchange', () => {
    const view = location.hash.slice(1);
    if (location.pathname !== postPath && (requestedPost || view !== currentView)) setView(view, true);
  });
  byId('next-panel').addEventListener('click', () => setView(views[(views.indexOf(currentView) + 1) % views.length]));
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (link && (link.origin !== location.origin || link.target === '_blank' || link.hasAttribute('download'))) return;
    if (!reader.hidden && link?.matches('.back-link, .article-foot a')) {
      event.preventDefault();
      if (history.state?.pjaxPost) history.back();
      else setView(currentView);
      return;
    }
    const trigger = event.target.closest('[data-view], [data-jump], .topbar .brand, .article-error a');
    if (trigger) {
      event.preventDefault();
      if (trigger.matches('.feature-card[data-feature="tar-v"]') && window.SodSystems?.openDrawer('tar-v', trigger)) return;
      setView(trigger.dataset.view || trigger.dataset.jump || trigger.hash?.slice(1) || 'overview');
      return;
    }
    if (!link || link.pathname !== postPath || !link.matches('a.dispatch-card, a.forum-row, a.build-log-link, a.capability-note-link, #drawer-actions a, .article-pager a, .related-list a, .markdown-body a')) return;
    event.preventDefault();
    openPost(link.href);
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || !event.target.matches?.('[data-jump][tabindex]')) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) event.target.click();
    }
  });

  document.querySelectorAll('[data-fullscreen-toggle]').forEach(button => {
    button.hidden = !document.fullscreenEnabled;
    if (button.hidden) return;
    function syncFullscreen() {
      const active = Boolean(document.fullscreenElement);
      const label = active ? '退出全屏显示' : '切换全屏显示';
      press(button, active);
      button.setAttribute('aria-label', label);
      button.title = label;
    }
    button.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { syncFullscreen(); }
    });
    document.addEventListener('fullscreenchange', syncFullscreen);
    syncFullscreen();
  });

  meter.addEventListener('dblclick', event => {
    if (event.button === 0) shell.querySelector('.desk-portal-btn').click();
  });
  const mobileAudio = byId('mobile-audio-toggle');
  if (window.SodAudio) {
    const syncPlayback = ({ playing }) => {
      mobileAudio.classList.toggle('is-playing', playing);
      mobileAudio.setAttribute('aria-pressed', String(playing));
      mobileAudio.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
    };
    mobileAudio.addEventListener('click', () => window.SodAudio.toggle());
    window.SodAudio.subscribe(syncPlayback);
    syncPlayback(window.SodAudio.getEnergy());
  }

  window.SDMotion?.bindSpotlights?.(stage);

  // Hero motion: retain the elapsed time on pause, but restart a full cycle on manual selection.
  const overview = document.querySelector('.overview-panel');
  const hero = overview.querySelector('.hero-slides');
  const sequence = hero.querySelector('.hero-sequence');
  const slides = overview.querySelectorAll('[data-hero-slide]');
  const dots = sequence.querySelectorAll('[data-hero-to]');
  const playback = byId('hero-playback');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionBlocked = () => !reader.hidden || currentView !== 'overview' || document.hidden || reducedMotion.matches;
  const overlayOpen = () => document.querySelector('dialog[open], #boot-sequence:not([hidden])');
  let activeHero = 0, duration = 5200, progress, fallbackTimer;
  let heroVisible = true, mobileBounds;
  let controlsHovered = false, heroFocused = false, userPaused = false, wheelUnlock = 0;
  let explicitPlay = false;
  let px = 0, py = 0, targetX = 0, targetY = 0, pointerFrame = 0;

  function updateIndex(view, reading) {
    // The hundreds identify the channel, the tens its slide or document mode.
    const offset = reading ? 50 : view === 'overview' ? activeHero * 10 : 0;
    const nextVal = desktop.matches ? 2410 + views.indexOf(view) * 100 + offset : 2410;
    meter.setAttribute('aria-label', '系统索引 ' + nextVal + ' · 在线');
    if (desktop.matches && window.SDMotion?.countTo) {
      window.SDMotion?.countTo?.(systemIndex, nextVal, { duration: 160 });
    } else {
      window.SDMotion?.cancel?.('count', systemIndex);
      systemIndex.textContent = String(nextVal);
    }
  }

  // Parallax owns transform. Slide motion uses independent translate and opacity
  // tracks so pointer movement can continue through a reversal.
  let unbindParallax;
  function fitParallax() {
    unbindParallax?.();
    unbindParallax = null;
    cancelAnimationFrame(pointerFrame);
    pointerFrame = targetX = targetY = 0;
    if (px || py) translate(0, 0);
    if (!desktop.matches || !finePointer.matches || reducedMotion.matches) return;
    const layers = (selector, depthX, depthY) =>
      [...hero.querySelectorAll(selector)].map(el => ({ el, depthX, depthY }));
    unbindParallax = window.SDMotion?.bindParallax?.(hero, [
      ...layers('.hero-angle', -10, -5), ...layers('.hero-orbit', -5, -3), ...layers('.hero-portrait', 12, 6)
    ]);
  }
  const heroRuns = new Map();
  function finishLayeredSlide(slide) {
    heroRuns.get(slide)?.forEach(animation => animation.cancel());
    heroRuns.delete(slide);
    slide.classList.remove('is-exiting');
  }
  function moveSlide(slide, entering, direction) {
    const layers = ['.hero-angle', '.hero-copy', '.hero-portrait', '.hero-identity'].map(s => slide.querySelector(s));
    const live = heroRuns.has(slide) && layers.map(layer => {
      const { opacity, translate } = getComputedStyle(layer);
      return { opacity, translate };
    });
    finishLayeredSlide(slide);
    slide.classList.toggle('is-exiting', !entering);
    const resting = layers.map(layer => ({ opacity: 1, translate: getComputedStyle(layer).translate }));
    const animations = layers.map((layer, i) => {
      const distance = [32, 22, 36, 14][i] * direction * (entering ? 1 : -1);
      const rest = resting[i];
      const displaced = { opacity: 0, translate: layer.matches('.hero-portrait') ? 'calc(-50% + ' + distance + 'px) 0' :
        distance + 'px ' + (layer.matches('.hero-copy') ? '-50%' : '0') };
      const start = live ? live[i] : entering ? displaced : rest;
      return layer.animate([start, entering ? rest : displaced], {
        duration: entering ? 215 : i === 0 ? 180 : 120,
        delay: entering && !live ? i * 16 : 0,
        easing: entering ? 'cubic-bezier(.22, 1, .36, 1)' : 'cubic-bezier(.4, 0, .6, 1)', fill: 'both'
      });
    });
    heroRuns.set(slide, animations);
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (heroRuns.get(slide) === animations) finishLayeredSlide(slide);
    });
  }
  desktop.addEventListener('change', () => {
    heroRuns.forEach((_, slide) => finishLayeredSlide(slide));
    window.SDMotion?.cancel?.('diagnostic', systemIndex);
    updateIndex(currentView, !reader.hidden);
    fitParallax();
  });
  finePointer.addEventListener('change', fitParallax);
  reducedMotion.addEventListener('change', fitParallax);
  fitParallax();

  let slideRevision = 0;
  function setHero(index, manual = true) {
    const revision = ++slideRevision;
    const outgoing = slides[activeHero];
    const changed = activeHero !== (index + slides.length) % slides.length;
    const direction = index < activeHero ? -1 : 1;
    window.SDMotion?.cancelWithin?.(outgoing);
    activeHero = (index + slides.length) % slides.length;
    if (outgoing !== slides[activeHero] && outgoing.contains(document.activeElement)) {
      dots[activeHero].focus({ preventScroll: true });
    }
    slides.forEach((slide, i) => {
      const active = i === activeHero;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === activeHero);
      dot.setAttribute('aria-current', String(i === activeHero));
    });
    byId('hero-current').textContent = pad(activeHero + 1);
    duration = manual ? 9000 : 5200;
    resetProgress();
    syncMotion();
    if (desktop.matches && changed) {
      if (currentView === 'overview' && reader.hidden) updateIndex(currentView, false);
      if (!motionBlocked() && hero.animate) {
        moveSlide(outgoing, false, direction);
        moveSlide(slides[activeHero], true, direction);
      }
      return;
    }
    if (changed) {
      const phrases = slides[activeHero].querySelectorAll('.hero-copy .micro-label, .hero-copy h1, .hero-lead');
      phrases.forEach((phrase, i) => play('hero-phrase', phrase, anime => adapter(anime.animate(phrase, {
        opacity: [0, 1], translateY: [8, 0], delay: i * 16, duration: 160, ease: 'outQuad'
      })), () => { phrase.style.opacity = '1'; phrase.style.transform = 'none'; }));
      const art = slides[activeHero].querySelector('.hero-character');
      const portrait = art.parentElement;
      const reveal = () => {
        if (revision !== slideRevision || motionBlocked()) return;
        play('hero-art', portrait, anime => adapter(anime.animate(portrait, {
          opacity: [.38, 1], duration: 170, ease: 'outQuad'
        })), () => { portrait.style.opacity = ''; });
      };
      if (!motionBlocked()) art.decode().then(reveal).catch(() => {});
    }
  }

  // Put the timer on the active indicator itself. Pausing its compositor
  // animation preserves elapsed time without updating inherited styles each frame.
  function resetProgress() {
    progress?.cancel();
    progress = null;
    clearTimeout(fallbackTimer);
    fallbackTimer = 0;
  }
  function syncProgress(paused) {
    if (reducedMotion.matches) return resetProgress();
    if (paused) {
      if (progress?.playState === 'running') progress.pause();
      clearTimeout(fallbackTimer);
      fallbackTimer = 0;
      return;
    }
    if (progress) {
      if (progress.playState === 'paused') progress.play();
      return;
    }
    if (!window.KeyframeEffect || !('pseudoElement' in KeyframeEffect.prototype)) {
      fallbackTimer ||= setTimeout(() => setHero(activeHero + 1, false), duration);
      return;
    }
    const initial = desktop.matches ? .06 : 0;
    const timer = progress = dots[activeHero].animate([
      { transform: 'scaleX(' + initial + ')' },
      { transform: 'scaleX(' + initial + ')', offset: initial },
      { transform: 'scaleX(1)' }
    ], { duration, pseudoElement: '::after' });
    timer.onfinish = () => { if (progress === timer) setHero(activeHero + 1, false); };
  }

  function translate(x, y) {
    px = x;
    py = y;
    hero.style.setProperty('--px', x.toFixed(4));
    hero.style.setProperty('--py', y.toFixed(4));
  }

  function easePointer() {
    pointerFrame = 0;
    const dx = targetX - px, dy = targetY - py;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < .001) return translate(targetX, targetY);
    translate(px + dx * .14, py + dy * .14);
    pointerFrame = requestAnimationFrame(easePointer);
  }

  function syncMotion() {
    const blocked = !heroVisible || motionBlocked() || overlayOpen();
    if (blocked) {
      heroRuns.forEach((_, slide) => finishLayeredSlide(slide));
      cancelAnimationFrame(pointerFrame);
      pointerFrame = targetX = targetY = 0;
      if (px || py) translate(0, 0);
    }
    if (!reader.hidden || currentView !== 'overview') controlsHovered = false;
    heroFocused = hero.contains(document.activeElement);
    if (document.activeElement !== playback) explicitPlay = false;
    if (explicitPlay) heroFocused = false;
    syncProgress(blocked || (controlsHovered && !explicitPlay) || heroFocused || userPaused);
  }

  if (window.IntersectionObserver) new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncMotion();
  }).observe(hero);
  const invalidateHero = () => { mobileBounds = null; };
  if (window.ResizeObserver) new ResizeObserver(invalidateHero).observe(hero);
  document.addEventListener('scroll', invalidateHero, { capture: true, passive: true });
  window.addEventListener('resize', invalidateHero, { passive: true });
  hero.addEventListener('pointermove', event => {
    if (unbindParallax || motionBlocked() || !finePointer.matches || event.pointerType === 'touch' || overlayOpen()) return;
    const rect = mobileBounds ??= hero.getBoundingClientRect();
    const clamp = n => Math.max(-1, Math.min(1, n));
    targetX = clamp(2 * (event.clientX - rect.left) / rect.width - 1);
    targetY = clamp(2 * (event.clientY - rect.top) / rect.height - 1);
    if (!pointerFrame) pointerFrame = requestAnimationFrame(easePointer);
  });
  overview.querySelectorAll('.hero-sequence, .hero-actions').forEach(control => {
    control.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      controlsHovered = true;
      syncMotion();
    });
    control.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return;
      controlsHovered = false;
      syncMotion();
    });
  });
  hero.addEventListener('pointerleave', () => {
    invalidateHero();
    targetX = targetY = 0;
    if (!pointerFrame && (px || py)) pointerFrame = requestAnimationFrame(easePointer);
  });
  dots.forEach(dot => dot.addEventListener('click', () => setHero(Number(dot.dataset.heroTo))));
  sequence.querySelectorAll('[data-hero-step]').forEach(button => {
    button.addEventListener('click', () => setHero(activeHero + Number(button.dataset.heroStep)));
  });
  overview.addEventListener('focusin', syncMotion);
  overview.addEventListener('focusout', () => queueMicrotask(syncMotion));
  playback.addEventListener('click', () => {
    userPaused = !userPaused;
    explicitPlay = !userPaused;
    playback.setAttribute('aria-pressed', String(userPaused));
    playback.setAttribute('aria-label', userPaused ? '播放自动轮播' : '暂停自动轮播');
    syncMotion();
  });
  overview.addEventListener('wheel', event => {
    if (!desktop.matches || currentView !== 'overview' || overlayOpen() || event.ctrlKey || event.metaKey) return;
    if (!event.deltaY || (!event.deltaMode && Math.abs(event.deltaY) < 12)) return;
    // On short desktop viewports the lower band must still be reachable by scrolling.
    if (document.documentElement.scrollHeight > innerHeight + 2 || heroFocused) return;
    event.preventDefault();
    const now = performance.now();
    if (now < wheelUnlock) return;
    wheelUnlock = now + 620;
    setHero(activeHero + Math.sign(event.deltaY));
  }, { passive: false });
  sequence.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    if (!reader.hidden || currentView !== 'overview' || event.defaultPrevented || event.isComposing || overlayOpen()) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (document.activeElement.matches('input, select, textarea, [role="textbox"]') || document.activeElement.isContentEditable) return;
    event.preventDefault();
    const next = (activeHero + (event.key === 'ArrowRight' ? 1 : -1) + slides.length) % slides.length;
    dots[next].focus({ preventScroll: true });
    setHero(next);
  });
  const overlayObserver = new MutationObserver(syncMotion);
  document.querySelectorAll('dialog, #boot-sequence').forEach(node => {
    overlayObserver.observe(node, { attributes: true, attributeFilter: ['open', 'hidden'] });
  });
  document.addEventListener('sod:viewchange', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('sod:motionchange', syncMotion);
  window.addEventListener('pagehide', () => { syncProgress(true); cancelAnimationFrame(pointerFrame); pointerFrame = 0; });
  window.addEventListener('pageshow', syncMotion);
  setHero(0, false);
  setView(location.hash.slice(1));
  document.documentElement.dataset.viewHydrated = '1';

  // After a standalone reload, the restored directory may still be waiting
  // for its cards. Stop trying as soon as the saved offset is reachable.
  const savedPanel = history.state;
  if (savedPanel?.view === currentView && savedPanel.scrollY > 0) {
    const restoreScroll = () => {
      if (reader.hidden && currentView === savedPanel.view) {
        window.scrollTo({ top: savedPanel.scrollY, behavior: 'instant' });
        if (window.scrollY + 1 < savedPanel.scrollY) return;
      }
      observer?.disconnect();
    };
    const observer = window.ResizeObserver && new ResizeObserver(restoreScroll);
    observer?.observe(stage);
    restoreScroll();
    window.setTimeout(() => observer?.disconnect(), 10000);
  }

  // Keep the directory usable if the local JSON index is unavailable.
  const fallbackPosts = [
    {
      id: 'ai-agent-skills-library', title: 'SKILL 技能库实践：25 个跨端 AI Agent 能力域的分类与工程化沉淀',
      description: '如何把日常高频使用的 25 个 AI Agent Skill 按 7 大功能域梳理成跨 Antigravity、Claude Code 与 Codex 的可复用工程资产。',
      date: '2026-12-15', tags: ['Python', 'AI Agent', 'Skills', '工作流'], chars: 981, featured: true,
      excerpt: '把一个 Skill 搬到另一台电脑，说明还在，配色检索却用不了。整理技能库时，按什么找和按什么搬，是两个不同的问题。'
    },
    {
      id: 'project-criterion-engine', title: 'Project Criterion：用 0-Token 轻核与多壳架构治理 AI 辅助开发',
      description: '从个人自律到团队 Git 原生治理，解析如何用本地 <50ms 快路径、Hooks、Micro-Skills 与策略下限锁构建不烧 Token 的工程规范引擎。',
      date: '2026-12-08', tags: ['TypeScript', 'AI Agent', '工程规范', 'MCP'], chars: 1268, featured: true,
      excerpt: '打开项目时发现分支落后，提醒一句就够了。准备推送时分支仍然落后，同一条规则就该拦下这次操作。'
    },
    { id: 'aplomb-window-centering', title: 'Aplomb：把 Windows 窗口真正摆到正中', description: '从 DWM 可见边框、全局热键到无阻塞窗口枚举，记录一款克制的 Windows 窗口居中工具。', date: '2026-10-20', tags: ['Python', 'PySide6', 'Windows', 'Win32'], chars: 1396 },
    { id: 'tar-v-design', title: 'Tar V 架构与设计：打造 Windows 毛玻璃拟物风启动面板', description: '探索 Electron 进程分离架构、Win32 图标提取与界面设计。', date: '2026-10-10', tags: ['Electron', 'Windows', '毛玻璃拟物', '交互设计'], chars: 517 },
    { id: 'windhawk-mods', title: '深入 WindHawk：用 C++ 重塑 Windows 11 交互体验', description: '解析动态注入、消息循环拦截与系统交互定制。', date: '2026-10-05', tags: ['C++', 'WindHawk', 'Windows 11', '系统底层'], chars: 367 },
    { id: 'glassmorphism-web', title: '探索极客美学：从毛玻璃拟物到 Bento Grid 现代化主页', description: '关于个人主页视觉系统与前端实现的阶段性记录。', date: '2026-10-01', tags: ['Web 前端', '设计系统', 'Bento Grid', '极客文化'], chars: 300 }
  ];
  const search = byId('archive-search');
  const sort = byId('archive-sort');
  const tagRail = byId('archive-tags');
  const tagToggle = byId('archive-tags-toggle');
  const list = byId('forum-list');
  const home = byId('home-dispatches');
  const layoutKey = 'sod-archive-layout-v1';
  const tagsExpandedKey = 'sod-archive-tags-expanded-v1';
  let selectedTag = '';

  function escapeHTML(value = '') {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function highlighter(terms) {
    if (!terms.length) return escapeHTML;
    const literals = terms.slice().sort((a, b) => b.length - a.length).map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`(${literals.join('|')})`, 'iu');
    return text => String(text).split(pattern).map((part, i) => i % 2 ? `<mark>${escapeHTML(part)}</mark>` : escapeHTML(part)).join('');
  }

  function press(button, active) {
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }

  function renderTags() {
    const counts = new Map();
    for (const post of indexedPosts) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    const tags = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
    if (!counts.has(selectedTag)) selectedTag = '';
    tagRail.innerHTML = ['', ...tags].map(tag => `<button type="button" class="filter-pill" data-tag="${escapeHTML(tag)}">${escapeHTML(tag || '全部')}</button>`).join('');
    syncTags();
    scheduleTagRail(true);
  }

  function syncTags() {
    tagRail.querySelectorAll('[data-tag]').forEach(button => press(button, button.dataset.tag === selectedTag));
  }

  // Read full pills once per frame, then write the viewport and its own scroll.
  // The observed parent never depends on the width that is written to the rail.
  const tagGroup = tagRail.parentElement;
  let tagFrame = 0, tagScrollTimer = 0, tagStart = 0, tagEnd = 0, tagPivot = null, tagScrolling = false;
  let railMoving = false, railTarget = 0;
  function stopRail() {
    clearTimeout(tagScrollTimer);
    if (railMoving) window.SDMotion?.cancel('tag-reveal', tagRail);
  }
  function revealRun(left, animate) {
    railTarget = left;
    const position = { x: tagRail.scrollLeft };
    if (!animate || reducedMotion.matches || Math.abs(position.x - left) < 2) {
      tagRail.scrollLeft = left;
      return;
    }
    railMoving = true;
    play('tag-reveal', tagRail, anime => adapter(anime.animate(position, {
      x: left, duration: 130, ease: 'outQuad', onUpdate: () => { tagRail.scrollLeft = position.x; }
    })), () => {
      railMoving = false;
      tagRail.scrollLeft = left;
    });
  }
  function syncTagRail() {
    if (!tagGroup.clientWidth) return;
    if (!tagScrolling && railMoving && tagPivot == null) return;
    stopRail();
    const pills = [...tagRail.querySelectorAll('.filter-pill')];
    if (!pills.length) return;
    const expanded = tagRail.classList.contains('is-expanded');
    const groupStyle = getComputedStyle(tagGroup);
    const gap = parseFloat(getComputedStyle(tagRail).columnGap) || 7;
    const capacity = Math.max(0, tagGroup.getBoundingClientRect().width - tagToggle.getBoundingClientRect().width - (parseFloat(groupStyle.columnGap) || 9));
    const widths = pills.map(pill => pill.getBoundingClientRect().width);
    const reachedEnd = tagRail.scrollWidth - tagRail.clientWidth - tagRail.scrollLeft <= 1;
    const starts = [];
    let total = 0;
    widths.forEach((width, i) => { starts.push(total); total += width + (i < widths.length - 1 ? gap : 0); });
    let start = Math.min(tagStart, pills.length - 1);
    if (tagScrolling) {
      const offset = tagRail.scrollLeft;
      start = reachedEnd ? pills.length - 1 : starts.reduce((best, position, i) => Math.abs(position - offset) < Math.abs(starts[best] - offset) ? i : best, 0);
    }
    if (tagPivot != null && (tagPivot < tagStart || tagPivot > tagEnd || expanded)) start = tagPivot;
    let end = start, size = widths[start] + 8;
    while (end + 1 < pills.length && size + gap + widths[end + 1] <= capacity + .1) size += gap + widths[++end];
    // At the tail, fill the run backwards; a selected pivot stays fully visible.
    while (start > 0 && size + gap + widths[start - 1] <= capacity + .1) size += gap + widths[--start];
    if (tagPivot != null && tagPivot > end) {
      start = end = tagPivot; size = widths[start] + 8;
      while (start > 0 && size + gap + widths[start - 1] <= capacity + .1) size += gap + widths[--start];
    }
    const outside = expanded ? 0 : pills.length - (end - start + 1);
    tagToggle.hidden = false;
    tagToggle.disabled = !expanded && !outside;
    tagToggle.classList.toggle('is-unneeded', tagToggle.disabled);
    tagToggle.setAttribute('aria-expanded', String(expanded));
    tagToggle.textContent = expanded ? '收起' : `展开 +${outside}`;
    tagToggle.setAttribute('aria-label', expanded ? '收起标签，保留所选标签' : `展开全部标签，当前还有 ${outside} 个标签在可见范围外`);
    tagGroup.classList.add('is-measured');
    tagRail.classList.toggle('is-overflowing', !expanded && outside > 0);
    tagRail.style.setProperty('--rail-size', `${Math.min(capacity, size).toFixed(2)}px`);
    // An absolutely positioned thumb stays out of the measured chip run.
    if (!desktop.matches) window.SDMotion?.glidePill(tagRail, tagRail.querySelector('.is-active'));
    revealRun(expanded ? 0 : starts[start], !expanded && (tagPivot != null || tagScrolling));
    tagStart = start; tagEnd = end; tagPivot = null; tagScrolling = false;
  }

  function activePillIndex() {
    const pill = tagRail.querySelector(':focus') || tagRail.querySelector('.is-active');
    return pill ? [...tagRail.children].indexOf(pill) : null;
  }

  function scheduleTagRail(pivot = false) {
    if (pivot === true) tagPivot = activePillIndex();
    if (tagFrame) return;
    tagFrame = requestAnimationFrame(() => { tagFrame = 0; syncTagRail(); });
  }
  document.fonts?.ready.then(() => scheduleTagRail(true));

  if (tagToggle) {
    try { tagRail.classList.toggle('is-expanded', localStorage.getItem(tagsExpandedKey) === 'true'); } catch { /* Storage is optional. */ }
    tagToggle.addEventListener('click', () => {
      const expanded = tagRail.classList.toggle('is-expanded');
      scheduleTagRail(true);
      try { localStorage.setItem(tagsExpandedKey, String(expanded)); } catch { /* Keep this page's state. */ }
    });
  }
  if (window.ResizeObserver) {
    let previousWidth = 0;
    new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === previousWidth) return;
      previousWidth = entry.contentRect.width;
      // ResizeObserver runs before paint. Refit the new width without a frame of clipped text.
      if (previousWidth) {
        cancelAnimationFrame(tagFrame);
        tagFrame = 0;
        tagPivot = activePillIndex();
        syncTagRail();
      }
    }).observe(tagGroup);
  }
  window.addEventListener('resize', scheduleTagRail);
  document.fonts?.addEventListener('loadingdone', scheduleTagRail);
  document.addEventListener('sod:viewchange', event => {
    if (event.detail.view === 'intel') scheduleTagRail();
  });
  tagRail.addEventListener('pointerdown', stopRail);
  tagRail.addEventListener('wheel', event => {
    if (!tagRail.classList.contains('is-overflowing') || event.ctrlKey || event.metaKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    stopRail();
    const maxScroll = tagRail.scrollWidth - tagRail.clientWidth;
    if (event.deltaY > 0 ? tagRail.scrollLeft >= maxScroll - .5 : tagRail.scrollLeft <= .5) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? tagRail.clientWidth : 1;
    tagRail.scrollLeft += event.deltaY * unit;
  }, { passive: false });
  function snapRail() {
    clearTimeout(tagScrollTimer);
    if (railMoving || Math.abs(tagRail.scrollLeft - railTarget) <= 1 || tagRail.classList.contains('is-expanded')) return;
    tagScrolling = true;
    scheduleTagRail();
  }
  tagRail.addEventListener('scroll', () => {
    clearTimeout(tagScrollTimer);
    if (railMoving || Math.abs(tagRail.scrollLeft - railTarget) <= 1) return;
    tagScrollTimer = setTimeout(snapRail, 90);
  }, { passive: true });
  tagRail.addEventListener('scrollend', snapRail);
  tagRail.addEventListener('focusin', event => {
    const pill = event.target.closest('[data-tag]');
    if (!pill) return;
    if (tagRail.classList.contains('is-expanded')) return;
    tagPivot = [...tagRail.children].indexOf(pill);
    scheduleTagRail();
  });

  function renderForum() {
    const terms = [...new Set(search.value.toLowerCase().split(/\s+/).filter(Boolean))];
    const mark = highlighter(terms);
    const matches = indexedPosts.filter(post => {
      if (selectedTag && !post.tags.includes(selectedTag)) return false;
      const text = [post.title, post.date, post.description, post.excerpt, ...post.tags].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
    if (sort.value === 'oldest') matches.sort((a, b) => a.date.localeCompare(b.date));
    const total = `${pad(indexedPosts.length)} 份记录`;
    byId('archive-count').textContent = selectedTag || terms.length ? `${pad(matches.length)} / ${total}` : total;
    list.classList.toggle('is-empty', !matches.length);
    const grid = list.classList.contains('is-grid');
    const searchHits = text => terms.some(term => text.toLowerCase().includes(term));
    list.innerHTML = matches.map((post, i) => {
      const description = post.description || post.excerpt || '';
      const summary = !searchHits(description) && post.excerpt && searchHits(post.excerpt) ? post.excerpt : description;
      const preview = summary && (grid || searchHits(summary)) ? `<span class="forum-description">${mark(summary)}</span>` : '';
      return `<a class="forum-row sd-spotlight" data-spotlight-card href="./post.html?id=${escapeHTML(post.id)}&amp;from=intel" target="_self">
        <span class="forum-index">${pad(i + 1)}</span>
        <div class="forum-title"><strong>${mark(post.title)}</strong>${preview}
          <small>${mark(post.tags.join(' / ') || '未分类')}</small>
        </div>
        <time>${mark(post.date || '—')}</time>
        <span class="forum-status${post === indexedPosts[0] ? ' is-new' : ''}">${post === indexedPosts[0] ? 'NEW TRANSMISSION' : 'ARCHIVED'}</span>
      </a>`;
    }).join('') || '<div class="forum-loading forum-empty"><strong>没有匹配的档案</strong><p>换一个关键词，或清除筛选查看全部文章。</p><button type="button" class="action-button" data-clear-filters>清除筛选</button></div>';
    window.applyLinkPolicy?.(list);
    window.SDMotion?.bindSpotlights?.(list);
  }

  function setLayout(layout) {
    list.classList.toggle('is-grid', layout === 'grid');
    document.querySelectorAll('[data-layout]').forEach(button => press(button, button.dataset.layout === layout));
    if (indexedPosts.length) {
      renderForum();
      if (currentView === 'intel') play('archive-layout', list, anime => adapter(anime.animate(list, { opacity: [.55, 1], duration: 140 })), () => { list.style.opacity = '1'; });
    }
  }
  let layout;
  try { layout = localStorage.getItem(layoutKey); } catch { /* Storage is optional. */ }
  setLayout(layout === 'grid' ? 'grid' : 'list');
  document.querySelectorAll('[data-layout]').forEach(button => button.addEventListener('click', () => {
    setLayout(button.dataset.layout);
    try { localStorage.setItem(layoutKey, button.dataset.layout); } catch { /* Keep the current page's layout. */ }
  }));
  tagRail.addEventListener('click', event => {
    const button = event.target.closest('[data-tag]');
    if (!button) return;
    selectedTag = button.dataset.tag;
    syncTags();
    scheduleTagRail(true);
    renderForum();
  });
  list.addEventListener('click', event => {
    if (!event.target.closest('[data-clear-filters]')) return;
    search.value = ''; selectedTag = '';
    syncTags(); scheduleTagRail(true); renderForum();
    search.focus({ preventScroll: true });
  });
  sort.addEventListener('change', renderForum);
  search.addEventListener('input', event => { if (!event.isComposing) renderForum(); });
  search.addEventListener('compositionend', renderForum);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    if (search.value) {
      search.value = '';
      renderForum();
    } else search.blur();
  });

  function renderHome() {
    home.innerHTML = indexedPosts.slice(0, 4).map((post, i) => `<a class="dispatch-card sd-spotlight" data-spotlight-card href="./post.html?id=${escapeHTML(post.id)}&amp;from=overview" target="_self">
      <div class="card-caption"><span class="dispatch-index">${dispatchIndex(i)}</span>
        <time>${escapeHTML(post.date || 'UNFILED')}</time>
      </div>
      <strong>${escapeHTML(post.title)}</strong>
      <p class="dispatch-excerpt">${escapeHTML(post.excerpt || post.description)}</p>
      <div class="dispatch-foot">
        ${post.tags.slice(0, 2).map(tag => `<span class="spec-chip">${escapeHTML(tag)}</span>`).join('')}
        <span class="card-link">阅读全文 →</span>
      </div>
    </a>`).join('');
    window.applyLinkPolicy?.(home);
    window.SDMotion?.bindSpotlights?.(home);
  }

  function displayCount(key, count) {
    for (const prefix of ['id', 'home']) byId(prefix + '-stat-' + key).textContent = pad(count);
  }

  const fallbackDomains = [
    { name: '思维与规划', count: 5, summary: '需求对齐、方案拷问、思维框架蒸馏与哲学视角顾问' },
    { name: '调研、笔记与记忆', count: 5, summary: '多 Agent 深度调研、单项目/跨项目长期记忆、课程笔记整理' },
    { name: '前端与交互设计', count: 3, summary: '高质感网页构建、快速原型验证、UI/UX 设计智能检索' },
    { name: '工程规范与质量治理', count: 6, summary: '完整交付契约、PR/发布门禁/范围审查/安全审查、Orca Worktree 协同' },
    { name: '安全研究与代码审计', count: 1, summary: 'SRC 漏洞挖掘与大型开源项目白盒 0day 源码审计' },
    { name: '桌面与系统自动化', count: 1, summary: '基于 Enhanced Windows-MCP 的零锁死 Windows 桌面自动化' },
    { name: '系统管理与上下文流转', count: 4, summary: '上下文压缩锚点保护、跨会话交接文档、0-Token 本地 Skill 看板、工作区产物标记清理' }
  ];

  function dossierText(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  async function loadMatrix() {
    let domains = fallbackDomains;
    try {
      const data = await (await get('./data/skills.json')).json();
      if (Array.isArray(data.domains) && data.domains.length && data.domains.every(domain =>
        typeof domain?.name === 'string' && typeof domain.summary === 'string' &&
        Number.isInteger(domain.count) && domain.count >= 0)) domains = data.domains;
    } catch { /* Use the embedded domain directory. */ }

    const sorted = domains.slice().sort((a, b) => b.count - a.count);
    const total = sorted.reduce((sum, domain) => sum + domain.count, 0);
    displayCount('skills', total);
    byId('matrix-total').textContent = total + ' SKILLS · ' + sorted.length + ' DOMAINS';
    const list = byId('domain-list');
    list.replaceChildren(...sorted.map(({ name, count, summary }) => {
      const row = document.createElement('li');
      const meter = document.createElement('progress');
      meter.className = 'domain-meter';
      meter.max = Math.max(1, sorted[0].count);
      meter.value = count;
      meter.setAttribute('aria-label', name);
      row.append(dossierText('strong', name), meter, dossierText('b', pad(count)), dossierText('small', summary));
      return row;
    }));
    window.applyLinkPolicy?.(list.closest('.capability-matrix'));
  }

  async function loadSystemCount() {
    try {
      const { projects } = await (await get('./data/projects.json')).json();
      if (Array.isArray(projects)) displayCount('systems', projects.length);
    } catch { /* Keep the offline count in the brief. */ }
  }

  function renderBuildLog() {
    displayCount('posts', indexedPosts.length);
    const list = byId('build-list');
    list.replaceChildren(...indexedPosts.map(post => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'build-log-link';
      link.href = './post.html?id=' + encodeURIComponent(post.id) + '&from=identity';
      link.target = '_self';
      link.append(dossierText('time', post.date));
      if (post.tags.length) link.append(dossierText('span', post.tags[0]));
      link.append(dossierText('strong', post.title));
      item.append(link);
      return item;
    }));
    window.applyLinkPolicy?.(list);
  }

  function publish(posts) {
    indexedPosts = posts.slice().sort((a, b) => b.date.localeCompare(a.date));
    renderBuildLog();
    renderHome();
    renderTags();
    renderForum();
  }

  function normalize(records) {
    if (!Array.isArray(records)) return [];
    return records.filter(post => typeof post?.id === 'string' && /^[a-z0-9_-]+$/i.test(post.id)).map(post => {
      const tags = Array.isArray(post.tags) ? post.tags.map(tag => String(tag).trim()).filter(Boolean) : [];
      const chars = Number.isInteger(post.chars) && post.chars > 0 ? post.chars : 0;
      return {
        id: post.id, title: String(post.title || post.id), date: String(post.date || ''), tags: [...new Set(tags)],
        description: String(post.description || ''), excerpt: String(post.excerpt || ''), chars, featured: post.featured === true
      };
    });
  }

  async function get(url) {
    const response = await fetch(url, { signal: window.AbortSignal?.timeout?.(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
  }

  async function loadPosts() {
    let local = [];
    try { local = normalize(await (await get('./data/posts-index.json')).json()); } catch { /* Use the offline directory. */ }
    publish(local.length ? local : normalize(fallbackPosts));
  }
  loadPosts();
  loadMatrix();
  loadSystemCount();

  // Give each reading its own hold even when the first paint is slow.
  function resolveIndex() {
    if (desktop.matches) return;
    const boot = byId('boot-sequence');
    if (!boot.hidden) {
      const observer = new MutationObserver(() => {
        if (!boot.hidden) return;
        observer.disconnect();
        resolveIndex();
      });
      observer.observe(boot, { attributes: true, attributeFilter: ['hidden'] });
      return;
    }
    if (!systemIndex.getClientRects().length) return;
    play('diagnostic', systemIndex, () => {
      let timer;
      const finished = new Promise(resolve => {
        systemIndex.textContent = '24··';
        timer = setTimeout(() => {
          systemIndex.textContent = '241·';
          timer = setTimeout(resolve, 80);
        }, 80);
      });
      return { stop: () => clearTimeout(timer), finished };
    }, () => { systemIndex.textContent = '2410'; });
  }
  window.addEventListener('load', resolveIndex, { once: true });
  const clock = byId('clock');
  function updateClock() {
    const now = new Date();
    clock.textContent = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join(':');
  }
  updateClock();
  window.setInterval(updateClock, 1000);
})();
