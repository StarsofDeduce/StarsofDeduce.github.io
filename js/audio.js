(() => {
  'use strict';

  const audio = document.getElementById('site-audio');
  const toggle = document.getElementById('audio-toggle');
  const label = document.getElementById('audio-label');
  const volume = document.getElementById('audio-volume');
  const level = document.getElementById('audio-level');
  const deck = document.getElementById('audio-deck');
  const deckToggle = document.getElementById('audio-deck-toggle');
  const progress = document.getElementById('audio-progress');
  const spectrum = document.getElementById('audio-spectrum');
  if (!audio || !toggle || !label || !volume || !level || !deck || !deckToggle || !progress) return;

  const buttons = [...deck.querySelectorAll('.audio-track[data-track][data-src]')];
  const tracks = buttons.map(button => ({
    index: Number(button.dataset.track),
    name: button.textContent.replace(/^\s*\d+\s*/, '').trim(),
    src: button.dataset.src
  }));
  if (!tracks.length) return;

  const keys = {
    track: 'sod-audio-track-v1', enabled: 'sod-audio-enabled',
    volume: 'sod-audio-volume-v2', position: 'sod-audio-position-v2',
    mode: 'sod-audio-mode-v1'
  };
  const modes = ['list', 'single', 'shuffle'];
  const modeLabels = { single: '单曲循环', list: '列表循环', shuffle: '随机播放' };
  const modeButtons = () => [...document.querySelectorAll('[data-audio-mode]')];
  const cycleButtons = () => [...document.querySelectorAll('[data-audio-mode-cycle]')];
  // Discard legacy playback timestamps; only preferences should outlive the tab.
  try { localStorage.removeItem(keys.position); } catch { /* Storage is optional. */ }

  function storageFor(key) {
    return key === keys.position ? sessionStorage : localStorage;
  }
  function read(key) {
    try { return storageFor(key).getItem(key); } catch { return null; }
  }
  function write(key, value) {
    try { storageFor(key).setItem(key, String(value)); } catch { /* Storage is optional. */ }
  }

  let track = 0;
  let mode = 'list';
  let enabled = false;
  let pendingPosition = null;
  let lastSave = 0;
  let deferredPlay = false;
  let preferredVolume = .24;
  let fadeOnPlay = false;
  let cancelFade;
  const energy = { bass: 0, mid: 0, overall: 0, playing: false };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = spectrum?.getContext('2d');
  // Twelve increasingly wide frequency bands, up to about 16 kHz at 48 kHz.
  const bandEdges = [0, 1, 2, 3, 4, 6, 9, 13, 19, 27, 40, 59, 88];
  const peaks = new Float32Array(bandEdges.length - 1);
  let context, analyser, bins, output;
  let analysisUnavailable = false;
  let suspended = false;
  let visible = false;
  const studio = spectrum?.closest('.studio-app');
  let sampledAt = -Infinity;
  let playRequest = 0;
  let colors;

  function cacheColors() {
    const style = getComputedStyle(document.documentElement);
    colors = {
      pin: style.getPropertyValue('--sd-pin').trim() || '#1E40AF',
      action: style.getPropertyValue('--sd-action').trim() || '#1D4ED8',
      edge: style.getPropertyValue('--sd-edge').trim() || '#2563EB'
    };
  }
  cacheColors();

  // Only divert the media element through a running context. A suspended context
  // must not silence a track that the browser already allowed to autoplay.
  function connectSource() {
    if (analyser || analysisUnavailable || context.state !== 'running') return;
    try {
      const node = context.createAnalyser();
      node.fftSize = 256;
      node.smoothingTimeConstant = .78;
      node.maxDecibels = -15;
      bins = new Uint8Array(node.frequencyBinCount);
      const gain = context.createGain();
      const source = context.createMediaElementSource(audio);
      // The analyser is a tap, never a prerequisite for audible output.
      gain.connect(context.destination);
      source.connect(gain);
      output = gain.gain;
      source.connect(node);
      analyser = node;
      redraw();
    } catch {
      // A restricted or already-bound element can still use native playback.
      analysisUnavailable = true;
    }
  }

  function prepareAnalysis() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext || analysisUnavailable) return;
    try {
      if (!context) {
        context = new AudioContext();
        context.addEventListener('statechange', redraw);
      }
      if (context.state === 'running') connectSource();
      else context.resume().then(connectSource, () => { /* Retry on a gesture. */ });
    } catch {
      analysisUnavailable = true;
    }
  }

  function sampleEnergy() {
    if (document.hidden || suspended || !energy.playing || !analyser || context.state !== 'running' || !audio.volume || audio.muted) {
      energy.bass = energy.mid = energy.overall = 0;
      return false;
    }
    const now = performance.now();
    if (now - sampledAt < 12) return energy.overall > 0;
    sampledAt = now;
    analyser.getByteFrequencyData(bins);
    energy.bass = (bins[0] + bins[1]) / (2 * 255);
    let mid = 0, sum = 0;
    for (let i = 0; i < bins.length; i++) {
      if (i >= 2 && i < 14) mid += bins[i];
      sum += bins[i];
    }
    energy.mid = mid / (12 * 255);
    energy.overall = sum / (bins.length * 255);
    return sum > 0;
  }

  // Preserve the original resting trace. The live analyser uses a layer of
  // scale-only bars above the same canvas, without resizing the control.
  const bars = document.createElement('span');
  bars.className = 'spectrum-bars';
  bars.hidden = true;
  bars.setAttribute('aria-hidden', 'true');
  const bands = Array.from(peaks, () => document.createElement('i'));
  bars.append(...bands);
  if (ctx) {
    const stack = document.createElement('span');
    stack.className = 'spectrum-stack';
    spectrum.before(stack);
    stack.append(spectrum, bars);
  }
  const rest = [.16, .32, .52, .25, .4, .65, .46, .24, .5, .32, .18, .27];
  let reflection, reflectionHeight;
  function drawRest() {
    bars.hidden = true;
    peaks.fill(0);
    const { width, height } = spectrum;
    const step = width / peaks.length;
    const bar = Math.max(1, Math.min(step * .56, height * .15));
    const range = Math.max(0, height * .9 - bar);
    if (!reflection || reflectionHeight !== height) {
      reflection = ctx.createLinearGradient(0, height, 0, 0);
      reflection.addColorStop(0, colors.edge);
      reflection.addColorStop(.65, colors.action);
      reflection.addColorStop(1, colors.pin);
      reflectionHeight = height;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = reflection;
    ctx.lineCap = 'round';
    ctx.lineWidth = bar;
    for (let i = 0; i < peaks.length; i++) {
      const x = (i + .5) * step;
      const half = Math.max(.1, rest[i] * range / 2);
      ctx.globalAlpha = .74;
      ctx.beginPath();
      ctx.moveTo(x, height / 2 - half);
      ctx.lineTo(x, height / 2 + half);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawLive(elapsed) {
    if (bars.hidden) {
      ctx.clearRect(0, 0, spectrum.width, spectrum.height);
      bars.hidden = false;
    }
    for (let i = 0; i < peaks.length; i++) {
      let peak = 0;
      for (let bin = bandEdges[i]; bin < bandEdges[i + 1]; bin++) peak = Math.max(peak, bins[bin]);
      const target = Math.min(1, peak / 255 * 1.08 + energy.overall * .18);
      const ease = 1 - Math.exp(-elapsed / (target > peaks[i] ? 32 : 155));
      peaks[i] += (target - peaks[i]) * ease;
      const style = bands[i].style;
      style.transform = `scaleY(${(.167 + peaks[i] * .833).toFixed(3)})`;
      style.opacity = (.58 + peaks[i] * .42).toFixed(3);
    }
  }

  const formatTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const timeline = deck.querySelector('.deck-header') && document.createElement('div');
  if (timeline) {
    timeline.className = 'deck-timeline';
    timeline.setAttribute('aria-hidden', 'true');
    timeline.append(document.createElement('span'), document.createElement('span'));
    progress.after(timeline);
  }
  function updateProgress() {
    if (timeline && !deck.hidden) {
      const elapsed = formatTime(audio.currentTime);
      const total = Number.isFinite(audio.duration) ? formatTime(audio.duration) : '–:––';
      if (timeline.firstChild.textContent !== elapsed) timeline.firstChild.textContent = elapsed;
      if (timeline.lastChild.textContent !== total) timeline.lastChild.textContent = total;
    }
    progress.value = Number.isFinite(audio.duration) && audio.duration > 0
      ? Math.min(1, audio.currentTime / audio.duration) : 0;
  }

  let frameId = 0;
  let lastDraw = 0;
  let closing = null;
  const deckOpen = () => !deck.hidden && !closing;
  const canDraw = () => visible && !document.hidden && !suspended && !motion.matches &&
    (studio ? !studio.closest('[hidden], [inert], .is-minimized, .is-closing') : deckOpen()) &&
    energy.playing && !audio.paused && !audio.muted && audio.volume > 0 && analyser && context.state === 'running';
  function frame(now) {
    frameId = 0;
    if (!canDraw()) return drawRest();
    const elapsed = lastDraw ? now - lastDraw : 1000 / 60;
    if (elapsed >= 1000 / 60 - 1) {
      if (sampleEnergy()) drawLive(elapsed);
      else if (!bars.hidden) drawRest();
      lastDraw = now;
    }
    frameId = requestAnimationFrame(frame);
  }
  function redraw() {
    cancelAnimationFrame(frameId);
    frameId = lastDraw = 0;
    sampledAt = -Infinity;
    if (document.hidden || suspended || !audio.volume || audio.muted) {
      energy.bass = energy.mid = energy.overall = 0;
    }
    if (canDraw()) frameId = requestAnimationFrame(frame);
    else if (ctx && (visible || !bars.hidden)) drawRest();
  }
  if (ctx && window.SodSignal?.observeCanvas) {
    window.SodSignal.observeCanvas(spectrum, onScreen => {
      visible = onScreen;
      redraw();
    });
  } else visible = Boolean(ctx);
  if (studio) document.addEventListener('sod:deskchange', event => {
    if (event.detail.app === 'studio') redraw();
  });
  if (ctx && 'ResizeObserver' in window) {
    new ResizeObserver(([{ contentRect }]) => {
      if (!contentRect.width || !contentRect.height) return;
      const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      spectrum.width = Math.round(contentRect.width * ratio);
      spectrum.height = Math.round(contentRect.height * ratio);
      redraw();
    }).observe(spectrum);
  }

  function savePosition(force = false) {
    const now = Date.now();
    if (pendingPosition || (!force && (document.hidden || now - lastSave < 700))) return;
    lastSave = now;
    write(keys.position, JSON.stringify({
      track, time: audio.currentTime, savedAt: now, playing: enabled && !audio.paused
    }));
  }

  function restorePosition() {
    if (!pendingPosition || audio.readyState < 1) return;
    const { time, savedAt, playing } = pendingPosition;
    pendingPosition = null;
    // Compensate for a short page transition, not an entire offline session.
    const elapsed = (Date.now() - savedAt) / 1000;
    const position = time + (playing && elapsed > 0 && elapsed < 30 ? elapsed : 0);
    if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = position % audio.duration;
    updateProgress();
  }

  // Automate a separate gain when available. Native playback uses a short
  // volume ramp instead. Neither path changes the slider or the saved level.
  function ramp(target, duration) {
    cancelFade?.();
    const gain = context?.state === 'running' && output;
    const from = gain ? gain.value : audio.volume;
    const to = gain ? target : target * preferredVolume;
    const start = performance.now();
    return new Promise(resolve => {
      let timer;
      function finish() {
        clearTimeout(timer);
        cancelFade = null;
        resolve();
      }
      cancelFade = finish;
      if (gain) {
        const now = context.currentTime;
        const end = now + duration / 1000;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(from, now);
        gain.linearRampToValueAtTime(to, end);
        // The audio thread can trail the wall clock by a render quantum.
        timer = setTimeout(() => {
          const remaining = (end - context.currentTime) * 1000;
          if (remaining > 0 && context.state === 'running') timer = setTimeout(finish, Math.min(remaining + 4, 24));
          else finish();
        }, duration);
      } else {
        function step() {
          const t = duration ? Math.min(1, (performance.now() - start) / duration) : 1;
          audio.volume = from + (to - from) * t;
          if (t < 1) timer = setTimeout(step, 8);
          else finish();
        }
        step();
      }
    });
  }

  async function fadeOut(durationMs = 120) {
    fadeOnPlay = false;
    if (!audio.paused && !audio.muted && audio.volume) {
      await ramp(0, Number.isFinite(durationMs) ? Math.max(0, durationMs) : 120);
    }
    savePosition(true);
  }

  function resetLevel() {
    cancelFade?.();
    fadeOnPlay = false;
    if (output) {
      output.cancelScheduledValues(context.currentTime);
      output.value = 1;
    }
    audio.volume = preferredVolume;
  }

  function syncControls() {
    const { playing } = energy;
    audio.loop = mode === 'single';
    deck.classList.toggle('is-playing', playing);
    toggle.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-pressed', String(playing));
    label.textContent = 'MUSIC';
    toggle.title = playing ? '背景音乐播放中' : enabled ? '点击启用背景音乐' : '背景音乐已暂停';
    buttons.forEach(button => {
      const selected = Number(button.dataset.track) === track;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    modeButtons().forEach(button => {
      const selected = button.dataset.audioMode === mode;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    cycleButtons().forEach(button => {
      const text = modeLabels[mode] || modeLabels.list;
      button.dataset.mode = mode;
      button.setAttribute('aria-label', `播放模式：${text}（点击切换）`);
      button.title = `播放模式：${text}`;
    });
    document.dispatchEvent(new CustomEvent('sod:audiochange', {
      bubbles: true, detail: { track, mode, playing, enabled, volume: preferredVolume }
    }));
  }

  function setPlaying(playing) {
    if (playing === energy.playing) return;
    energy.playing = playing;
    if (!playing) energy.bass = energy.mid = energy.overall = 0;
    syncControls();
    redraw();
  }

  async function start(gesture = false) {
    const request = ++playRequest;
    deferredPlay = document.hidden;
    if (deferredPlay) return false;
    if (gesture) prepareAnalysis();
    try {
      await audio.play();
      if (request !== playRequest || !enabled) return false;
      if (!audio.paused && fadeOnPlay) {
        fadeOnPlay = false;
        if (output && context.state === 'running') {
          output.value = 0;
          audio.volume = preferredVolume;
        }
        ramp(1, 120);
      }
      return !audio.paused;
    } catch {
      // Includes blocked autoplay and an in-flight play superseded by a track change.
      if (request === playRequest && audio.paused && enabled) toggle.title = '点击启用背景音乐';
      return false;
    }
  }

  function play() {
    if (!fadeOnPlay) resetLevel();
    enabled = true;
    write(keys.enabled, true);
    return start(true);
  }
  function pause() {
    playRequest++;
    enabled = deferredPlay = false;
    write(keys.enabled, false);
    audio.pause();
    resetLevel();
    savePosition(true);
    if (energy.playing) setPlaying(false);
    else syncControls();
  }
  const togglePlayback = () => audio.paused ? play() : pause();

  function selectSource(index) {
    resetLevel();
    track = index;
    pendingPosition = null;
    energy.playing = false;
    energy.bass = energy.mid = energy.overall = 0;
    progress.value = 0;
    audio.src = tracks[index].src;
    audio.load();
    redraw();
  }
  function setTrack(index, autoplay = true) {
    if (!Number.isInteger(index) || !tracks[index]) return false;
    write(keys.track, index);
    if (track !== index) {
      selectSource(index);
      savePosition(true);
      enabled = Boolean(autoplay);
      if (enabled) syncControls();
    }
    return autoplay ? play() : pause();
  }

  function setMode(next) {
    if (!modes.includes(next)) return mode;
    mode = next;
    audio.loop = mode === 'single';
    write(keys.mode, mode);
    syncControls();
    return mode;
  }
  function cycleMode() {
    return setMode(modes[(modes.indexOf(mode) + 1) % modes.length]);
  }
  function pickNextIndex(direction = 1) {
    if (tracks.length <= 1) return 0;
    if (mode === 'shuffle') {
      const pool = tracks.map((_, i) => i).filter(i => i !== track);
      return pool[Math.floor(Math.random() * pool.length)];
    }
    return (track + direction + tracks.length) % tracks.length;
  }
  const nextTrack = (autoplay = true) => setTrack(pickNextIndex(1), autoplay);
  const prevTrack = (autoplay = true) => setTrack(pickNextIndex(-1), autoplay);

  function setVolume(value) {
    if (!Number.isFinite(value)) return;
    preferredVolume = Math.max(0, Math.min(1, value));
    resetLevel();
    const percent = Math.round(preferredVolume * 100);
    volume.value = String(percent);
    volume.style.setProperty('--sd-volume', percent + '%');
    volume.setAttribute('aria-valuetext', percent + '%');
    level.value = String(percent).padStart(2, '0');
    write(keys.volume, preferredVolume);
  }

  function restore() {
    enabled = read(keys.enabled) !== 'false';
    const savedMode = read(keys.mode);
    mode = modes.includes(savedMode) ? savedMode : 'list';
    audio.loop = mode === 'single';
    const savedVolume = Number(read(keys.volume) ?? .24);
    setVolume(savedVolume >= 0 && savedVolume <= 1 ? savedVolume : .24);
    const index = Number(read(keys.track));
    const selected = Number.isInteger(index) && tracks[index] ? index : 0;
    if (track !== selected) selectSource(selected);
    let saved;
    try { saved = JSON.parse(read(keys.position)); } catch { /* Ignore malformed bookmarks. */ }
    if ((saved?.track ?? 0) === track && Number.isFinite(saved?.time) && saved.time >= 0) {
      pendingPosition = saved;
      fadeOnPlay = enabled && saved.playing === true;
      if (fadeOnPlay) audio.volume = 0;
      restorePosition();
    }
    audio.muted = document.hidden;
    syncControls();
    if (enabled) start();
    else audio.pause();
    redraw();
  }

  function clearDeckMotion() {
    deck.classList.remove('sd-revealing');
    deck.style.removeProperty('--sd-arrival');
    deck.style.removeProperty('transform');
    deck.style.removeProperty('opacity');
  }

  function toggleDeck(force = !deckOpen()) {
    const open = Boolean(force);
    if (open === deckOpen()) return open;
    // Invalidate the old completion before cancelWithin can settle it.
    closing = null;
    window.SDMotion?.cancelWithin?.(deck);
    deckToggle.setAttribute('aria-expanded', String(open));
    const instant = motion.matches || document.hidden || window.SDMotion?.reduced?.();
    if (open) {
      deck.classList.remove('is-closing');
      // Don't run the CSS entrance on top of the spring.
      if (window.SDMotion?.animateIn) deck.style.animationName = 'none';
      deck.hidden = false;
      updateProgress();
      if (instant || !window.SDMotion?.animateIn) clearDeckMotion();
      else {
        window.SDMotion?.animateIn?.(deck, { y: 8, scale: .98, duration: 190, bounce: .10 })?.catch?.(() => {});
      }
    } else {
      const finish = () => {
        if (closing !== finish) return;
        closing = null;
        deck.hidden = true;
        clearDeckMotion();
        deck.classList.remove('is-closing');
        deck.style.removeProperty('animation-name');
      };
      closing = finish;
      if (instant || !window.SDMotion?.animateOut) finish();
      else {
        deck.classList.add('is-closing');
        try {
          const exit = window.SDMotion?.animateOut?.(deck, { y: 6, scale: .98, duration: 120 });
          Promise.resolve(exit).then(finish, finish);
        } catch { finish(); }
      }
    }
    redraw();
    return open;
  }
  function subscribe(fn) {
    const notify = event => fn(event.detail);
    document.addEventListener('sod:audiochange', notify);
    return () => document.removeEventListener('sod:audiochange', notify);
  }

  toggle.addEventListener('click', togglePlayback);
  deckToggle.addEventListener('click', () => toggleDeck());
  buttons.forEach(button => button.addEventListener('click', () => setTrack(Number(button.dataset.track))));
  document.addEventListener('click', event => {
    const modeBtn = event.target.closest?.('[data-audio-mode]');
    if (modeBtn) {
      setMode(modeBtn.dataset.audioMode);
      return;
    }
    if (event.target.closest?.('[data-audio-mode-cycle]')) {
      cycleMode();
    }
  });
  volume.addEventListener('input', () => {
    setVolume(Number(volume.value) / 100);
    if (enabled && audio.volume && audio.paused) start(true);
  });
  document.addEventListener('click', event => {
    if (deckOpen() && !deck.contains(event.target) && !deckToggle.contains(event.target)) toggleDeck(false);
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !deckOpen() || event.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    toggleDeck(false);
    deckToggle.focus({ preventScroll: true });
  });

  audio.addEventListener('loadedmetadata', () => { restorePosition(); updateProgress(); });
  audio.addEventListener('volumechange', redraw);
  audio.addEventListener('playing', () => {
    if (audio.paused) return;
    prepareAnalysis();
    setPlaying(true);
  });
  audio.addEventListener('pause', () => { if (audio.paused) setPlaying(false); });
  audio.addEventListener('error', () => { if (audio.error) setPlaying(false); });
  audio.addEventListener('ended', () => {
    if (!enabled) return;
    if (mode === 'single') {
      audio.currentTime = 0;
      start();
      return;
    }
    nextTrack(true);
  });
  audio.addEventListener('timeupdate', () => {
    updateProgress();
    savePosition();
  });
  // One gesture may unlock an initial autoplay attempt. Never retry on blur/focus
  // or override a deliberate pause from the deck or the command palette.
  document.addEventListener('click', event => {
    if (!enabled || event.target.closest('.audio-module')) return;
    // Unlock playback in the gesture. The playing event can connect Web Audio
    // after the first navigation click has returned to the browser.
    if (audio.paused) start();
    else if (context?.state === 'suspended') prepareAnalysis();
  }, { once: true });
  document.addEventListener('visibilitychange', () => {
    audio.muted = document.hidden;
    if (document.hidden) savePosition(true);
    else if (enabled && deferredPlay) start();
    redraw();
  });
  window.addEventListener('pagehide', () => {
    suspended = true;
    savePosition(true);
    redraw();
  });
  window.addEventListener('pageshow', event => {
    suspended = false;
    if (event.persisted) restore();
    else redraw();
  });
  document.addEventListener('sod:themechange', () => { cacheColors(); reflection = null; redraw(); });
  motion.addEventListener('change', redraw);

  window.SodAudio = {
    play, pause, fadeOut, toggle: togglePlayback, setTrack, getTrack: () => track,
    nextTrack, prevTrack, setMode, getMode: () => mode, cycleMode,
    getTracks: () => tracks.map(item => ({ ...item })), setVolume,
    // The Desk widget and signal can still sample when Studio is off screen.
    getEnergy(target = {}) { sampleEnergy(); return Object.assign(target, energy); }, toggleDeck, subscribe
  };
  restore();
})();
