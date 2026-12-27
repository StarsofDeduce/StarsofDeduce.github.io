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
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, String(value)); } catch { /* Storage is optional. */ }
  }

  let track = 0;
  let enabled = false;
  let pendingPosition = null;
  let lastSave = 0;
  let deferredPlay = false;
  const energy = { bass: 0, mid: 0, overall: 0, playing: false };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = spectrum?.getContext('2d');
  const peaks = new Float32Array(16);
  let context, analyser, bins;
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
      const source = context.createMediaElementSource(audio);
      // The analyser is a tap, never a prerequisite for audible output.
      source.connect(context.destination);
      source.connect(node);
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
    const center = height / 2;
    const phase = motion.matches ? 0 : now * .0016;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = dark ? '#4fb9ee' : '#75baff';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = live ? 4 : 0;
    for (let i = 0; i < peaks.length; i++) {
      const amplitude = live ? Math.max(bins[2 * i], bins[2 * i + 1]) / 255 : 0;
      const radius = live ? 2 + Math.round(amplitude * (center - 6))
        : Math.round(3 + Math.sin(i * .83 + phase) + Math.sin(i * 1.7 - phase * .6));
      peaks[i] = live ? Math.max(radius, peaks[i] - decay) : 0;
      ctx.globalAlpha = live ? .65 + amplitude * .35 : .5 + radius * .07;
      ctx.fillRect(i * step + 2, center - radius, step - 4, radius * 2);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    if (!live) return;
    ctx.fillStyle = dark ? '#d9eefc' : '#b9dcff';
    peaks.forEach((peak, i) => ctx.fillRect(i * step + 2, center - Math.round(peak) - 4, step - 4, 2));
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
      bubbles: true, detail: { track, playing, enabled, volume: audio.volume }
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
      return !audio.paused;
    } catch {
      // Includes blocked autoplay and an in-flight play superseded by a track change.
      if (audio.paused && enabled) toggle.title = '点击启用背景音乐';
      return false;
    }
  }

  function play() {
    enabled = true;
    write(keys.enabled, true);
    return start(true);
  }
  function pause() {
    enabled = deferredPlay = false;
    write(keys.enabled, false);
    audio.pause();
    savePosition(true);
    if (energy.playing) setPlaying(false);
    else syncControls();
  }
  const togglePlayback = () => audio.paused ? play() : pause();

  function selectSource(index) {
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
    audio.volume = Math.max(0, Math.min(1, value));
    const percent = Math.round(audio.volume * 100);
    volume.value = String(percent);
    level.value = String(percent).padStart(2, '0');
    write(keys.volume, audio.volume);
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
    play, pause, toggle: togglePlayback, setTrack, getTrack: () => track,
    getTracks: () => tracks.map(item => ({ ...item })), setVolume,
    getEnergy: () => ({ ...energy }), toggleDeck, subscribe
  };
  restore();
})();
