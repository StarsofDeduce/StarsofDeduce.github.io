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
    volume: 'sod-audio-volume-v2', position: 'sod-audio-position-v2'
  };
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
  const peaks = new Float32Array(12);
  let context, analyser, bins, output;
  let analysisUnavailable = false;

  // Only divert the media element through a running context. A suspended context
  // must not silence a track that the browser already allowed to autoplay.
  function connectSource() {
    if (analyser || analysisUnavailable || context.state !== 'running') return;
    try {
      const node = context.createAnalyser();
      node.fftSize = 64;
      node.smoothingTimeConstant = .78;
      node.maxDecibels = -15;
      bins = new Uint8Array(node.frequencyBinCount);
      const gain = context.createGain();
      const source = context.createMediaElementSource(audio);
      // The analyser is a tap, never a prerequisite for audible output.
      gain.connect(context.destination);
      source.connect(gain);
      source.connect(node);
      output = gain.gain;
      analyser = node;
    } catch {
      // A restricted or already-bound element can still use native playback.
      analysisUnavailable = true;
    }
  }

  function prepareAnalysis() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext || analysisUnavailable) return;
    try {
      context ??= new AudioContext();
      if (context.state === 'running') connectSource();
      else context.resume().then(connectSource, () => { /* Retry on a gesture. */ });
    } catch {
      analysisUnavailable = true;
    }
  }

  function sampleEnergy() {
    if (!energy.playing || !analyser || context.state !== 'running' || !audio.volume || audio.muted) {
      energy.bass = energy.mid = energy.overall = 0;
      return false;
    }
    analyser.getByteFrequencyData(bins);
    // With a 64-sample FFT the first bin spans the bass; the next four
    // cover most of the midrange at 44.1 / 48 kHz.
    energy.bass = bins[0] / 255;
    energy.mid = (bins[1] + bins[2] + bins[3] + bins[4]) / (4 * 255);
    let sum = 0;
    for (const value of bins) sum += value;
    energy.overall = sum / (bins.length * 255);
    return sum > 0;
  }

  function drawSpectrum(now, live, decay) {
    if (!ctx) return;
    const dark = window.SodTheme?.get() === 'dark';
    const { width, height } = spectrum;
    const step = width / peaks.length;
    const bar = Math.max(1, Math.round(step * .64));
    const base = Math.max(2, Math.round(height * .12));
    const range = height - base - 2;
    const phase = now * .0016;
    const scopedStyle = getComputedStyle(spectrum);
    const titanium = dark && document.documentElement.dataset.darkVariant === 'titanium';
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = scopedStyle.getPropertyValue('--studio-audio-accent').trim()
      || (titanium ? '#d9b47a' : getComputedStyle(document.documentElement).getPropertyValue('--blue').trim())
      || (dark ? '#4fb9ee' : '#1267b5');

    for (let i = 0; i < peaks.length; i++) {
      let h;
      if (live) {
        const band = i < 4 ? energy.bass : i < 8 ? energy.mid : energy.overall;
        const sample = bins[Math.round(i * 15 / (peaks.length - 1))] / 255;
        const gain = .82 + .24 * Math.sin(i * 2.3 + now * .005);
        const target = (band * .9 + sample * .1 + energy.overall * .55) * gain;
        // Convert pixel falloff to the normalized scale used by peaks.
        const level = Math.min(1, Math.max(0, target, peaks[i] - decay / range));
        peaks[i] = level;
        h = base + Math.round(level * range);
      } else {
        peaks[i] = 0;
        const idle = motion.matches ? (i % 4) / 3
          : .5 + .3 * Math.sin(i * 1.6 + phase) + .2 * Math.sin(i * .7 - phase);
        h = base + Math.round(idle * height * .22);
      }
      ctx.fillRect(Math.round((i + .5) * step - bar / 2), height - h, bar, h);
    }
  }

  function updateProgress() {
    progress.value = Number.isFinite(audio.duration) && audio.duration > 0
      ? Math.min(1, audio.currentTime / audio.duration) : 0;
  }

  let frameId = 0;
  const frameInterval = 1000 / 60;
  let nextDraw = 0;
  function scheduleFrame() {
    if (!frameId && !document.hidden) frameId = requestAnimationFrame(frame);
  }
  function frame(now) {
    frameId = 0;
    const live = sampleEnergy();
    if (energy.playing) updateProgress();
    // Reduced motion keeps one static standby trace, but still publishes FFT data.
    if (!nextDraw || (!motion.matches && now + 1 >= nextDraw)) {
      const late = nextDraw ? Math.max(0, now - nextDraw) : 0;
      drawSpectrum(now, live && !motion.matches, (frameInterval + late) * .018);
      nextDraw = (late < frameInterval && nextDraw ? nextDraw : now) + frameInterval;
    }
    if (energy.playing || !motion.matches) scheduleFrame();
  }
  function redraw() {
    nextDraw = 0;
    scheduleFrame();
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
    toggle.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-pressed', String(playing));
    label.textContent = 'MUSIC';
    toggle.title = playing ? '背景音乐播放中' : enabled ? '点击启用背景音乐' : '背景音乐已暂停';
    buttons.forEach(button => {
      const selected = Number(button.dataset.track) === track;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    document.dispatchEvent(new CustomEvent('sod:audiochange', {
      bubbles: true, detail: { track, playing, enabled, volume: preferredVolume }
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
    deferredPlay = document.hidden;
    if (deferredPlay) return false;
    if (gesture) prepareAnalysis();
    try {
      await audio.play();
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
      if (audio.paused && enabled) toggle.title = '点击启用背景音乐';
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

  function setVolume(value) {
    if (!Number.isFinite(value)) return;
    preferredVolume = Math.max(0, Math.min(1, value));
    resetLevel();
    const percent = Math.round(preferredVolume * 100);
    volume.value = String(percent);
    level.value = String(percent).padStart(2, '0');
    write(keys.volume, preferredVolume);
  }

  function restore() {
    enabled = read(keys.enabled) !== 'false';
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

  function toggleDeck(force = deck.hidden) {
    deck.hidden = !force;
    deckToggle.setAttribute('aria-expanded', String(!deck.hidden));
    if (!deck.hidden) updateProgress();
    return !deck.hidden;
  }
  function subscribe(fn) {
    const notify = event => fn(event.detail);
    document.addEventListener('sod:audiochange', notify);
    return () => document.removeEventListener('sod:audiochange', notify);
  }

  toggle.addEventListener('click', togglePlayback);
  deckToggle.addEventListener('click', () => toggleDeck());
  buttons.forEach(button => button.addEventListener('click', () => setTrack(Number(button.dataset.track))));
  volume.addEventListener('input', () => {
    setVolume(Number(volume.value) / 100);
    if (enabled && audio.volume && audio.paused) start(true);
  });
  document.addEventListener('click', event => {
    if (!deck.hidden && !deck.contains(event.target) && !deckToggle.contains(event.target)) toggleDeck(false);
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || deck.hidden) return;
    toggleDeck(false);
    deckToggle.focus();
  });

  audio.addEventListener('loadedmetadata', restorePosition);
  audio.addEventListener('playing', () => {
    if (audio.paused) return;
    prepareAnalysis();
    setPlaying(true);
  });
  audio.addEventListener('pause', () => { if (audio.paused) setPlaying(false); });
  audio.addEventListener('error', () => setPlaying(false));
  audio.addEventListener('timeupdate', () => {
    updateProgress();
    savePosition();
  });
  // One gesture may unlock an initial autoplay attempt. Never retry on blur/focus
  // or override a deliberate pause from the deck or the command palette.
  document.addEventListener('click', event => {
    if (!enabled || event.target.closest('.audio-module')) return;
    if (audio.paused) start(true);
    else prepareAnalysis();
  }, { once: true });
  document.addEventListener('visibilitychange', () => {
    audio.muted = document.hidden;
    if (document.hidden) savePosition(true);
    else if (enabled && deferredPlay) start();
    redraw();
  });
  window.addEventListener('pagehide', () => savePosition(true));
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  document.addEventListener('sod:themechange', redraw);
  motion.addEventListener('change', redraw);

  window.SodAudio = {
    play, pause, fadeOut, toggle: togglePlayback, setTrack, getTrack: () => track,
    getTracks: () => tracks.map(item => ({ ...item })), setVolume,
    getEnergy: () => ({ ...energy }), toggleDeck, subscribe
  };
  restore();
})();
